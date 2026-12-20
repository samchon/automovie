import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { createBunkBedArchetype } from "./createBunkBedArchetype";
import { createCribArchetype } from "./createCribArchetype";
import { createGurneyArchetype } from "./createGurneyArchetype";
import { createHospitalBedArchetype } from "./createHospitalBedArchetype";
import { createMattressArchetype } from "./createMattressArchetype";
import { createPlatformBedArchetype } from "./createPlatformBedArchetype";

/** A saved platform bed, loose mattress, care bed, crib or bunk. */
export function createBedArchetype(
  params: AutoMovieArchetypeBed.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBed.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  switch (params.kind) {
    case "mattress":
      return createMattressArchetype(params, seed);
    case "hospital":
      return createHospitalBedArchetype(params, seed);
    case "gurney":
      return createGurneyArchetype(params, seed);
    case "crib":
      return createCribArchetype(params, seed);
    case "bunk":
      return createBunkBedArchetype(params, seed);
    case "double":
    case "single":
      return createPlatformBedArchetype(
        { ...params, kind: params.kind },
        seed,
      );
  }
}
