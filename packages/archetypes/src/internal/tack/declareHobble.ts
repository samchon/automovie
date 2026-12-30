import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHobble } from "../../models/animals/equid/AutoMovieArchetypeHobble";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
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
  const ring = sum<AutoMovieArchetypeHobble.Dimension>({ dimension: "cannon" }, thickness);
  const half = scaled<AutoMovieArchetypeHobble.Dimension>(0.5, { dimension: "strap" });
  const cuffs = [
    { part: "leftCuff", x: half },
    { part: "rightCuff", x: scaled(-1, half) },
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
          right: ring,
        },
      },
    },
    parts: cuffs.map(
      ({ part }): IAutoMovieModelDeclaration.IBind<IAutoMovieModelElement, AutoMovieArchetypeHobble.Dimension> => ({
        id: part,
        color: colors.cuff,
        shape: shapeAnnularFitting({ dimension: "cannon" }, ring, width),
      }),
    ),
    connections: cuffs.map(
      ({ part, x }): IAutoMovieModelDeclaration.IBind<IAutoMovieModelConnection, AutoMovieArchetypeHobble.Dimension> => ({
        parent: { part: null, offset: { x } },
        child: { part },
      }),
    ),
    lines: [
      {
        id: "strap",
        color: colors.strap,
        radius: cord,
        from: { part: "leftCuff", offset: { x: scaled(-1, ring) } },
        to: { part: "rightCuff", offset: { x: ring } },
      },
    ],
    physics: { mass, material: "leather" },
  }, params.detail, TACK_DRESSES.hobble);
}
