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
  const joint = door.kind === "sliding" ? "slide" : "leaf";
  return {
    type: "model",
    model: createDoorArchetype(
      door.kind === "sliding"
        ? { ...door, id, location }
        : { ...door, id, location, kind: "hinged" },
      seed,
      "leaf",
    ),
    aperture: "aperture",
    joints: [joint],
    ...(open === undefined ? {} : { values: { [joint]: open } }),
  };
}
