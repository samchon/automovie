import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/** Sum the arm links to the wrist, palm or fingertip. */
export function measureHumanArm(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  to: "wrist" | "palm" | "tip" = "wrist",
): number {
  const measure: IAutoMovieBodyMeasure = body.measure;
  const wrist: number = measure.upperArm + measure.forearm;
  if (to === "wrist") return wrist;
  return wrist + (to === "palm" ? measure.hand / 2 : measure.hand);
}
