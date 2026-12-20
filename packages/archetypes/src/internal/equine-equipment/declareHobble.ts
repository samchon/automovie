import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHobble } from "../../models/animals/equine/AutoMovieArchetypeHobble";
import { EQUINE_HOBBLE_CUFF } from "./EQUINE_HOBBLE_CUFF";
import { EQUINE_HOBBLE_MASS } from "./EQUINE_HOBBLE_MASS";
import { EQUINE_HOBBLE_STRAP } from "./EQUINE_HOBBLE_STRAP";
import { shapeAnnularFitting } from "./shapeAnnularFitting";

/** Two cuffs a strap's length apart along X, the left at +X. */
export function declareHobble(
  cannon: number,
  params: AutoMovieArchetypeHobble.IParams,
): IAutoMovieModelDeclaration<never, AutoMovieArchetypeHobble.Dimension> {
  const { strap } = params;
  const ring = cannon + EQUINE_HOBBLE_CUFF.thickness;
  const half = strap / 2;
  const cuffs = [
    { part: "leftCuff", x: half },
    { part: "rightCuff", x: -half },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "hobble",
    name: "hobble",
    draw: {
      family: "hobble",
      units: { cannon: "m", strap: "m", cuffDiameter: "m" },
      fixed: { cannon, strap },
      limits: {
        cannon: {
          unit: "m", minimum: 0, maximum: null, required: true, open: "minimum",
          source: "Measure the cannon radius where the cuff rests.",
        },
        strap: {
          unit: "m", minimum: "cuffDiameter", maximum: null, required: true, open: "minimum",
          source: "A taut strap must span a positive gap between the leather faces.",
        },
      },
      laws: {
        cuffDiameter: {
          operator: "*", left: 2,
          right: { operator: "+", left: { dimension: "cannon" }, right: EQUINE_HOBBLE_CUFF.thickness },
        },
      },
    },
    parts: cuffs.map(
      ({ part }): IAutoMovieModelElement => ({
        id: part,
        color: "#4a2f1b",
        shape: shapeAnnularFitting(cannon, ring, EQUINE_HOBBLE_CUFF.width),
      }),
    ),
    connections: cuffs.map(
      ({ part, x }): IAutoMovieModelConnection => ({
        parent: { part: null, offset: { x } },
        child: { part },
      }),
    ),
    lines: [
      {
        id: "strap",
        color: "#4a2f1b",
        radius: EQUINE_HOBBLE_STRAP,
        from: { part: "leftCuff", offset: { x: -ring } },
        to: { part: "rightCuff", offset: { x: ring } },
      },
    ],
    physics: { mass: EQUINE_HOBBLE_MASS, material: "leather" },
  };
}
