import type {
  IAutoMovieEnvironmentCarrierCar,
  IAutoMovieEnvironmentCarrierStop,
} from "@automovie/interface";

/** Select the same drive names for the prepared open pose and the resting fixture. */
export function carrierRestControls(
  car: Pick<IAutoMovieEnvironmentCarrierCar, "id" | "rest" | "joints" | "entrances">,
  stops: readonly Pick<IAutoMovieEnvironmentCarrierStop, "id" | "car" | "at" | "entrance">[],
): readonly string[] | undefined {
  const stop = stops.find((item) =>
    (item.car === undefined || item.car === car.id) &&
    (typeof car.rest === "string" ? item.id === car.rest : item.at === car.rest),
  );
  if (stop?.entrance === undefined) return car.joints;
  return car.entrances && Object.hasOwn(car.entrances, stop.entrance)
    ? car.entrances[stop.entrance]!.joints
    : undefined;
}
