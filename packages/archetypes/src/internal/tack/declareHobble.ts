import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHobble } from "../../models/animals/equid/AutoMovieArchetypeHobble";
import { dressModel } from "../detail-forms/dressModel";
import { HOBBLE_BUILD } from "./HOBBLE_BUILD";
import { HOBBLE_COLORS } from "./HOBBLE_COLORS";
import { TACK_DRESSES } from "./TACK_DRESSES";
import { shapeAnnularFitting } from "./shapeAnnularFitting";

/** Two cuffs a strap's length apart along X, the left at +X. */
export function declareHobble(
  cannon: number,
  params: AutoMovieArchetypeHobble.IParams,
): IAutoMovieModelDeclaration<never, AutoMovieArchetypeHobble.Dimension> {
  const { strap } = params;
  const { width, thickness, cord, mass } = {
    ...HOBBLE_BUILD,
    ...params.build,
  };
  const colors = { ...HOBBLE_COLORS, ...params.colors };
  const ring = cannon + thickness;
  const half = strap / 2;
  const cuffs = [
    { part: "leftCuff", x: half },
    { part: "rightCuff", x: -half },
  ] as const;
  return dressModel<never, AutoMovieArchetypeHobble.Dimension>({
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
          unit: "m",
          minimum: 0,
          maximum: null,
          required: true,
          open: "minimum",
          source: "Measure the cannon radius where the cuff rests.",
        },
        strap: {
          unit: "m",
          minimum: "cuffDiameter",
          maximum: null,
          required: true,
          open: "minimum",
          source: "A taut strap must span a positive gap between the leather faces.",
        },
      },
      laws: {
        cuffDiameter: {
          operator: "*",
          left: 2,
          right: {
            operator: "+",
            left: { dimension: "cannon" },
            right: thickness,
          },
        },
      },
    },
    parts: cuffs.map(
      ({ part }): IAutoMovieModelElement => ({
        id: part,
        color: colors.cuff,
        shape: shapeAnnularFitting(cannon, ring, width),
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
        color: colors.strap,
        radius: cord,
        from: { part: "leftCuff", offset: { x: -ring } },
        to: { part: "rightCuff", offset: { x: ring } },
      },
    ],
    physics: { mass, material: "leather" },
  }, params.detail, TACK_DRESSES.hobble);
}
