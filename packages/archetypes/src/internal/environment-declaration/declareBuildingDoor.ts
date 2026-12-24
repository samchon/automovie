import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentOpeningFillModel,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createDoorArchetype } from "../building-openings/createDoorArchetype";

/** Bind the opening panel to the leaf joint when declaring the door. */
export function declareBuildingDoor(
  location: IAutoMovieCompilerLocation | undefined,
  { door, open, id }: AutoMovieArchetypeEnvironment.IBuildingDoorOpening,
  seed?: number,
): IAutoMovieEnvironmentOpeningFillModel {
  return {
    type: "model",
    model: createDoorArchetype(
      { ...door, id, location, kind: "hinged" },
      seed,
      "leaf",
    ),
    aperture: "aperture",
    joints: ["leaf"],
    ...(open === undefined ? {} : { values: { leaf: open } }),
  };
}
