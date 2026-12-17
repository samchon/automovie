import type {
  IAutoMovieModelAnchor,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

type IStation = IAutoMovieModelAnchor.IStation;

/**
 * A shape's stations, each stated in the one way that shape has.
 *
 * @param key The field that states the place, such as `at`.
 * @param read Computes the frame of a station stated so.
 * @returns A reader that refuses a station stated another way.
 */
export function stateModelStation<Key extends "at" | "section" | "arc" | "distance">(
  key: Key,
  read: (
    station: Extract<IStation, Record<Key, number>>,
  ) => IAutoMovieRigidTransform,
): (station: IStation) => IAutoMovieRigidTransform {
  return (station: IStation): IAutoMovieRigidTransform => {
    if (!(key in station))
      throw new Error(
        `its stations are stated by "${key}", not by "${Object.keys(station)[0]}"`,
      );
    return read(station as Extract<IStation, Record<Key, number>>);
  };
}
