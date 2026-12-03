import { AutoMovieEngineMath, AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedLevel,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTouchEffectorLocal } from "../../compose/internal/prepareHumanTouchEffectorLocal";
import { prepareHumanLevelTrack } from "../../compose/prepared/prepareHumanLevelTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAlignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";

/** Require the local grip key to use the meeting's contact second. */
export function handoverContact<Instant extends string>(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  contact: Instant,
  meeting: IAutoMovieMotionHumanMeeting.IShared,
): number {
  const time: number = phases.time(contact);
  if (
    time >= 0 &&
    time < phases.end &&
    Math.abs(time - meeting.time) <= 1e-9
  )
    return time;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "phases",
    value: time,
    reason: `contact at ${time} s must match the shared meeting at ${meeting.time} s within the action`,
    fix: "place the contact phase at the meeting's second and leave time after it",
  });
}

interface ICustodyOffer {
  frame: IAutoMovieRigidTransform;
  level: IAutoMovieMotionHumanPreparedLevel;
}

/**
 * Keep the held prop upright, using its actual grip offset to orient the offer
 * before fitting the arm. The grip socket's target position stays fixed.
 */
export function prepareCustodyOffer(
  body: IAutoMovieMotionHumanBody,
  held: IAutoMovieMotionHumanHeld.IHeld,
  frame: IAutoMovieRigidTransform,
  end: number,
): ICustodyOffer {
  const rest: IAutoMovieMotionHumanTouchEffector.ILocalResult =
    prepareHumanTouchEffectorLocal(body, held.side)({
      surface: "grip",
      shape: "relaxed",
    });
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    held.frame.rotation,
    UP,
  );
  const socketFromHand: IAutoMovieQuaternion = prepareAlignHumanHandSurface({
    normal: UP,
    forward: AHEAD,
  })(rest);
  const axisInSocket: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(socketFromHand, axis);
  const correction: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, axisInSocket),
    UP,
  );
  return {
    frame: {
      position: frame.position,
      rotation: AutoMovieEngineQuaternion.multiply(correction, frame.rotation),
    },
    level: prepareHumanLevelTrack({
      start: 0,
      end,
      bone: `${held.side}Hand`,
      axis,
    }),
  };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
