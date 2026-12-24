import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionBranch,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigLooseJoints,
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { rigFinding } from "./rigFinding";

/**
 * Give each hinge that turns an elastic beam the spring and the damping of that beam.
 *
 * A round beam of the length `L` that thins evenly from the radius `r` to `t` goes
 * `F L³ / (3 E I t/r)` aside under a force `F` at its tip, with `I = π r⁴ / 4`. A stiff
 * one on a spring `k` goes `F L² / k`. Both agree at the tip for `k = 3 E I (t/r) / L`.
 * It resists with `2 ζ √(k J)` for the damping ratio `ζ`, with `J` the turning inertia
 * of all that the hinge carries. Nothing rubs in it, so its friction is 0.
 *
 * These joints move by weight and inertia wherever nothing asks for their value.
 */
export function modelSprings(
  source: Pick<IModelSource, "affordances">,
  tree: IModelTree,
  links: readonly IAutoMovieRigLink[],
  report: IRigFinding[],
): ISprings {
  const beams: ReadonlyMap<string, IAutoMovieMotionBranch> = new Map(
    source.affordances.flatMap(
      ({ id, beam }): readonly (readonly [string, IAutoMovieMotionBranch])[] =>
        beam === undefined ? [] : [[id, beam]],
    ),
  );
  const masses: ReadonlyMap<string, IAutoMovieRigMass | null> = new Map(
    links.map((link) => [link.id, link.mass]),
  );
  const sprung: string[] = [];
  const unweighed: string[] = [];
  const joints: readonly IAutoMovieRigJoint[] = tree.joints.map(
    (joint): IAutoMovieRigJoint => {
      const beam: IAutoMovieMotionBranch | undefined = beams.get(joint.id);
      const axis: IAutoMovieRigAxis | undefined = joint.motion.type === "axes"
        ? joint.motion.axes[0]
        : undefined;
      if (beam === undefined || axis === undefined) return joint;
      const second: number = (Math.PI * AutoMovieGeometryMath.pow(beam.radius, 4)) / 4;
      const stiffness: number = (3 * beam.stiffness * second * (beam.tip / beam.radius)) / beam.length;
      const inertia: number | null = turningInertia(joint.child, axis.direction);
      sprung.push(joint.id);
      if (inertia === null) unweighed.push(joint.id);
      return {
        ...joint,
        motion: {
          type: "axes",
          axes: [
            {
              ...axis,
              stiffness,
              ...(inertia === null ? {} : { damping: 2 * beam.damping * Math.sqrt(stiffness * inertia) }),
              friction: 0,
            },
          ],
        },
      };
    },
  );
  if (unweighed.length > 0)
    report.push(rigFinding({
      kind: "missing",
      severity: "warning",
      segments: [],
      value: unweighed.join(", "),
      expected: "The mass of all that these joints carry",
      reason: "The damping of a beam follows from what it carries, and part of that has no mass.",
      fix: "State the mass of the parts, or the damping of these joints in the rig of the model.",
    }));
  return {
    joints,
    loose: sprung.length === 0
      ? []
      : [{ type: "joints", id: `${tree.root}#springs`, joints: sprung }],
  };

  /** Inertia about an axis through the origin of a link, of it and all that it carries. */
  function turningInertia(
    link: string,
    axis: IAutoMovieVector3,
  ): number | null {
    const frames: Map<string, IAutoMovieRigidTransform> = new Map([
      [
        link,
        { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      ],
    ]);
    // Each joint stands behind the one that carries it.
    for (const joint of tree.joints) {
      const parent: IAutoMovieRigidTransform | undefined = frames.get(
        joint.parent,
      );
      if (parent !== undefined)
        frames.set(joint.child, AutoMovieGeometryRigidTransform.prepareCompose(parent)(joint.frame));
    }
    let sum: number = 0;
    for (const [id, frame] of frames) {
      const mass: IAutoMovieRigMass | null = masses.get(id) ?? null;
      if (mass === null) return null;
      const back: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
        { position: { x: 0, y: 0, z: 0 }, rotation: frame.rotation },
      );
      const { x, y, z } = AutoMovieGeometryRigidTransform.preparePoint(back)(
        axis,
      );
      const { moments, products } = mass;
      const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
        axis,
        AutoMovieGeometryRigidTransform.preparePoint(frame)(mass.centre),
      );
      sum += moments.x * x * x + moments.y * y * y + moments.z * z * z
        + 2 * (products.x * y * z + products.y * z * x + products.z * x * y)
        + mass.mass * AutoMovieGeometryVector3.dot(arm, arm);
    }
    return sum;
  }
}

/** The joints of a model with the springs of those that stand for a bent beam. */
interface ISprings {
  readonly joints: readonly IAutoMovieRigJoint[];
  readonly loose: readonly IAutoMovieRigLooseJoints[];
}
