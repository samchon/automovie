import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
} from "@automovie/interface";

import { humanConicPoseAngles } from "../../../internal/conic/conic-pose/humanConicPoseAngles";
import { humanConicPoseHalves } from "../../../internal/conic/conic-pose/humanConicPoseHalves";
import { humanConicPoseMap } from "../../../internal/conic/conic-pose/humanConicPoseMap";
import { humanConicPosePath } from "../../../internal/conic/conic-pose/humanConicPosePath";
import { humanConicPoseRepose } from "../../../internal/conic/conic-pose/humanConicPoseRepose";
import { humanConicPoseShare } from "../../../internal/conic/conic-pose/humanConicPoseShare";
import { humanConicPoseTwist } from "../../../internal/conic/conic-pose/humanConicPoseTwist";

/**
 * A conic family carried to a pose: what a change of its path's joint angles asks of the family besides moving its centres.
 *
 * A jointed path (`AutoMovieGeometryViewAxis.jointed`) rounds each interior centre by a turn of arclength `2 half`, which leaves both
 * neighbouring segments at the set-back `d` from the centre; between two turns the path is the segment's own line, a straight run.
 * The straight runs are bone and the turn is the joint, so a pose must keep each run on its bone:
 *
 * 1. **Set-back.** `d = half g(angle)` with `g` a function of the turn's angle alone (`share`, read from the engine's own preparation).
 *    At another angle the same `half` gives another set-back, and every station past the turn slides along its bone. A posed turn
 *    therefore takes `half' = half g(angle) / g(angle')`, which keeps `d`, and the turn's arclength changes by `2 (half' - half)`.
 * 2. **Stations.** Every station of the family (`knots`, `tips`, relief windows, roll knots) is carried by a piecewise-linear map from
 *    the reference path to the posed one (`map`). A run's skin rides one segment, the bone that ends at the run's far centre, so
 *    every station of a run keeps its distance from that centre; the first run keeps its distances from the first centre. A turn's span
 *    is mapped linearly onto what lies between its neighbours' runs: its own changed arclength and, where a run's near centre stands on
 *    another segment than its bone (a built corner fixed in the parent), whatever length the line between the two centres gained or
 *    lost. That length is absorbed at the joint the turn stands for, not along the bone.
 * 3. **Twist.** The chart is carried from `up` through each turn by that turn's own rotation, so a joint's rotation about its bone's
 *    axis moves no centre and leaves the chart where it was, while everything on the segments past it turns. The posed family takes a
 *    `roll` (`AutoMovieHumanConicLoft.IRoll`) that brings the chart on each run to where that run's segment carries the reference chart;
 *    along a run the roll goes linearly from the angle of the run before it, at its proximal joint, to its own at its distal joint, as a
 *    twist chain spreads a forearm's pronation along its length, and it holds its value across a turn.
 *
 * At the reference pose all three are exact no-ops: the halves, the stations and the arrays that hold them are the family's own.
 */
export namespace AutoMovieHumanConicPose {
  /**
   * A turn's set-back as a share of its half arclength, by its angle: the engine's own preparation of a made corner of that angle with a
   * half of 1 mm between two segments of 1 km (the set-back is linear in the half and does not read the lengths). A straight joint has
   * no turn; its share is the limit 1 of a vanishing angle, where the turn lies along both segments.
   */
  export function share(angle: number): number {
    return humanConicPoseShare(angle);
  }

  /** The turn angle at each interior centre, radians, as the engine reads it: `atan2(|a x b|, a . b)` of the neighbouring unit directions. */
  export function angles(centres: readonly AutoMovieVector3Tuple[]): number[] {
    return humanConicPoseAngles(centres);
  }

  /**
   * The halves that keep every turn's set-back when a path's centres move: `half' = half g(angle) / g(angle')`. At unchanged angles
   * the given array itself is returned.
   */
  export function halves(
    reference: readonly AutoMovieVector3Tuple[],
    given: number[],
    posed: readonly AutoMovieVector3Tuple[],
  ): number[] {
    return humanConicPoseHalves(reference, given, posed);
  }

  /** A path's runs and turns in arclength. A straight joint keeps its half as the stretch its set-backs span, which the engine walks as plain line. */
  export function path(
    centres: readonly AutoMovieVector3Tuple[],
    given: readonly number[],
  ): IAutoMovieHumanConicPose.IPath {
    return humanConicPosePath(centres, given);
  }

