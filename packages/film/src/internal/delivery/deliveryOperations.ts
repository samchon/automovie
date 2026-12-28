import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import { admitDelivery } from "./admitDelivery";
import { captureDelivery } from "./captureDelivery";
import { deliveryFailure } from "./deliveryFailure";
import { matchDelivery } from "./matchDelivery";

export function deliveryOperations(
  clock: IAutoMovieFilmFrameClock,
): Pick<IAutoMovieCompilerFilm, "captureDelivery" | "admitDelivery"> {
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
