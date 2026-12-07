import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

/**
 * Assemble a rigid subset with its original materials and only its own
 * contacts.
 */
export function isolatedLiftModel(
  car: IAutoMovieModel,
  id: string,
  parts: IAutoMovieModelPart[],
  affordances?: IAutoMovieModel["affordances"],
): IAutoMovieModel {
  return {
    id,
    name: null,
    origin: "generated",
    acoustic: "metal",
    parts,
    skeleton: null,
    body: null,
    materials: car.materials,
    asset: null,
    ...(affordances === undefined ? {} : { affordances }),
  };
}