  /**
   * The map of stations from a reference path to its posed path, of slope 1 on every run and before the first centre and past the
   * last, and linear across each turn's span. A run after a turn ends where the posed path's run ends, at its far centre's set-back,
   * and keeps its reference length back from there; the first run starts at the first centre. Each turn's span lies between its
   * neighbours' runs, so it takes the turn's own change of arclength and any change of the following segment's length. Null when the
   * two paths' breakpoints are the same numbers, where the map is the identity; a span left without length is refused.
   */
  export function map(
    reference: IAutoMovieHumanConicPose.IPath,
    posed: IAutoMovieHumanConicPose.IPath,
  ): IAutoMovieHumanConicPose.MapResult {
    return humanConicPoseMap(reference, posed);
  }

  /**
   * The roll that brings a posed family's chart on each run to where the run's segment carries the reference chart.
   *
   * On run `k` the angle is read at the run's middle: from the posed path's own chart `u`, carried from `up` by the turns alone, toward
   * `v`, to the reference path's own `u` there, carried likewise, as `carried` maps it into the pose. Each angle is taken on the branch nearest the run
   * before it, and an angle under `NO_TWIST` is none. The roll's knots stand at each run's two ends, with the angle of the run before
   * (the first run: its own) at its start and its own at its end, so the roll holds across every turn; it is the local eased law
   * (`AutoMovieHumanConicLoft.IRoll.eases`), each knot's ease the half length of the turn beside it, none at the path's two ends,
   * and where a run is shorter than its two eases together they share it in proportion. A run whose two angles are equal therefore
   * holds that angle exactly: one natural cubic through every knot stood 1e-9 rad off zero on the thigh of a leg whose foot alone
   * had turned, and a root whose planes must agree to 64 machine epsilons refused it. Absent when no run's angle reaches `NO_TWIST`.
   *
   * A run whose segment does not turn about its own axis on the one before it (`stiff`), as a hand does not on the radius, holds its own
   * angle along its whole length, and the run before it, the forearm that does pronate, ends at that angle: spread along the hand, the
   * wrist's 19 degrees at f1's neutral wrung the palm against the thumb's bone by 5 mm at the thenar.
   *
   * @param reference The family as stored, in the reference pose.
   * @param posed Its centres, halves and `up` at the pose, without a roll.
   * @param carried A direction of the reference pose on run `k`, as that run's segment carries it to the pose.
   * @param stiff Whether run `k`'s segment has no axial turn on the run before it.
   */
  export function twist(
    reference: IAutoMovieHumanConicLoft.IFamily,
    posed: Pick<IAutoMovieHumanConicLoft.IFamily, "centres" | "halves" | "up">,
    carried: (
      run: number,
      direction: AutoMovieVector3Tuple,
    ) => AutoMovieVector3Tuple,
    stiff: ((run: number) => boolean) | undefined = undefined,
  ): IAutoMovieHumanConicLoft.IRoll | undefined {
    return humanConicPoseTwist(reference, posed, carried, stiff);
  }

  /**
   * A family carried to a pose: its centres and `up` as given, its halves keeping every set-back, its stations mapped, and the roll its
   * joints' twists ask for. Its section values, layout and relief nets are the family's own arrays; where no station moves, so are its
   * `knots`, `tips` and reliefs. `station` maps a station of the reference family to the posed one.
   *
   * A family that already rolls its chart (`roll`) keeps that roll on mapped knots; such a family whose joints also twist is refused,
   * since one roll would have to carry both. A family's origin line (`origin`) is its own array too: one shift per knot in the section
   * chart, which the posed path carries with its frames, so it needs no mapping when the knots' stations are mapped.
   *
   * `stations` says what moved the centres. A pose (`"pose"`) keeps every bone's length, so the stations are mapped by `map`, of slope
   * one on every run. A person's segment lengths (`"material"`) stretch the runs themselves: the family keeps its stations as the
   * reference's material coordinate and its consumer reads the person's path through `AutoMovieHumanMaterialPath`, so no station is
   * mapped here and `station` is null. The pose map must not carry a length: it puts a bone's whole change of length into the span of
   * the turn before it, and refuses a bone shortened by more than that span.
   */
  export function repose(
    family: IAutoMovieHumanConicLoft.IFamily,
    centres: AutoMovieVector3Tuple[],
    up: AutoMovieVector3Tuple,
    carried: IAutoMovieHumanConicPose.ReposeCarried,
    stations: "pose" | "material" | undefined = undefined,
    stiff?: (run: number) => boolean,
  ): IAutoMovieHumanConicPose.IReposeResult {
    return humanConicPoseRepose(family, centres, up, carried, stations, stiff);
  }
}
