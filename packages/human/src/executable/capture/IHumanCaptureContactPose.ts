import type { IHumanSelfContactDeclaration } from "../../internal/self-contact/IHumanSelfContactDeclaration";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureGroup } from "./IHumanCaptureGroup";

/** One pose of the contact matrix, what it shows and the contacts that it declares. */
export interface IHumanCaptureContactPose extends Pick<IHumanCaptureGroup, "of" | "from"> {
  readonly action: IHumanCaptureAction;

  /** The contacts the pose is expected to make. */
  readonly declarations: readonly IHumanSelfContactDeclaration[];
}
