import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { FEEDING_BOTTLE_UNITS } from "./FEEDING_BOTTLE_UNITS";


/** A round plastic bottle with a teat on top. */
export function createFeedingBottleArchetype(
  params: AutoMovieArchetypeFeedingBottle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFeedingBottle.Affordance,
  AutoMovieArchetypeFeedingBottle.Dimension
> {
  const height = { dimension: "height" } as const;
  const diameter = { dimension: "diameter" } as const;
  const teatLength = { dimension: "teatLength" } as const;
  const teatDiameter = { dimension: "teatDiameter" } as const;
  const mass = { dimension: "mass" } as const;
  const teatMass = { dimension: "teatMass" } as const;
  const barrel = { operator: "-", left: height, right: teatLength } as const;
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum",
    unit: "m", source: "Measured span of the assembled bottle.",
  } as const;
  return {
    type: "model",
    id: params.id ?? "feedingBottle",
    location: params.location,
    name: "a feeding bottle",
    draw: {
      family: "feedingBottle",
      units: FEEDING_BOTTLE_UNITS,
      seed,
      fixed: params,
      limits: {
        height: span,
        diameter: span,
        teatLength: { ...span, maximum: "height", open: "both", source: "The grip needs positive barrel length." },
        teatDiameter: { ...span, maximum: "diameter", source: "The teat sits entirely on the barrel." },
        mass: { ...span, unit: "kg", source: "Loaded bottle on the scale." },
        teatMass: { ...span, maximum: "mass", open: "both", unit: "kg", source: "The teat leaves positive barrel mass." },
      },
    },
    parts: [
      {
        id: "barrel",
        shape: { type: "cylinder", radius: { operator: "*", left: 0.5, right: diameter }, height: barrel },
        color: "#f4f1ea",
        mass: { operator: "-", left: mass, right: teatMass },
      },
      {
        id: "teat",
        shape: { type: "cylinder", radius: { operator: "*", left: 0.5, right: teatDiameter }, height: teatLength },
        color: "#e2b07a",
        mass: teatMass,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "barrel", align: { y: "min" } } },
      {
        parent: { part: "barrel", align: { y: "max" } },
        child: { part: "teat", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "barrel",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: diameter,
        length: barrel,
      },
      {
        id: "teat",
        kind: "socket",
        at: { part: "teat", align: { y: "max" } },
      },
    ],
    physics: { mass, material: "plastic" },
  };
}
