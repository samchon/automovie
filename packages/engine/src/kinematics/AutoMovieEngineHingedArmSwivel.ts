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
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import { aimRotationImplementation } from "./internal/aimRotationImplementation";
import { hingedArmSpan } from "./internal/hingedArmSpan";

/**
 * The geometry of a two-bone chain whose mid joint bends only about its own
 * hinge, as `hingedArmArticulation` poses it: the hinge angles that reach a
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
   * Swivel resolution of `hingedArmArticulation`'s candidate sweep, in degrees.
   *
   * Every candidate lands the effector on the same point, so the step decides
   * only which of the equally exact poses is chosen, never how close the hand
   * gets. One degree gives 360 candidates per bend branch, and the solve runs
   * once per authored action rather than per frame.
   */
  export const STEP: number = 1;

  /**
   * The golden-section ratio, `(sqrt(5) - 1) / 2`, by which each refinement
   * pass shrinks the swivel bracket.
   */
  export const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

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
   * Find the hinge angles that bring a two-bone chain to the target's distance.
   *
   * Within the span, the larger unwrapped bend angle comes first. Outside the
   * span, use full extension or full flexion. When rest already gives full
   * extension, keep the rest angle. Stop each angle at the nearest supplied
   * hinge limit. With no limits, use the geometry alone.
   *
   * @param chain World target, root pose, bone-local offsets and optional hinge
   *   limits in radians.
   * @returns Bend stops in radians and their shortfalls in metres. Returns null
   *   when the chain is degenerate or its target sits at the root.
   */
  export function branches(
    chain: IAutoMovieHingedChainGeometry,
  ): IAutoMovieHingedArmSwivel.IStop[] | null {
    return branchStops(chain);
  }

  /**
   * The chain posed at a hinge angle, for any swivel: the mid joint turned by
   * the hinge angle, the root aimed so the chain's root-to-effector line points
   * at the target (`aimRotation`), then turned about that line by the swivel.
   *
   * @param chain The chain.
   * @param theta The hinge angle, radians.
   * @returns The bone-local root and mid rotations at a swivel about the
   *   root-to-effector line, degrees.
   */
  export function pose(
    chain: IAutoMovieHingedChainGeometry,
    theta: number,
  ): (swivel: number) => IPoseResult {
    return poseBranch(chain, theta);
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
   * The admissible swivel nearest a desired one: the desired swivel itself
   * where an admissible arc holds it, else the nearest end of an arc, measured
   * the short way round. Tolani, Goswami and Badler 2000 (Graphical Models 62,
   * section 3.2.4) take the feasible swivel nearest the desired one; with the
   * pole of `natural` or an act's preset as the desired swivel, a key's swivel
   * comes in closed form with no search.
   *
   * @param desired The desired swivel, degrees.
   * @param arcs The admissible arcs, degrees, each `from` up to `to` in any
   *   turn.
   * @returns The nearest admissible swivel, degrees, in the turn of the arc
   *   that holds it; null where no arc is admissible, which the caller refuses.
   */
  export function nearestAdmissible(
    desired: number,
    arcs: readonly IAutoMovieSwivelArcs.IArc[],
  ): number | null {
    let best: number | null = null;
    let least: number = Infinity;
    for (const arc of arcs) {
      // The desired swivel's alias nearest the arc's middle.
      const middle: number = (arc.from + arc.to) / 2;
      const alias: number =
        desired - 360 * Math.round((desired - middle) / 360);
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
  }

  /**
   * A two-bone chain's target softened near full extension, so the limb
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
   * @param root The chain root's centre, world metres.
   * @param target The target, world metres.
   * @param upper The root-to-mid bone length, metres, positive.
   * @param lower The mid-to-end bone length, metres, positive.
   * @param ratio The share of the chain's length from which the target is
   *   softened, 0 to 1; 1 softens nothing.
   * @returns The softened target, world metres.
   */
  export function soften(
    root: IAutoMovieVector3,
    target: IAutoMovieVector3,
    upper: number,
    lower: number,
    ratio: number,
  ): IAutoMovieVector3 {
    const dx: number = target.x - root.x;
    const dy: number = target.y - root.y;
    const dz: number = target.z - root.z;
    const distance: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const chain: number = upper + lower;
    const da: number = chain * Math.min(1, Math.max(0, ratio));
    const ds: number = chain - da;
    if (!(distance > da && distance > 0 && ds > 0)) return { ...target };
    const alpha: number = (distance - da) / ds;
    const shifted: number = alpha + 3;
    const share: number = 81 / (shifted * shifted * shifted * shifted);
    const length: number = da + ds - ds * share;
    const scale: number = length / distance;
    return {
      x: root.x + dx * scale,
      y: root.y + dy * scale,
      z: root.z + dz * scale,
    };
  }

  /** The interface contract (`IAutoMovieHingedArmSwivel.IPrepared`). */
  export type IPrepared = IAutoMovieHingedArmSwivel.IPrepared;

  /** The interface contract (`IAutoMovieHingedArmSwivel.IPreparedTarget`). */
  export type IPreparedTarget = IAutoMovieHingedArmSwivel.IPreparedTarget;

  /** The interface contract (`IAutoMovieHingedArmSwivel.IHarmonic`). */
  export type IHarmonic = IAutoMovieHingedArmSwivel.IHarmonic;

  /**
   * Prepare an unchanged root frame, hinge and segment geometry. The optional
   * span supplies geometry already computed from the same offsets, mid rest and
   * hinge. Each target computes its own distance and root-local goal, with
   * branch angles and each swivel still evaluated at their actual inputs.
   */
  export function prepare(
    source: Omit<IAutoMovieHingedChainGeometry, "target" | "range">,
    shared?: IAutoMovieHingedArmSpan.ISpan,
  ): IPrepared {
    const fixed: Omit<IAutoMovieHingedChainGeometry, "target" | "range"> = {
      upper: {
        worldPosition: { ...source.upper.worldPosition },
        worldRotation: { ...source.upper.worldRotation },
      },
      midOffset: { ...source.midOffset },
      midRest: { ...source.midRest },
      endOffset: { ...source.endOffset },
      hinge: { ...source.hinge },
    };
    const computed: hingedArmSpan.ISpan =
      shared?.valid === undefined || shared.geometry === undefined
        ? hingedArmSpan.prepare(fixed)
        : shared;
    const coefficients: IGeometry | null | undefined =
      shared?.geometry === undefined ? computed.geometry : shared.geometry;
    const span: hingedArmSpan.ISpan = {
      valid: shared?.valid ?? computed.valid,
      geometry:
        coefficients === undefined || coefficients === null
          ? coefficients
          : { ...coefficients },
    };
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      fixed.upper.worldRotation,
    );
    const hinge: IAutoMovieVector3 =
      span.geometry === undefined || span.geometry === null
        ? AutoMovieEngineVector3.normalize(fixed.hinge)
        : { ...span.geometry.hinge };
    return {
      target: (
        point: IAutoMovieVector3,
        range?: IAutoMovieHingedChainGeometry["range"],
      ): IPreparedTarget => {
        const chain: IAutoMovieHingedChainGeometry = {
          ...fixed,
          target: { ...point },
          ...(range === undefined ? {} : { range: { ...range } }),
        };
        const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          chain.target,
          fixed.upper.worldPosition,
        );
        const distance: number = AutoMovieEngineVector3.length(delta);
        const target: ITargetFrame = {
          hinge,
          goal: AutoMovieEngineQuaternion.rotateVector(inverse, delta),
        };
        return {
          branches: (): IAutoMovieHingedArmSwivel.IStop[] | null =>
            branchStops(chain, span, distance),
          pose: (
            theta: number,
          ): ReturnType<typeof AutoMovieEngineHingedArmSwivel.pose> =>
            poseBranch(chain, theta, target),
          harmonic: (theta: number): IHarmonic => {
            const branch: ReturnType<typeof aimed> = aimed(
              chain,
              theta,
              target,
            );
            const { lower, line, aim }: ReturnType<typeof aimed> = branch;
            const axis: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.fromAxisAngle(line, 180);

            // The pure generator has scalar zero algebraically; do not
            // leak floating cos(pi/2) from an evaluated pose into it.
            axis.w = 0;
            return {
              lower,
              cosine: aim,
              sine: AutoMovieEngineQuaternion.multiply(aim, axis),
              pose: (): ReturnType<
                typeof AutoMovieEngineHingedArmSwivel.pose
              > => poseBranch(chain, theta, target, branch),
            };
          },
        };
      },
    };
  }

  /**
   * The swivel of a posed chain: the root's turn about the chain's
   * root-to-effector line past the aim `pose` gives for its hinge angle.
   *
   * @param chain The chain, its target where the posed effector lies.
   * @param upper The posed bone-local root rotation.
   * @param theta The posed hinge angle, radians.
   * @returns Degrees, in (-180, 180].
   */
  export function read(
    chain: IAutoMovieHingedChainGeometry,
    upper: IAutoMovieQuaternion,
    theta: number,
  ): number {
    const { line, aim }: ReturnType<typeof aimed> = aimed(chain, theta);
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
  }

  /** The chain rotations the poser from `pose` returns for one swivel. */
  export interface IPoseResult {
    /** Bone-local root rotation, aimed and turned by the swivel. */
    upper: IAutoMovieQuaternion;

    /** Bone-local mid rotation, turned by the hinge angle. */
    lower: IAutoMovieQuaternion;
  }

  /*
   * A branch's fixed pose generator, shared by direct and prepared entries.
   */
  function poseBranch(
    chain: IAutoMovieHingedChainGeometry,
    theta: number,
    target?: ITargetFrame,
    branch?: ReturnType<typeof aimed>,
  ): ReturnType<typeof AutoMovieEngineHingedArmSwivel.pose> {
    const { lower, line, aim }: ReturnType<typeof aimed> =
      branch ?? aimed(chain, theta, target);
    const swivelRotation: ReturnType<
      typeof AutoMovieEngineQuaternion.prepareAxisAngle
    > = AutoMovieEngineQuaternion.prepareAxisAngle(line);
    return (
      swivel: number,
    ): ReturnType<ReturnType<typeof AutoMovieEngineHingedArmSwivel.pose>> => ({
      upper: AutoMovieEngineQuaternion.multiply(aim, swivelRotation(swivel)),
      lower,
    });
  }

  /*
   * The mid rotation, the root-to-effector line in the root's frame and the aim
   * at a hinge angle.
   */
  function aimed(
    chain: IAutoMovieHingedChainGeometry,
    theta: number,
    target?: ITargetFrame,
  ): IAimedResult {
    const lower: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      target?.hinge ?? AutoMovieEngineVector3.normalize(chain.hinge),
      theta * RAD2DEG,
    );
    const mid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      chain.midOffset,
      AutoMovieEngineQuaternion.rotateVector(
        chain.midRest,
        AutoMovieEngineQuaternion.rotateVector(lower, chain.endOffset),
      ),
    );
    const goal: IAutoMovieVector3 =
      target?.goal ??
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(chain.upper.worldRotation),
        AutoMovieEngineVector3.subtract(
          chain.target,
          chain.upper.worldPosition,
        ),
      );
    return {
      lower,
      line: AutoMovieEngineVector3.normalize(mid),
      aim: aimRotationImplementation.run(mid, goal),
    };
  }

  /*
   * Source-only hinge span coefficients (`hingedArmSpan.IGeometry`).
   */
  type IGeometry = hingedArmSpan.IGeometry;

  /*
   * Root-local geometry shared by one target's branch poses.
   */
  interface ITargetFrame {
    /*
     * Unit hinge of the prepared source.
     */
    hinge: IAutoMovieVector3;
    /*
     * The target goal in the root frame.
     */
    goal: IAutoMovieVector3;
  }

  /*
   * Preserve root/length/target/hinge admission, root order and range stops.
   */
  function branchStops(
    chain: IAutoMovieHingedChainGeometry,
    source?: hingedArmSpan.ISpan,
    preparedDistance?: number,
  ): IAutoMovieHingedArmSwivel.IStop[] | null {
    const root: IAutoMovieVector3 = chain.upper.worldPosition;
    const valid: boolean =
      source?.valid ??
      (AutoMovieEngineVector3.length(chain.midOffset) >= 1e-6 &&
        AutoMovieEngineVector3.length(chain.endOffset) >= 1e-6);
    if (!valid) return null;
    const distance: number =
      preparedDistance ??
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(chain.target, root),
      );
    if (distance < 1e-6) return null;
    const fixed: IGeometry | null =
      source?.geometry === undefined
        ? hingedArmSpan.of(chain)
        : source.geometry;
    if (fixed === null) return null;
    const { k, alpha, beta, span, phase }: IGeometry = fixed;
    const ratio: number = (distance * distance - k) / span;
    function squared(theta: number): number {
      return k + alpha * Math.cos(theta) + beta * Math.sin(theta);
    }

    // The extended branch is the rest angle wherever its computed span is the
    // maximum's: the hinge angles between them are equal maxima, and the
    // least articulation among them is the rest.
    const extended: number = squared(0) === squared(phase) ? 0 : phase;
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
    const range: IAutoMovieHingedChainGeometry["range"] = chain.range;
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
  }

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
