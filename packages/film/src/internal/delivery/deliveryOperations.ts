import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import { admitDelivery } from "./admitDelivery";
import { captureDelivery } from "./captureDelivery";
import { deliveryFailure } from "./deliveryFailure";
import { holdDeliveryClip } from "./holdDeliveryClip";
import { matchDelivery } from "./matchDelivery";
import { placeSurfaceSwitch } from "./placeSurfaceSwitch";
import { shareSurfaceTolerance } from "./shareSurfaceTolerance";
import { simplifySurfaceMotion } from "./simplifySurfaceMotion";

export function deliveryOperations(
  clock: IAutoMovieFilmFrameClock,
): Required<
  Pick<
    IAutoMovieCompilerFilm,
    | "captureDelivery"
    | "admitDelivery"
    | "simplifySurfaceMotion"
    | "placeSurfaceSwitch"
    | "holdDeliveryClip"
    | "shareSurfaceTolerance"
  >
> {
  return {
    captureDelivery: (
      input: IAutoMovieFilmDeliveryGeneration,
      writer: IAutoMovieFilmDeliveryCapture.IWriter,
    ): ReturnType<typeof captureDelivery> =>
      guard((): ReturnType<typeof captureDelivery> => {
        const matched: ReturnType<typeof matchDelivery> = matchDelivery(
          input,
          clock,
        );
        return matched.success
          ? captureDelivery(matched.value, input, writer)
          : matched;
      }),
    admitDelivery,
    simplifySurfaceMotion,
    placeSurfaceSwitch,
    holdDeliveryClip,
    shareSurfaceTolerance,
  };
}

/** Answer with a finding where the provider of the generation throws. */
function guard<T>(run: () => T): T | ReturnType<typeof deliveryFailure> {
  try {
    return run();
  } catch (error) {
    return deliveryFailure(
      error instanceof Error
        ? error.message
        : "The generation could not be captured.",
    );
  }
}
