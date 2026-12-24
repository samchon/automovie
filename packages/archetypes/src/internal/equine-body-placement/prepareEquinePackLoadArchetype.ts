import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeEquinePackLoad } from "../../models/animals/equine/AutoMovieArchetypeEquinePackLoad";
import { touching } from "../contact-surfaces/touching";

/** Declare one asset for both sides, bounded by the same pad measurements. */
export function prepareEquinePackLoadArchetype(
  pad: AutoMovieArchetypeEquine.IPack,
  load: AutoMovieArchetypeEquinePackLoad.ILoad,
): AutoMovieArchetypeEquinePackLoad.IPrepared {
  const { id, length, height, thickness, mass, color } = load;
  const positive = {
    required: true,
    minimum: 0,
    open: "minimum",
    maximum: null,
    unit: "m",
    source: "Pack load dimensions",
  } as const;
  const box: IAutoMovieModelDeclaration<"rest"> = {
    type: "model",
    id,
    location: load.location,
    name: "pack load",
    draw: {
      family: "packLoad",
      units: { length: "m", height: "m", thickness: "m", mass: "kg" },
      fixed: { length, height, thickness, mass },
      limits: {
        length: {
          ...positive,
          maximum: pad.along,
          source: "Pad length along the back",
        },
        height: {
          ...positive,
          maximum: pad.across / 2,
          source: "One side of the pad",
        },
        thickness: positive,
        mass: { ...positive, unit: "kg", source: "Mass of one loaded box" },
      },
    },
    parts: [
      {
        id: "load",
        color,
        shape: {
          type: "box",
          width: { dimension: "length" },
          height: { dimension: "thickness" },
          depth: { dimension: "height" },
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "load", align: { y: "min" } } },
    ],
    sites: touching([{ id: "rest", at: { part: null } }]),
    physics: { mass: { dimension: "mass" }, material: "wood" },
  };
  return { models: { leftLoad: box, rightLoad: box } };
}
