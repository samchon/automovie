import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanCustody, IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * This performer's contact frame of a shared meeting.
 */
export function frameOf(
  context: IAutoMovieMotionHumanActionContext,
  meeting: IAutoMovieMotionHumanCustody.IGive["meeting"],
): IAutoMovieRigidTransform {
  const role: { name: string } | undefined = meeting.meeting.roles.find(
    (r: { subject: string }): boolean => r.subject === context.subject,
  );
  const frame: IAutoMovieRigidTransform | undefined =
    role === undefined ? undefined : meeting.frames[role.name];
  if (frame === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "meeting",
      value: context.subject,
      feasible: {
        kind: "alternatives",
        values: meeting.meeting.roles.map(
          (r: { subject: string }): string => r.subject,
        ),
      },
      reason: `${context.subject} plays no role of the meeting`,
      fix: "share the meeting with a role this performer plays",
    });
  return frame;
}
