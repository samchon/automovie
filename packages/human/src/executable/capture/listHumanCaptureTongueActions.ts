import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { AutoMovieHumanTonguePose } from "../../skeleton/pose/AutoMovieHumanTonguePose";
import { HUMAN_CAPTURE_TONGUE_POSES } from "./HUMAN_CAPTURE_TONGUE_POSES";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import { faceHumanCaptureAction } from "./faceHumanCaptureAction";

/** Expose each signed tongue control through the same open jaw and the links of the tongue. */
export function listHumanCaptureTongueActions(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "model" | "tongueMotions">,
): IHumanCaptureAction[] {
  const read: ReturnType<typeof AutoMovieHumanTonguePose.prepare> =
    AutoMovieHumanTonguePose.prepare(prepared);
  return HUMAN_CAPTURE_TONGUE_POSES.map(({ name, tongue }): IHumanCaptureAction => ({
    ...faceHumanCaptureAction(`tongue ${name}`, { jawOpen: 0.8 }, { root: null, values: read(tongue) }),
    tongue,
  }));
}
