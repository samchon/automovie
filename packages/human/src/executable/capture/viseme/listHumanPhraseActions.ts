import type { IAutoMoviePose } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCapturePhrase } from "./IHumanCapturePhrase";

/** Speak a phrase in one held pose, an action per frame. */
export function listHumanPhraseActions(
  { frames, at }: IHumanCapturePhrase,
  name: string,
  pose: IAutoMoviePose,
): IHumanCaptureAction[] {
  return Array.from({ length: frames }, (_, frame): IHumanCaptureAction =>
    ({ name: `${name} ${frame}`, sample: { pose, expression: at(frame) } }));
}
