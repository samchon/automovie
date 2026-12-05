import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";

/** The centre-of-pressure region the feet's capacities leave. */
export namespace AutoMovieEnginePhysicalLegCapacity {
  /**
   * Prepare the largest normal force a support leg holds at a point.
   *
   * The force `f n` turns each joint axis `e` by `f e · ((p - o) × n)`,
   * which its motor holds up to that direction's cap (`τ = Jᵀ f`; Herzog et
   * al. 2016, 2.1). It is the per-foot force bound of whole-body controllers
   * (MIT Cheetah-Software `ConvexMPCLocomotion` `maxForce`; Chen et al. 2022
   * `f_max`), read from the leg's own strengths at its pose.
   *
   * @param prepared The profile, the leg's chain root to foot, and the floor's
   *   unit normal, up when absent.
   * @returns The reader of the force in newtons; infinite when no joint
   *   bounds it.
   */
  export function prepareCompute(
    prepared: IPrepareInput,
  ): (input: IInput) => number {
    const normal: IAutoMovieVector3 = prepared.normal ?? { x: 0, y: 1, z: 0 };
    const joints: readonly IComputeJoint[] = prepared.chain.flatMap(
      (bone: string): IComputeJoint[] => {
        const joint: IAutoMoviePhysicalJoint | undefined =
          prepared.profile.joints.find(
            (candidate: IAutoMoviePhysicalJoint): boolean =>
              candidate.child === bone,
          );
        return joint === undefined
          ? []
          : [
              {
                parent: physicalSegmentIndex(prepared.profile, joint.parent),
                frame: joint.parentFrame,
                axes: joint.axes.map(
                  (axis): IComputeAxis => ({
                    unit: {
                      x: axis.axis === "x" ? 1 : 0,
                      y: axis.axis === "y" ? 1 : 0,
                      z: axis.axis === "z" ? 1 : 0,
                    },
                    forward: Math.max(0, axis.maximumTorque),
                    reverse: Math.max(
                      0,
                      axis.reverseTorque ?? axis.maximumTorque,
                    ),
                  }),
                ),
              },
            ];
      },
    );
    return (input: IInput): number => {
      let force: number = Infinity;
      for (const joint of joints) {
        const parent:
          | Pick<AutoMovieEngineXpbdBody, "translation" | "rotation">
          | undefined = input.segments[joint.parent];
        if (!parent) continue;
        const rotation: IAutoMovieQuaternion = parent.rotation();
        const frame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          rotation,
          joint.frame.rotation,
        );
        const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          parent.translation(),
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            joint.frame.position,
          ),
        );
        const moment: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
          AutoMovieEngineVector3.subtract(input.point, centre),
          normal,
        );
        for (const axis of joint.axes) {
          const turn: number = AutoMovieEngineVector3.dot(
            AutoMovieEngineQuaternion.rotateVector(frame, axis.unit),
            moment,
          );
          if (Math.abs(turn) <= 1e-9) continue;
          // The motor's torque per newton is -turn: positive needs the axis's
          // forward cap, negative its reverse one.
          const cap: number = -turn > 0 ? axis.forward : axis.reverse;
          force = Math.min(force, cap / Math.abs(turn));
        }
      }
      return force;
    };
  }

  /** The leg a force is bounded for. */
  export interface IPrepareInput {
    /** The profile whose joint limits bound the force. */
    profile: Pick<IAutoMoviePhysicalProfile, "joints" | "segments">;

    /** The leg's chain of segment names, root to foot. */
    chain: readonly string[];

    /** The floor's unit normal; up when absent. */
    normal?: IAutoMovieVector3;
  }

  /** The body's pose and the point the leg's force acts at. */
  export interface IInput {
    /** Each body segment's pose by its index in the profile, world metres. */
    segments: readonly Pick<
      AutoMovieEngineXpbdBody,
      "translation" | "rotation"
    >[];

    /** The point the force acts at, world metres. */
    point: IAutoMovieVector3;
  }

  /**
   * Read where the centre of pressure may lie within every foot's share.
   *
   * A foot bounded by `c < 1` admits `(1 - w) r + w q` with `w <= c`, `r` on
   * the other feet's hull and `q` on its outline; the support hull is cut by
   * each such bound. One foot, or no bound, leaves the support as it is.
   *
   * @param feet Each bearing foot's outline points, world metres, and the
   *   largest share of the vertical force it may carry.
   * @returns The region, a convex polygon, or undefined when nothing bounds it
   *   or the bounds leave nothing.
   */
  export function region(
    feet: readonly IRegionFeetItem[],
  ): IAutoMovieVector3[] | undefined {
    if (feet.length < 2) return undefined;
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    let out: IAutoMovieVector3[] = hullOf(
      feet.flatMap((foot) => [...foot.points]),
    );
    let bounded: boolean = false;
    feet.forEach((foot, i: number): void => {
      if (foot.share >= 1) return;
      const others: IAutoMovieVector3[] = hullOf(
        feet.flatMap((other, j: number) => (j === i ? [] : [...other.points])),
      );
      const share: number = Math.max(0, foot.share);
      const drawn: IAutoMovieVector3[] = others.flatMap(
        (r: IAutoMovieVector3) =>
          foot.points.map(
            (q: IAutoMovieVector3): IAutoMovieVector3 => ({
              x: (1 - share) * r.x + share * q.x,
              y: r.y,
              z: (1 - share) * r.z + share * q.z,
            }),
          ),
      );
      out = intersect(out, hullOf([...others, ...drawn]));
      bounded = true;
    });
    return bounded && out.length >= 3 ? out : undefined;
  }

  /**
   * Intersect two convex floor polygons.
   *
   * Clips the first by each edge of the second, toward its centroid
   * (Sutherland and Hodgman 1974).
   */
  export function intersect(
    first: readonly IAutoMovieVector3[],
    second: readonly IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    if (second.length < 3) return [...first];
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      second.reduce(
        (sum: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
          AutoMovieEngineVector3.add(sum, p),
        { x: 0, y: 0, z: 0 },
      ),
      1 / second.length,
    );
    let out: IAutoMovieVector3[] = [...first];
    second.forEach((a: IAutoMovieVector3, k: number): void => {
      const b: IAutoMovieVector3 = second[(k + 1) % second.length]!;
      let normal: IAutoMovieVector3 = { x: -(b.z - a.z), y: 0, z: b.x - a.x };
      if ((middle.x - a.x) * normal.x + (middle.z - a.z) * normal.z < 0)
        normal = { x: -normal.x, y: 0, z: -normal.z };
      function side(q: IAutoMovieVector3): number {
        return (q.x - a.x) * normal.x + (q.z - a.z) * normal.z;
      }
      const kept: IAutoMovieVector3[] = [];
      out.forEach((p: IAutoMovieVector3, i: number): void => {
        const q: IAutoMovieVector3 = out[(i + 1) % out.length]!;
        const sp: number = side(p);
        const sq: number = side(q);
        if (sp >= 0) kept.push({ ...p });
        if (sp >= 0 !== sq >= 0) {
          const t: number = sp / (sp - sq);
          kept.push({
            x: p.x + (q.x - p.x) * t,
            y: p.y,
            z: p.z + (q.z - p.z) * t,
          });
        }
      });
      out = kept.length >= 3 ? hullOf(kept) : kept;
    });
    return out;
  }

  /** One element of the `feet` argument of `region`. */
  export interface IRegionFeetItem {
    /** The bearing foot's outline points, world metres. */
    points: readonly IAutoMovieVector3[];

    /** The foot's largest vertical force share; one or more is unbounded. */
    share: number;
  }

  interface IComputeJoint {
    parent: number;
    frame: IAutoMoviePhysicalJoint["parentFrame"];
    axes: readonly IComputeAxis[];
  }

  interface IComputeAxis {
    unit: IAutoMovieVector3;
    forward: number;
    reverse: number;
  }
}
