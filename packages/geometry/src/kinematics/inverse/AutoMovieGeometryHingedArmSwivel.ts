import {
  type IAutoMovieHingedArmSwivel,
  type IAutoMovieHingedChainGeometry,
  type IAutoMovieQuaternion,
  type IAutoMovieSwivelArcs,
  type IAutoMovieSwivelNear,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { HINGED_SWIVEL_GOLDEN } from "../../internal/kinematics/hinged-swivel/HINGED_SWIVEL_GOLDEN";
import { HINGED_SWIVEL_REFINEMENTS } from "../../internal/kinematics/hinged-swivel/HINGED_SWIVEL_REFINEMENTS";
import { HINGED_SWIVEL_RESOLUTION } from "../../internal/kinematics/hinged-swivel/HINGED_SWIVEL_RESOLUTION";
import { HINGED_SWIVEL_SWEEP_STEP } from "../../internal/kinematics/hinged-swivel/HINGED_SWIVEL_SWEEP_STEP";
import type { IHingedArmSwivelChain } from "../../internal/kinematics/hinged-swivel/IHingedArmSwivelChain";
import type { IHingedArmSwivelPoseResult } from "../../internal/kinematics/hinged-swivel/IHingedArmSwivelPoseResult";
import { hingedSwivelReach } from "../../internal/kinematics/hinged-swivel/hingedSwivelReach";
import { naturalHingedSwivel } from "../../internal/kinematics/hinged-swivel/naturalHingedSwivel";
import { prepareHingedArmSwivel } from "../../internal/kinematics/hinged-swivel/prepareHingedArmSwivel";
import { prepareNearestAdmissibleSwivel } from "../../internal/kinematics/hinged-swivel/prepareNearestAdmissibleSwivel";
import { prepareReadHingedArmSwivel } from "../../internal/kinematics/hinged-swivel/prepareReadHingedArmSwivel";
import { prepareSoftenHingedSwivel } from "../../internal/kinematics/hinged-swivel/prepareSoftenHingedSwivel";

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
export namespace AutoMovieGeometryHingedArmSwivel {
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
   * joint's tolerance (`AutoMovieGeometryRomTolerance`), since a swivel turns the
   * chain root's joint by itself and a solver need resolve a joint's angle no
   * finer. The refinement is Brent's method (Brent 1973), which reaches that
   * width in fewer probes where the score is smooth in the swivel.
   */
  export const REFINEMENTS: number = HINGED_SWIVEL_REFINEMENTS;

  /**
   * The width the refinement leaves of a swivel's bracket, degrees: the
   * two-step bracket shrunk by `GOLDEN` per pass, the swivel's resolution,
   * within `AutoMovieGeometryRomTolerance`.
   */
  export const RESOLUTION: number = HINGED_SWIVEL_RESOLUTION;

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
  export function reach(
    near: Pick<IAutoMovieSwivelNear, "steps">,
  ): number {
    return hingedSwivelReach(near);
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
   *   than a film refinement (`AutoMovieCoreFilmTolerance.REFINEMENT`), as
   *   with the wrist at the head or the head on the shoulder-to-wrist line, or
   *   where the wrist is at the shoulder. Take the act's own pole there.
   */
  export function natural(
    shoulder: IAutoMovieVector3,
    wrist: IAutoMovieVector3,
    head: IAutoMovieVector3,
  ): IAutoMovieVector3 | null {
    return naturalHingedSwivel(shoulder, wrist, head);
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
    return prepareNearestAdmissibleSwivel(arcs);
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
    return prepareSoftenHingedSwivel(upper, lower, ratio);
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
    return prepareHingedArmSwivel(source);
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
    return prepareReadHingedArmSwivel(chain);
  }

  /** A chain's own geometry: bone-local offsets, the mid rest and the hinge. */
  export type IChain = IHingedArmSwivelChain;

  /** The chain rotations the poser from `pose` returns for one swivel. */
  export type IPoseResult = IHingedArmSwivelPoseResult;
}
