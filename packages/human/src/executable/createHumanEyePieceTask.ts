import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanEyeGlobeParams } from "../internal/head/eye-construction/IHumanEyeGlobeParams";
import type { IHumanEyePlacement } from "../internal/head/eye-construction/IHumanEyePlacement";
import type { IHumanPieceTask } from "./IHumanPieceTask";

/** Send only the frames and scalar controls read by detached globe realization. */
export function createHumanEyePieceTask(
  placed: Pick<IHumanEyePlacement, "frames">,
  params: IHumanEyeGlobeParams,
  chord: number,
  grid?: ReadonlyMap<string, IAutoMovieConstructionRealization.IFaceGrid>,
): Extract<IHumanPieceTask, { group: "eye" }> {
  const head: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get("head");
  const eye: IAutoMovieHumanSegmentFrame | undefined = placed.frames.get("eye");
  if (head === undefined || eye === undefined)
    throw new Error("detached globe requires head and eye frames");
  return {
    group: "eye",
    frames: new Map([
      ["head", head],
      ["eye", eye],
    ]),
    params: {
      globeDiameterMm: params.globeDiameterMm,
      apexRecessionMm: params.apexRecessionMm,
      equatorRecessionMm: params.equatorRecessionMm,
      posteriorRecessionMm: params.posteriorRecessionMm,
      limbalWidthMm: params.limbalWidthMm,
      visibleCapAdvanceMm: params.visibleCapAdvanceMm,
      capBlendMm: params.capBlendMm,
    },
    chord,
    ...(grid === undefined ? {} : { grid }),
  };
}
