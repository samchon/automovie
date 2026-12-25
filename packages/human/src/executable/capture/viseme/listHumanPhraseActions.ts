import type { IAutoMovieRigPose } from "@automovie/interface";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import { faceHumanCaptureAction } from "../faceHumanCaptureAction";
import type { IHumanCapturePhrase } from "./IHumanCapturePhrase";

/**
 * Speak a phrase in one held pose, an action per frame.
 *
 * @param pose What the body holds. Absent, it rests.
 */
export function listHumanPhraseActions(
  { frames, at }: IHumanCapturePhrase,
  name: string,
  pose?: IAutoMovieRigPose,
): IHumanCaptureAction[] {
  return Array.from({ length: frames }, (_, frame): IHumanCaptureAction =>
    faceHumanCaptureAction(`${name} ${frame}`, at(frame), pose));
}
