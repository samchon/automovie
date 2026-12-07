import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanBoneSurfaceFrame } from "../reference-frames/prepareHumanBoneSurfaceFrame";
import { meetingBearingRefusal } from "./meetingBearingRefusal";

export function verifyMeetingBearingGround(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  contacts: readonly Pick<IAutoMovieMotionHumanPreparedContact, "part" | "kind" | "support">[],
  axis: string,
): void {
  for (const [part, socket] of [
    ["leftFoot", "soleLeft"],
    ["rightFoot", "soleRight"],
  ] as const) {
    const plant = contacts.find(
      (contact): boolean => contact.part === part && contact.kind === "plant",
    );
    const support = plant?.support;
    const sole: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.sockets[socket];
    const bone = bones[AutoMovieEngineBoneIndex[sole.bone]];
    if (support?.kind !== "ground" || bone === undefined ||
        Math.abs(prepareHumanBoneSurfaceFrame(sole)(bone).position.y - (support.height ?? 0)) > AutoMovieEngineFilmTolerance.SLIP)
      throw meetingBearingRefusal("base", axis, part, "the displayed sole needs a continuous ground plant");
  }
}
