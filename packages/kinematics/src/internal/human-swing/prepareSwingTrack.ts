import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBase as Base,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IAerialInput } from "../human-aerial/IAerialInput";
import { aerialMassHistory } from "../human-aerial/aerialMassHistory";
import { prepareAerialTrack } from "../human-aerial/prepareAerialTrack";
import { enteredGrips } from "../human-hanging/enteredGrips";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { ISwingClock } from "./ISwingClock";
import { prepareSwingPath } from "./prepareSwingPath";
import { swingBottom } from "./swingBottom";
import { swingWindow } from "./swingWindow";

/**
 * Swing a hanging body from the grips it entered with, and hand it to its
 * flight where the hands let go.
 *
 * The body keeps its shape, so its root turns about the axis and the hands stay
 * where they are. After the release the flight carries the same mass centre and
 * the same turning speed on.
 */
export function prepareSwingTrack(
  clock: ISwingClock,
  part: Extract<IHumanAction.Part, { type: "swing" }>,
  rig: IRig,
  action: IHumanAction,
  root: Frame,
  joints: readonly IAutoMovieJointPose[],
  contacts: readonly Reader.IContact[],
  station?: IAerialInput["station"],
): Result<ISupportTrack, Finding, null> {
  const { row, aerial } = action;
  const { end: cut } = row.interval;
  const { props } = part;
  const window = swingWindow(part, clock, row.instants);
  if (!window.success) return window;
  const { opens, frees, ends } = window.value;
  const release: number = props.release ? ends : Infinity;
  const holds: Base.ISupportContact<string>[] = [];
  // A rope moves with the hands, so only a fixed bar can hold them to a frame.
  if (!props.pivot) for (const { effector, target } of props.holds) {
    if (effector.type !== "hand" || target.type === "surface")
      return motionFailure("motion.swing", "service", row.action, "two hands on a bar", "Only gripping hands can swing the body.",
        ["props", "holds"]);
    holds.push({ effector: { type: "hand", side: effector.side }, kind: "grip", target });
  }
  const held = enteredGrips(row, rig, root, joints, contacts, Math.min(cut, release), station, props.pivot ? undefined : holds);
  if (!held.success) return held;
  const { bones } = held.value;

  // The clock measured the body before its hang was fitted. Both have to be the same body.
  const centre: Vector | undefined = aerialMassHistory(rig, joints, null, 0)?.(0).centre;
  if (!centre)
    return motionFailure("motion.swing", "reference", row.action, "the measured segments of the body", "The swing has no mass to turn.");
  const apart: number = V.distance(Rigid.preparePoint(root)(centre), Rigid.preparePoint(clock.entry)(clock.centre));
  const turned: number = Q.angle(root.rotation, clock.entry.rotation) / Q.DEG2RAD;
  if (!(apart <= Tolerance.FILM_SITE && turned <= Tolerance.FILM_SITE_ATTITUDE))
    return motionFailure("motion.swing", "support", row.action, "the hang that the clock measured",
      `The fitted body hangs ${apart.toFixed(3)} m and ${turned.toFixed(1)} degrees from the one that was timed.`);

  const path = prepareSwingPath({ ...clock, entry: root }, opens, frees);
  const knots: Set<number> = new Set([opens, frees, Math.min(cut, ends)]);
  for (let pass: number = 1; ; ++pass) {
    const second: number = frees + swingBottom(clock, `bottom${pass}`)!;
    if (!(second < Math.min(cut, ends))) break;
    knots.add(second);
  }
  let flight: ISupportTrack | undefined;
  if (aerial && ends < cut) {
    const from: Frame = path(ends, true).root;
    if (!(V.distance(from.position, aerial.entry.position) <= Tolerance.FILM_SITE))
      return motionFailure("motion.swing", "support", row.action, "the flight from where the hands let go",
        "The flight was timed from another place.");
    const flown = prepareAerialTrack(aerial, rig, action, joints, station, bones);
    if (!flown.success) return flown;
    flight = flown.value;
    for (const time of flight.knots) knots.add(time);
  }
  return { success: true, value: {
    contacts: [...held.value.contacts, ...flight?.contacts ?? []], footfalls: flight?.footfalls ?? [],
    airborne: flight?.airborne, unbalanced: flight?.unbalanced, knots: [...knots].sort((a, b) => a - b),
    at(second, left) {
      const time: number = Math.min(cut, Math.max(opens, second));
      if (flight && (time > ends || (time === ends && !left))) return flight.at(time, left);
      const swung = path(time, left);
      return { root: swung.root, velocity: swung.velocity, angularVelocity: swung.spin, joints, limbs: {} };
    },
  } };
}
