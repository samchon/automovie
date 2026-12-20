import type { AutoMovieModelMaterial, IAutoMovieModelDeclaration } from "@automovie/interface";

/** Declare a mating component with an independently measured mass. */
export function declareWheelServicePart<Id extends string>({
  family, mass, material = "steel", rests, id, ...declaration
}: Omit<IAutoMovieModelDeclaration<Id, "mass">, "id" | "type" | "draw" | "physics"> & {
  id?: string;
  family: string;
  mass: number;
  material?: AutoMovieModelMaterial;
  rests?: AutoMovieModelMaterial;
}): IAutoMovieModelDeclaration<Id, "mass"> {
  return {
    ...declaration,
    type: "model",
    id: id ?? family,
    draw: {
      family,
      units: { mass: "kg" },
      fixed: { mass },
      limits: {
        mass: {
          required: true, minimum: 0, maximum: null, open: "minimum",
          unit: "kg", source: "Measured service component.",
        },
      },
    },
    physics: {
      mass: { dimension: "mass" },
      material,
      ...(rests === undefined ? {} : { rests }),
    },
  };
}
