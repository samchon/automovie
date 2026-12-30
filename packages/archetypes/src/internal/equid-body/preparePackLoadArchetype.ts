import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { AutoMovieArchetypePackLoad } from "../../models/animals/equid/AutoMovieArchetypePackLoad";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { TACK_DRESSES } from "../tack/TACK_DRESSES";

/** Declare one asset for both sides, bounded by the same pad measurements. */
export function preparePackLoadArchetype(
  pad: AutoMovieArchetypeEquid.IPack,
  load: AutoMovieArchetypePackLoad.ILoad,
): AutoMovieArchetypePackLoad.IPrepared {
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
      units: { length: "m", height: "m", thickness: "m", mass: "kg", padAcross: "m", padSide: "m" },
      fixed: { length, height, thickness, mass, padAcross: pad.across },
      laws: { padSide: { operator: "*", left: 0.5, right: { dimension: "padAcross" } } },
      limits: {
        length: {
          ...positive,
          maximum: pad.along,
          source: "Pad length along the back",
        },
        height: {
          ...positive,
          maximum: "padSide",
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
  const bound = dressModel(box, load.detail, TACK_DRESSES.load);
  return { models: { leftLoad: bound, rightLoad: bound } };
}
