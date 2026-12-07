import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { GET_UP_POSES } from "../../floor-support/recovery/GET_UP_POSES";
import {
  prepareSupportKeyPreferred,
} from "../../locomotion/prepareSupportKeyPreferred";
import {
  prepareSupportContactOnFloors,
} from "../../support-contacts/prepareSupportContactOnFloors";

/**
 * Lower or rise about the foot locations established in the preceding stance.
 */
export function prepareSquat(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanPosture,
): (from: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
  const floor: (from: IAutoMovieMotionHumanPosture) => IAutoMovieVector3[] =
    prepareSupportContactOnFloors(body, ["leftFoot", "rightFoot"]);
  const lowered: ReturnType<typeof prepareSupportKeyPreferred> =
    prepareSupportKeyPreferred(body, base, {
      contacts: [
        { part: "leftFoot", kind: "bear" },
        { part: "rightFoot", kind: "bear" },
      ],
      prefer: GET_UP_POSES.squat,
    });
  return (from: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture => {
    const [left, right]: IAutoMovieVector3[] = floor(from);
    return lowered(
      from,
      (
        contact: IAutoMovieMotionHumanSupport.IContact,
      ): IAutoMovieVector3 | null =>
        contact.part === "leftFoot" ? left! : right!,
    );
  };
}
