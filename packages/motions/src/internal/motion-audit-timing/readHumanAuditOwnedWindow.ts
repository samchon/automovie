import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanSimulation,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type { IHumanAuditOwnedSegment } from "./IHumanAuditOwnedSegment";
import type { IHumanAuditOwnedWindow } from "./IHumanAuditOwnedWindow";

/** Resolve the solver's first take and subsequent hand-back for one performer. */
export function readHumanAuditOwnedWindow(
  record: IAutoMovieMotionHumanSimulation,
  subject: string,
): IHumanAuditOwnedWindow | null {
  const input: IAutoMoviePhysicalSimulationInput.IInput =
    record.simulation.input;
  const solved: IAutoMoviePhysicalSimulationInput.IBody | undefined =
    input.bodies.find(
      (candidate: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
        candidate.id === subject,
    );
  if (solved === undefined) return null;
  const events: readonly IAutoMoviePhysicalOwnershipEvent[] =
    record.simulation.cache.ownership.filter(
      (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
        event.body === subject,
    );
  const taken: IAutoMoviePhysicalOwnershipEvent[] = events.filter(
    (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
      event.kind !== "authored",
  );
  if (taken.length === 0) return null;
  const start: number = Math.min(
    ...taken.map(
      (event: IAutoMoviePhysicalOwnershipEvent): number => event.time,
    ),
  );
  const end: number = Math.max(
    ...taken.map(
      (event: IAutoMoviePhysicalOwnershipEvent): number => event.time,
    ),
  );
  const back: IAutoMoviePhysicalOwnershipEvent[] = events.filter(
    (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
      event.kind === "authored" && event.time > end,
  );
  const root: string = solved.profile.segments.find(
    (segment: IAutoMoviePhysicalSegment): boolean =>
      !solved.profile.joints.some(
        (joint: IAutoMoviePhysicalJoint): boolean =>
          joint.child === segment.bone,
      ),
  )!.bone;
  const segments: IHumanAuditOwnedSegment[] = solved.profile.segments.map(
    ({ bone }: IAutoMoviePhysicalSegment): IHumanAuditOwnedSegment => ({
      bone,
      part: partOf(bone),
      taken: taken.some(
        (event: IAutoMoviePhysicalOwnershipEvent): boolean =>
          event.bone === bone,
      ),
    }),
  );
  return {
    start: record.window.start + start,
    end:
      record.window.start +
      (back.length === 0
        ? input.duration
        : Math.min(
            ...back.map(
              (event: IAutoMoviePhysicalOwnershipEvent): number =>
                event.time,
            ),
          )),
    segments,
    root: segments.some(
      (segment: IHumanAuditOwnedSegment): boolean => segment.taken && segment.bone === root,
    ),
  };
}

/** Map a bone to the part that bears its contact. */
function partOf(
  bone: string,
): IAutoMovieMotionHumanContactWindow["part"] | undefined {
  switch (bone) {
    case "hips":
      return "seat";
    case "spine":
      return "back";
    case "neck":
    case "head":
      return "head";
    case "leftToes":
      return "leftFoot";
    case "rightToes":
      return "rightFoot";
    case "chest":
    case "leftUpperArm":
    case "rightUpperArm":
    case "leftLowerArm":
    case "rightLowerArm":
    case "leftHand":
    case "rightHand":
    case "leftUpperLeg":
    case "rightUpperLeg":
    case "leftLowerLeg":
    case "rightLowerLeg":
    case "leftFoot":
    case "rightFoot":
      return bone;
    default:
      return undefined;
  }
}
