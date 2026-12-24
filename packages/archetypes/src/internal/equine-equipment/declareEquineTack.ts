import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackProps } from "./IEquineTackProps";
import { declareEquineBareback } from "./declareEquineBareback";
import { declareEquineHarness } from "./declareEquineHarness";
import { declareEquineLead } from "./declareEquineLead";
import { declareEquineMane } from "./declareEquineMane";
import { declareEquinePackSaddle } from "./declareEquinePackSaddle";
import { declareEquinePillion } from "./declareEquinePillion";
import { declareEquineSaddle } from "./declareEquineSaddle";
import { declareEquineSideSaddle } from "./declareEquineSideSaddle";
import { declareEquineSurcingle } from "./declareEquineSurcingle";
import { declareEquineTrick } from "./declareEquineTrick";

/**
 * Equipment adds its measured parts to the declared total.
 *
 * @todo Waits for a strap that bends and slides on a body as it moves. It
 *   replaces the bands here, each of which is laid on the horse at rest and then
 *   keeps that form.
 */
export function declareEquineTack(
  d: IEquineTackProps,
): readonly IEquineTackForm[] {
  switch (d.tack) {
    case "saddle":
    case "both":
    case "double":
    case "trick":
      return [
        ...declareEquineSaddle(d),
        ...(d.tack === "both" ? [declareEquineHarness(d)] : []),
        ...(d.tack === "double" ? [declareEquinePillion(d)] : []),
        ...(d.tack === "trick" ? [declareEquineTrick(d)] : []),
        declareEquineLead(d),
        declareEquineMane(d.maneGrip, d.maneRun),
      ];
    case "bareback":
      return [...declareEquineBareback(d), declareEquineLead(d)];
    case "harness":
      return [declareEquineHarness(d)];
    case "pack":
      return [declareEquinePackSaddle(d), declareEquineLead(d)];
    case "sidesaddle":
      return [...declareEquineSideSaddle(d), declareEquineLead(d)];
    case "surcingle":
      return [declareEquineSurcingle(d)];
    case "bare":
      return [];
  }
}
