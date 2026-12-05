import type {
  IAutoMovieHingedArmSpan,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieQuaternion,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import { prepareHingedArmSpan } from "../internal/hinged-arm-fit/prepareHingedArmSpan";
import { HINGED_SWIVEL_GOLDEN } from "../internal/kinematics/hinged-swivel/HINGED_SWIVEL_GOLDEN";
import { HINGED_SWIVEL_SWEEP_STEP } from "../internal/kinematics/hinged-swivel/HINGED_SWIVEL_SWEEP_STEP";
import { softenTwoBoneDistance } from "../internal/kinematics/softenTwoBoneDistance";

/**
 * The geometry of a two-bone chain whose mid joint bends only about its own
 * hinge, as `prepareHingedArmArticulation` poses it: the hinge angles that reach a
 * target's distance (the chain's bend branches, each stopped inside the mid
 * joint's range), and the root rotation that aims the chain at the target and
 * then turns it by a swivel about its own root-to-effector line, which leaves
 * the effector where it is (Tolani, Goswami and Badler 2000). A swivel and a
 * branch name one pose of the chain for any target, so a caller that holds them
 * while the target moves poses the chain exactly as the articulation does, and
 * `read` recovers them from a posed chain.
 */
export namespace AutoMovieEngineHingedArmSwivel {
  /**
   * Swivel resolution of `prepareHingedArmArticulation`'s candidate sweep, in degrees.
   *
   * Every candidate lands the effector on the same point, so the step decides
   * only which of the equally exact poses is chosen, never how close the hand
   * gets. One degree gives 360 candidates per bend branch, and the solve runs
   * once per authored action rather than per frame.
   */
  export const STEP: number = HINGED_SWIVEL_SWEEP_STEP;

  /**
   * The golden-section ratio, `(sqrt(5) - 1) / 2`, by which each refinement
   * pass shrinks the swivel bracket.
   */
  export const GOLDEN: number = HINGED_SWIVEL_GOLDEN;

  /**
   * Golden-section passes whose bracket width the swivel's refinement reaches
   * inside the two-step bracket around each local minimum of the sweep: the
   * fewest that shrink the bracket, `2 STEP`, by `GOLDEN` a pass to within the
   * joint's tolerance (`AutoMovieEngineRomTolerance`), since a swivel turns the
   * chain root's joint by itself and a solver need resolve a joint's angle no
   * finer. The refinement is Brent's method (Brent 1973), which reaches that
   * width in fewer probes where the score is smooth in the swivel.
   */
  export const REFINEMENTS: number = Math.ceil(
    Math.log(AutoMovieEngineRomTolerance / (2 * STEP)) / Math.log(GOLDEN),
  );

  /**
   * The width the refinement leaves of a swivel's bracket, degrees: the
   * two-step bracket shrunk by `GOLDEN` per pass, the swivel's resolution,
   * within `AutoMovieEngineRomTolerance`.
   */
  export const RESOLUTION: number = 2 * STEP * GOLDEN ** REFINEMENTS;

  /**
   * How far either way of its seed a continued fit may move the swivel,
   * degrees: `STEP` for each of the seed's `steps`
   * (`IAutoMovieSwivelNear.steps`), exactly `STEP` where absent. A trajectory
   * continuing a fit across several frames passes one step a frame, so the
   * swivel's speed is bounded by a rate, one step a frame, rather than by one
   * step a fit.
   *
   * @param near The continued seed.
   * @returns The bracket's half-width, degrees.
   */
  export function reach(near: Pick<IAutoMovieSwivelNear, "steps">): number {
    return near.steps === undefined ? STEP : STEP * near.steps;
  }

  /**
   * The natural pole of a free reach: the direction from the elbow circle's
   * centre toward the elbow that people choose when nothing constrains the
   * arm, in closed form with no search.
   *
   * Kim, Li, Milutinović and Rosen 2012 (ICRA, Eq. 13-15): with `n` the unit
   * direction from the shoulder to the wrist and `f` the vector from the
   * centre of the head to the wrist, the elbow points along `f' = f - (f . n)
   * n`, the part of `f` across the arm's line. A hand low in front of the body
   * puts the elbow down; a hand raised to the side puts it out. Pass the result
   * as the chain's bend hint, whose admissible swivel nearest it is the key's
   * swivel (Tolani, Goswami and Badler 2000, section 3.2.4). The rule covers
   * unconstrained reaching; an act placed relative to the body declares its
   * own pole.
   *
   * @param shoulder The shoulder joint's centre, world metres.
   * @param wrist The wrist joint's centre, world metres.
   * @param head The centre of the head, world metres.
   * @returns `f'`, world metres, not normalized; null where it is shorter
   *   than a film refinement (`AutoMovieEngineFilmTolerance.REFINEMENT`), as
   *   with the wrist at the head or the head on the shoulder-to-wrist line, or
   *   where the wrist is at the shoulder. Take the act's own pole there.
   */
  export function natural(
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    head: IAutoMovieVector3,
  ): IAutoMovieVector3 | null {
    const ax: number = wrist.x - shoulder.x;
    const ay: number = wrist.y - shoulder.y;
    const az: number = wrist.z - shoulder.z;
    const span: number = Math.sqrt(ax * ax + ay * ay + az * az);
    if (!(span > AutoMovieEngineFilmTolerance.REFINEMENT)) return null;
    const nx: number = ax / span;
    const ny: number = ay / span;
    const nz: number = az / span;
    const fx: number = wrist.x - head.x;
    const fy: number = wrist.y - head.y;
    const fz: number = wrist.z - head.z;
    const along: number = fx * nx + fy * ny + fz * nz;
    const pole: IAutoMovieVector3 = {
      x: fx - along * nx,
      y: fy - along * ny,
      z: fz - along * nz,
    };
    return Math.sqrt(pole.x * pole.x + pole.y * pole.y + pole.z * pole.z) >
      AutoMovieEngineFilmTolerance.REFINEMENT
      ? pole
      : null;
  }

  /**
   * Prepare the admissible swivel nearest a desired one: the desired swivel itself
   * where an admissible arc holds it, else the nearest end of an arc, measured
   * the short way round. Tolani, Goswami and Badler 2000 (Graphical Models 62,
   * section 3.2.4) take the feasible swivel nearest the desired one; with the
   * pole of `natural` or an act's preset as the desired swivel, a key's swivel
   * comes in closed form with no search.
   *
   * @param arcs The admissible arcs, degrees, each `from` up to `to` in any
   *   turn.
   * @returns The reader of the desired swivel, degrees: the nearest admissible
   *   swivel, degrees, in the turn of the arc that holds it; null where no arc
   *   is admissible, which the caller refuses.
   */
  export function prepareNearestAdmissible(
    arcs: readonly IAutoMovieSwivelArcs.IArc[],
  ): (desired: number) => number | null {
    const middles: readonly number[] = arcs.map(
      (arc: IAutoMovieSwivelArcs.IArc): number => (arc.from + arc.to) / 2,
    );
    return (desired: number): number | null => {
      let best: number | null = null;
      let least: number = Infinity;
      for (let i: number = 0; i < arcs.length; ++i) {
        const arc: IAutoMovieSwivelArcs.IArc = arcs[i]!;
        // The desired swivel's alias nearest the arc's middle.
        const alias: number =
          desired - 360 * Math.round((desired - middles[i]!) / 360);
        if (arc.to - arc.from >= 360 || (alias >= arc.from && alias <= arc.to))
          return arc.to - arc.from >= 360 ? desired : alias;
        for (const end of [arc.from, arc.to]) {
          const away: number = Math.abs(
            ((((end - desired) % 360) + 540) % 360) - 180,
          );
          if (away < least) {
            least = away;
            best = end;
          }
        }
      }
      return best;
    };
  }

  /**
   * Prepare a two-bone chain's target softened near full extension, so the limb
   * slows into its full reach instead of snapping straight: a target farther
   * from the root than `ratio` of the chain's length is pulled in along the
   * same line to `da + ds (1 - 3^4 / (alpha + 3)^4)`, with `da` that share of
   * the length, `ds` the rest and `alpha = (distance - da) / ds`, which never
   * reaches the full length and leaves a nearer target unchanged. Ported from
   * ozz-animation's `SoftenTarget` (ozz-animation
   * 744eb9d, `src/animation/runtime/ik_two_bone_job.cc`, MIT). Place the
   * chain on the softened target where a reach may run to the limb's full
   * length.
   *
   * @param upper The root-to-mid bone length, metres, positive.
   * @param lower The mid-to-end bone length, metres, positive.
   * @param ratio The ratio of the chain's length from which the target is
   *   softened, 0 to 1; 1 softens nothing.
   * @returns The reader of the chain root's centre and the target, world
   *   metres: the softened target, world metres.
   */
  export function prepareSoften(
    upper: number,
    lower: number,
    ratio: number,
  ): (root: IAutoMovieVector3, target: IAutoMovieVector3) => IAutoMovieVector3 {
    const chain: number = upper + lower;
    const da: number = chain * Math.min(1, Math.max(0, ratio));
    const ds: number = chain - da;
    return (
      root: IAutoMovieVector3,
      target: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const dx: number = target.x - root.x;
      const dy: number = target.y - root.y;
      const dz: number = target.z - root.z;
      const distance: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance <= da || distance <= 0 || ds <= 0) return { ...target };
      const length: number = softenTwoBoneDistance(distance, da, ds);
      const scale: number = length / distance;
      return {
        x: root.x + dx * scale,
        y: root.y + dy * scale,
        z: root.z + dz * scale,
      };
    };
  }

  /**
   * Prepare a chain's unchanged hinge and segment geometry, then each root
   * frame it stands on. Each target computes its own distance and root-local
   * goal, with branch angles and each swivel still evaluated at their actual
   * inputs.
   *
   * A target's `branches` are the hinge angles that bring the chain to the
   * target's distance. Within the span, the larger unwrapped bend angle comes
   * first. Outside the span, use full extension or full flexion. When rest
   * already gives full extension, keep the rest angle. Stop each angle at the
   * nearest supplied hinge limit. With no limits, use the geometry alone. They
   * are bend stops in radians and their shortfalls in metres, null when the
   * chain is degenerate or its target sits at the root.
   *
   * Its `pose` is the chain posed at a hinge angle, radians, for any swivel: the
   * mid joint turned by the hinge angle, the root aimed so the chain's
   * root-to-effector line points at the target, then turned about that line by
   * the swivel, degrees.
   *
   * @param source Bone-local offsets, the mid rest and the hinge.
   * @returns The reader of the root's frame, whose targets take the world point
   *   and the optional hinge limits in radians.
   */
  export function prepare(
    source: IChain,
  ): (
    upper: IAutoMovieHingedChainGeometry["upper"],
  ) => IAutoMovieHingedArmSwivel.IPrepared {
    const chain: IChain = {
      midOffset: { ...source.midOffset },
      midRest: { ...source.midRest },
      endOffset: { ...source.endOffset },
      hinge: { ...source.hinge },
    };
    const span: IAutoMovieHingedArmSpan.ISpan = prepareHingedArmSpan(chain);
    const branchStops: IBranchStops = prepareBranchStops(span);
    const aimed: IAimed = prepareAimed(
      chain,
      span.geometry === null
        ? AutoMovieEngineVector3.normalize(chain.hinge)
        : span.geometry.hinge,
    );
    return (
      root: IAutoMovieHingedChainGeometry["upper"],
    ): IAutoMovieHingedArmSwivel.IPrepared => {
      const origin: IAutoMovieVector3 = { ...root.worldPosition };
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        root.worldRotation,
      );
      return {
        target: (
          point: IAutoMovieVector3,
          range?: IAutoMovieHingedChainGeometry["range"],
        ): IAutoMovieHingedArmSwivel.IPreparedTarget => {
          const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
            point,
            origin,
          );
          const distance: number = AutoMovieEngineVector3.length(delta);
          const goal: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(inverse, delta);
          const limits: IAutoMovieHingedChainGeometry["range"] =
            range === undefined ? undefined : { ...range };
          return {
            branches: (): IAutoMovieHingedArmSwivel.IStop[] | null =>
              branchStops(distance, limits),
            pose: (theta: number): ((swivel: number) => IPoseResult) =>
              poseBranch(aimed(theta, goal)),
            harmonic: (theta: number): IAutoMovieHingedArmSwivel.IHarmonic => {
              const branch: IAimedResult = aimed(theta, goal);
              const { lower, line, aim }: IAimedResult = branch;
              const axis: IAutoMovieQuaternion =
                AutoMovieEngineQuaternion.prepareAxisAngle(line)(180);

              // The pure generator has scalar zero algebraically; do not
              // leak floating cos(pi/2) from an evaluated pose into it.
              axis.w = 0;
              return {
                lower,
                cosine: aim,
                sine: AutoMovieEngineQuaternion.multiply(aim, axis),
                pose: (): ((swivel: number) => IPoseResult) =>
                  poseBranch(branch),
              };
            },
          };
        },
      };
    };
  }

  /**
   * Prepare the swivel of a posed chain: the root's turn about the chain's
   * root-to-effector line past the aim `prepare` gives for its hinge angle.
   *
   * @param chain Bone-local offsets, the mid rest and the hinge.
   * @returns The reader of the root's frame, the target where the posed effector
   *   lies, the posed bone-local root rotation and the posed hinge angle,
   *   radians: degrees, in (-180, 180].
   */
  export function prepareRead(
    chain: IChain,
  ): (
    root: IAutoMovieHingedChainGeometry["upper"],
    target: IAutoMovieVector3,
    upper: IAutoMovieQuaternion,
    theta: number,
  ) => number {
    const aimed: IAimed = prepareAimed(
      chain,
      AutoMovieEngineVector3.normalize(chain.hinge),
    );
    return (
      root: IAutoMovieHingedChainGeometry["upper"],
      target: IAutoMovieVector3,
      upper: IAutoMovieQuaternion,
      theta: number,
    ): number => {
      const { line, aim }: IAimedResult = aimed(
        theta,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(root.worldRotation),
          AutoMovieEngineVector3.subtract(target, root.worldPosition),
        ),
      );
      const rest: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(aim),
        upper,
      );
      const along: number = rest.x * line.x + rest.y * line.y + rest.z * line.z;
      const degrees: number = (2 * Math.atan2(along, rest.w) * 180) / Math.PI;
      return degrees > 180
        ? degrees - 360
        : degrees <= -180
          ? degrees + 360
          : degrees;
    };
  }

  /** A chain's own geometry: bone-local offsets, the mid rest and the hinge. */
  export type IChain = Pick<
    IAutoMovieHingedChainGeometry,
    "midOffset" | "midRest" | "endOffset" | "hinge"
  >;

  /** The chain rotations the poser from `pose` returns for one swivel. */
  export interface IPoseResult {
    /** Bone-local root rotation, aimed and turned by the swivel. */
    upper: IAutoMovieQuaternion;

    /** Bone-local mid rotation, turned by the hinge angle. */
    lower: IAutoMovieQuaternion;
  }

  /*
   * A branch's fixed pose generator.
   */
  function poseBranch({
    lower,
    line,
    aim,
  }: IAimedResult): (swivel: number) => IPoseResult {
    const swivelRotation: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(line);
    return (swivel: number): IPoseResult => ({
      upper: AutoMovieEngineQuaternion.multiply(aim, swivelRotation(swivel)),
      lower,
    });
  }

  /*
   * Prepare the mid rotation, the root-to-effector line in the root's frame and
   * the aim of one chain, whose unit hinge is given, at a hinge angle and a goal
   * in the root's frame.
   */
  function prepareAimed(chain: IChain, hinge: IAutoMovieVector3): IAimed {
    const bent: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(hinge);
    return (theta: number, goal: IAutoMovieVector3): IAimedResult => {
      const lower: IAutoMovieQuaternion = bent(theta * RAD2DEG);
      const mid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        chain.midOffset,
        AutoMovieEngineQuaternion.rotateVector(
          chain.midRest,
          AutoMovieEngineQuaternion.rotateVector(lower, chain.endOffset),
        ),
      );
      return {
        lower,
        line: AutoMovieEngineVector3.normalize(mid),
        aim: AutoMovieEngineMath.rotationBetween(mid, goal),
      };
    };
  }

  /*
   * A branch's rotations and line at a hinge angle, radians, and a goal in the
   * root's frame.
   */
  type IAimed = (theta: number, goal: IAutoMovieVector3) => IAimedResult;

  /*
   * Preserve root/length/target/hinge admission, root order and range stops.
   */
  function prepareBranchStops(
    source: IAutoMovieHingedArmSpan.ISpan,
  ): IBranchStops {
    const fixed: IAutoMovieHingedArmSpan.IGeometry | null = source.geometry;
    if (!source.valid || fixed === null) return (): null => null;
    const { k, alpha, beta, span, phase }: IAutoMovieHingedArmSpan.IGeometry =
      fixed;
    function squared(theta: number): number {
      return k + alpha * Math.cos(theta) + beta * Math.sin(theta);
    }

    // The extended branch is the rest angle wherever its computed span is the
    // maximum's: the hinge angles between them are equal maxima, and the
    // least articulation among them is the rest.
    const extended: number = squared(0) === squared(phase) ? 0 : phase;
    return (
      distance: number,
      range: IAutoMovieHingedChainGeometry["range"],
    ): IAutoMovieHingedArmSwivel.IStop[] | null => {
      if (distance < 1e-6) return null;
      const ratio: number = (distance * distance - k) / span;
      const thetas: number[] =
        ratio >= 1
          ? [extended]
          : ratio <= -1
            ? [phase + Math.PI]
            : [phase + Math.acos(ratio), phase - Math.acos(ratio)];
      const outside: boolean = ratio >= 1 || ratio <= -1;
      function short(theta: number): number {
        return Math.abs(Math.sqrt(Math.max(0, squared(theta))) - distance);
      }
      return thetas.map((theta: number): IAutoMovieHingedArmSwivel.IStop => {
        if (range === undefined)
          return { theta, shortfall: outside ? short(theta) : 0 };
        const centre: number = (range.min + range.max) / 2;
        const wrapped: number =
          theta - 2 * Math.PI * Math.round((theta - centre) / (2 * Math.PI));
        const legal: number = Math.min(range.max, Math.max(range.min, wrapped));
        return {
          theta: legal,
          shortfall: legal === wrapped && !outside ? 0 : short(legal),
        };
      });
    };
  }

  /*
   * A target's bend stops from its distance, metres, and its hinge limits,
   * radians.
   */
  type IBranchStops = (
    distance: number,
    range: IAutoMovieHingedChainGeometry["range"],
  ) => IAutoMovieHingedArmSwivel.IStop[] | null;

  /*
   * Degrees per radian.
   */
  const RAD2DEG: number = 180 / Math.PI;

  interface IAimedResult {
    lower: IAutoMovieQuaternion;
    line: IAutoMovieVector3;
    aim: IAutoMovieQuaternion;
  }
}
