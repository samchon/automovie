import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { EQUINE_SADDLE_WEIGHT } from "./EQUINE_SADDLE_WEIGHT";
import { EQUINE_SIDE_SADDLE_WEIGHT } from "./EQUINE_SIDE_SADDLE_WEIGHT";
import type { IEquinePackSaddleResult } from "./IEquinePackSaddleResult";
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
import { saddleEquinePack } from "./saddleEquinePack";

/**
 * What an equid wears under each tack, and its mass in kilograms, which is 0
 * for tack whose weight no maker states.
 */
export function declareEquineTack(
  tack: AutoMovieArchetypeEquine.Tack,
  props: IEquineTackProps,
): { forms: readonly IEquineTackForm[]; mass: number } {
  const ridden = (
    trick: boolean,
    more: readonly IEquineTackForm[],
  ): ReturnType<typeof declareEquineTack> => ({
    forms: [
      ...declareEquineSaddle(props, trick),
      ...more,
      declareEquineLead(props),
      declareEquineMane(),
    ],
    mass: EQUINE_SADDLE_WEIGHT,
  });
  switch (tack) {
    case "saddle":
      return ridden(false, []);
    case "double":
      return ridden(false, [declareEquinePillion(props)]);
    case "trick":
      return ridden(true, [declareEquineTrick(props)]);
    case "both":
      return ridden(false, [declareEquineHarness(props)]);
    case "harness":
      return { forms: [declareEquineHarness(props)], mass: 0 };
    case "bareback":
      return {
        forms: [...declareEquineBareback(props), declareEquineLead(props)],
        mass: 0,
      };
    case "sidesaddle":
      return {
        forms: [...declareEquineSideSaddle(props), declareEquineLead(props)],
        mass: EQUINE_SIDE_SADDLE_WEIGHT,
      };
    case "surcingle":
      return { forms: [declareEquineSurcingle()], mass: 0 };
    case "pack": {
      const size: Readonly<IEquinePackSaddleResult> = saddleEquinePack(
        props.d.withersHeight,
      );
      return {
        forms: [declareEquinePackSaddle(props, size), declareEquineLead(props)],
        mass: size.rigged,
      };
    }
    case "bare":
      return { forms: [], mass: 0 };
  }
}
