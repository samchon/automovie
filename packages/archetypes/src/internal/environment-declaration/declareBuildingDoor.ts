import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentOpeningFillModel,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createDoorArchetype } from "../building-openings/createDoorArchetype";

/** A door as what fills an opening, whose leaf the opening drives. */
export function declareBuildingDoor(
  location: IAutoMovieCompilerLocation | undefined,
  { door, open, id }: AutoMovieArchetypeEnvironment.IBuildingDoorOpening,
  seed?: number,
): IAutoMovieEnvironmentOpeningFillModel {
  return {
    type: "model",
    model: createDoorArchetype({ ...door, id, location }, seed, "leaf"),
    aperture: "aperture",
    joints: ["leaf"],
    ...(open === undefined ? {} : { values: { leaf: open } }),
  };
}
