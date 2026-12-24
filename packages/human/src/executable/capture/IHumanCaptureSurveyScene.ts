import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanCaptureShot } from "./IHumanCaptureShot";

/** The drawn pictures of a survey. */
export interface IHumanCaptureSurveyScene extends IHumanCaptureActionScene {
  readonly frames: readonly IHumanCaptureShot[];

  /** The picture of the last seek, and the first one before. */
  shown(): IHumanCaptureShot;
}
