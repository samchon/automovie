import type { IAutoMovieMotionHumanSegment, IAutoMovieMotionHumanPreparedRoot, IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";
import type { IHumanGroupEndpoint as IEndpoint } from "./IHumanGroupEndpoint";
import type { IHumanGroupArticulation } from "./IHumanGroupArticulation";
import { isHumanGroupRotationConstant } from "./isHumanGroupRotationConstant";
import { isHumanGroupCurveConstant } from "./isHumanGroupCurveConstant";
import { refuseHumanGroupContact as refuse } from "./refuseHumanGroupContact";
import { prepareHumanGroupArticulation } from "./prepareHumanGroupArticulation";

/** Admit only angular paths whose displayed pose follows direct prepared curves. */
export function admitHumanGroupArticulation(
  axis: string,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  sites: readonly IEndpoint[],
  to: number,
): IHumanGroupArticulation | undefined {
  const { motion } = segment.composed;
  const roots: IAutoMovieMotionHumanPreparedRoot[] = motion.tracks.filter(
    (track) => track.type === "root",
  );
  const turn: IAutoMovieMotionHumanPreparedRoot | undefined = roots.find(
    ({ rotation }) => !isHumanGroupRotationConstant(rotation),
  );
  const joints: IAutoMovieMotionHumanPreparedJoint[] = motion.tracks
    .filter((track) => track.type === "joint")
    .filter(({ angles }) => !isHumanGroupCurveConstant(angles));
  if (turn === undefined && joints.length === 0) return undefined;
  if (
    roots.length > 1 ||
    to > segment.offset + segment.motion.end ||
    segment.motion.contacts.length !== 0 ||
    motion.contacts.length !== 0
  )
    throw refuse(axis, person.performer.subject, "an articulated group member needs an unplanted root and direct joints");
  const articulation: ReturnType<typeof prepareHumanGroupArticulation> = prepareHumanGroupArticulation(
    person.performer.body,
    turn?.rotation,
    joints,
    sites.map(({ bone, local }) => ({ bone, point: local })),
  );
  if (!articulation.success)
    throw refuse(axis, person.performer.subject, articulation.reason);
  return articulation;
}
