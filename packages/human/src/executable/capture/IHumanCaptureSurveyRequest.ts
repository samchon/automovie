import type { HumanCaptureStance } from "./HumanCaptureStance";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";

/** Pictures that a caller asks for: some poses, and what to show of each. */
export interface IHumanCaptureSurveyRequest extends Pick<IHumanCaptureGroup, "of" | "from"> {
  /** Names of `HUMAN_CAPTURE_STANCES` and `HUMAN_CAPTURE_TOUCHES`, or stances of their own. */
  readonly poses: readonly (string | { readonly name: string; readonly stance: HumanCaptureStance })[];
}
