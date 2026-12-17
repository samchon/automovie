import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentRide,
  IAutoMovieEnvironmentStation,
  IAutoMovieResult,
  IAutoMovieTrackedRide,
} from "@automovie/interface";

/** The coarse rails' gauge unless the author states one, metres. */
const GAUGE: number = 1.2;

/** The usable waiting width beside the car, metres. */
const PLATFORM_WIDTH: number = 1.5;

/** The least length of a platform along the track, metres. */
const PLATFORM_LENGTH: number = 3;

/**
 * A platform's thickness, metres: that of the floors and spans of
 * `AutoMovieArchetypeEnvironment` unless their author states another.
 */
const PLATFORM_THICKNESS: number = 0.18;

/**
 * A tracked ride with one car, as a declaration for the environment compiler.
 *
 * The rails and the platforms have the sizes of `createTrackedRide` of automovie
 * `aae68a6b2c` (`track-construction/createTrackedRide.ts`), whose platforms were
 * surfaces without a body.
 *
 * @param input Path, car, rest distance, stops and gauge.
 */
export function declareEnvironmentRide({
  path,
  car,
  boarding,
  rest,
  stops,
  gauge = GAUGE,
}: IAutoMovieTrackedRide): IAutoMovieResult<
  IAutoMovieEnvironmentRide,
  IAutoMovieArchetypeError,
  null
> {
  const threshold: IAutoMovieAffordance | undefined = car.affordances?.find(
    ({ id }): boolean => id === boarding,
  );
  return {
    success: true,
    value: {
      type: "ride",
      path,
      rail: {
        gauge,
        width: 0.1,
        height: 0.12,
        segments: 32,
        finish: { color: "#696f7d", roughness: 0.52 },
      },
      cars: [
        { id: CAR, model: { type: "compiled", model: car }, boarding, rest },
      ],
      stations: Object.entries(stops).map(
        ([id, at]): IAutoMovieEnvironmentStation => ({
          id,
          car: CAR,
          at,
          length: Math.max(PLATFORM_LENGTH, threshold?.depth ?? 0),
          width: PLATFORM_WIDTH,
          thickness: PLATFORM_THICKNESS,
          finish: { color: "#b9b4a9" },
        }),
      ),
    },
  };
}

/** The name of the ride's only car. */
const CAR: string = "carrier";
