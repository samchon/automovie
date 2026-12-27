import type {
  IAutoMovieCompilerFilm,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmDeliveryPlan,
  IAutoMovieFilmFrameClock,
} from "@automovie/interface";

import { admitDelivery } from "./admitDelivery";
import { captureDelivery } from "./captureDelivery";
import { deliveryFailure } from "./deliveryFailure";
import { holdDeliveryClip } from "./holdDeliveryClip";
import { matchDelivery } from "./matchDelivery";
import { measureDelivery } from "./measureDelivery";
import { measureDeliveryInfluences } from "./measureDeliveryInfluences";
import { packDeliveryTrack } from "./packDeliveryTrack";
import { placeSurfaceSwitch } from "./placeSurfaceSwitch";
import { prepareDeliveryTrack } from "./prepareDeliveryTrack";
import { shareSurfaceTolerance } from "./shareSurfaceTolerance";
import { simplifySurfaceMotion } from "./simplifySurfaceMotion";

export function deliveryOperations(
  clock: IAutoMovieFilmFrameClock,
): Pick<
  IAutoMovieCompilerFilm,
  | "planDelivery"
  | "admitDelivery"
  | "simplifySurfaceMotion"
  | "placeSurfaceSwitch"
  | "holdDeliveryClip"
  | "shareSurfaceTolerance"
> & Required<Pick<IAutoMovieCompilerFilm, "captureDelivery">> {
  function planDelivery(
    input: IAutoMovieFilmDeliveryGeneration,
  ): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
    const { generation: { outcomes }, request, resources, influences: studies = [] } = input;
    const matched: ReturnType<typeof matchDelivery> = matchDelivery(
      input,
      clock,
    );
    if (!matched.success) return matched;
    if (!input.bindings.length && !resources.length)
      return deliveryFailure("Empty delivery bindings.");
    const captured: ReturnType<typeof captureDelivery> = captureDelivery(
      matched.value,
      input,
      { prepareTrack: prepareDeliveryTrack, packTrack: packDeliveryTrack },
    );
    if (!captured.success)
      return { ...captured, value: structuredClone(outcomes) };
    const { takes } = captured.value;
    const measured: ReturnType<typeof measureDelivery> = measureDelivery(
      resources,
      takes,
      request,
      outcomes,
    );
    if (!measured.success) return measured;
    const influences: ReturnType<typeof measureDeliveryInfluences> = studies.length
      ? measureDeliveryInfluences(studies, resources, takes)
      : [];
    const warnings: NonNullable<typeof captured.warnings> = [
      ...(captured.warnings ?? []),
      ...(measured.warnings ?? []),
      ...(influences ? [] : deliveryFailure(
        "Invalid palette, node hierarchy or packed influence. The skin is written and its reduction is not measured.",
        ["influences"],
      ).errors),
    ];
    return {
      success: true,
      value: {
        type: "plan",
        outcomes: measured.value,
        influences: influences ?? [],
        expected: {
          resources,
          channels: takes.flatMap(({ tracks }): IAutoMovieFilmDeliveryPlan.IChannel[] =>
            tracks.flatMap(({ channels }) => channels)),
        },
        segments: takes.map(({ segment }) => segment),
      },
      ...(warnings.length ? { warnings } : {}),
    };
  }
  return {
    planDelivery: (input): ReturnType<typeof planDelivery> =>
      guard((): ReturnType<typeof planDelivery> => planDelivery(input)),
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
