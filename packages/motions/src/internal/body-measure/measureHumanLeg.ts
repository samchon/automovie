import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/** Sum the leg links to the ankle or sole. */
export function measureHumanLeg(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  to: "ankle" | "sole" = "ankle",
): number {
  const measure: IAutoMovieBodyMeasure = body.measure;
  const ankle: number = measure.thigh + measure.shank;
  return to === "ankle" ? ankle : ankle + measure.ankleHeight;
}
