import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanBoneSurfaceFrame } from "../reference-frames/prepareHumanBoneSurfaceFrame";
import { meetingBearingRefusal } from "./meetingBearingRefusal";

export function verifyMeetingBearingGround(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  contacts: readonly Pick<IAutoMovieMotionHumanPreparedContact, "part" | "kind" | "support">[],
  axis: string,
  film: number,
): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined {
  for (const [part, socket] of [
    ["leftFoot", "soleLeft"],
    ["rightFoot", "soleRight"],
  ] as const) {
    const plant = contacts.find(
      (contact): boolean => contact.part === part && contact.kind === "plant",
    );
    const support = plant?.support;
    const sole: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[socket];
    const bone = bones[AutoMovieCoreBoneIndex[sole.bone]];
    const point = bone === undefined
      ? undefined
      : prepareHumanBoneSurfaceFrame(sole)(bone).position;
    if (support?.kind !== "ground" || point === undefined ||
        Math.abs(point.y - (support.height ?? 0)) > AutoMovieCoreFilmTolerance.SLIP)
      return meetingBearingRefusal("base", axis, part, "the displayed sole needs a continuous ground plant", film, point);
  }
  return undefined;
}
