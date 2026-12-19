import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  AutoMovieModelMaterial,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";

/** Compile a stock service part, whose one dimension is its scenic mass. */
export function compileWheelServicePart<Id extends string>({
  family,
  mass,
  material = "steel",
  rests,
  id,
  ...declaration
}: Omit<IAutoMovieModelDeclaration<Id, "mass">, "dimensions" | "physics"> & {
  family: string;
  mass: number;
  material?: AutoMovieModelMaterial;
  rests?: AutoMovieModelMaterial;
}): AutoMovieArchetype<Id, "mass"> {
  const dimensions = readArchetypeOperation(
    AutoMovieCoreModelCompiler.draw<"mass">({
      family,
      units: { mass: "kg" },
      bands: {
        mass: AutoMovieArchetypeBand.of(
          "kg",
          mass,
          mass,
          "the stock part's scenic mass, an estimate no source gives",
          true,
        ),
      },
    }),
  );
  return readArchetypeOperation(
    AutoMovieArchetype.compile<Id, "mass">({
      ...declaration,
      id: id ?? family,
      dimensions,
      physics: {
        mass,
        material,
        ...(rests === undefined ? {} : { rests }),
      },
    }),
  );
}
