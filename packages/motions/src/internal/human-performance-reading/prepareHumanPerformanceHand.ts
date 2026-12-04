import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { HumanPropHold } from "../../perform/internal/HumanPropHold";
import { findHumanPerson } from "../action-placement";
import { prepareReadHumanFrame } from "../../perform/internal/prepareReadHumanFrame";
import { prepareMissingHumanPerformanceRead } from "./prepareMissingHumanPerformanceRead";
import { preparePlacedHumanPerformanceBones } from "./preparePlacedHumanPerformanceBones";

/**
 * A hand's grip-socket point with the hand bone's world rotation.
 */
export function prepareHumanPerformanceHand(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  side: AutoMovieHumanSide,
): NonNullable<IAutoMovieMotionHumanPerformanceState.IGrip["hand"]> {
  const person: IAutoMovieMotionHumanSegment.IPerson | undefined =
    findHumanPerson(self, subject);
  if (person === undefined) return prepareMissingHumanPerformanceRead(self, subject);
  const { body }: IAutoMovieMotionHumanPerformer = person.performer;
  const { gripLeft, gripRight } = body.surfaces.sockets;
  const bones: (t: number) => IAutoMovieResolvedBones = preparePlacedHumanPerformanceBones(
    body,
    prepareReadHumanFrame(person),
    [(side === "left" ? gripLeft : gripRight).bone],
  );
  const attachment: ReturnType<typeof HumanPropHold.bindFrame> =
    HumanPropHold.bindFrame(body, { side });
  return (t, carrierBones): IAutoMovieRigidTransform =>
    attachment.frame(
      carrierBones?.(t, subject, attachment.index) ?? bones(t),
    );
}
