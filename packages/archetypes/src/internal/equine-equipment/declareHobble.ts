import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHobble } from "../../animals/equine/AutoMovieArchetypeHobble";
import { EQUINE_HOBBLE_CUFF } from "./EQUINE_HOBBLE_CUFF";
import { EQUINE_HOBBLE_MASS } from "./EQUINE_HOBBLE_MASS";
import { EQUINE_HOBBLE_STRAP } from "./EQUINE_HOBBLE_STRAP";
import { shapeAnnularFitting } from "./shapeAnnularFitting";

/** Two cuffs a strap's length apart along X, the left at +X. */
export function declareHobble(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeHobble.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<never, AutoMovieArchetypeHobble.Dimension> {
  const { cannon, strap } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeHobble.Dimension, number>
  >;
  const ring: number = cannon + EQUINE_HOBBLE_CUFF.thickness;
  const cuffs = [
    { part: "leftCuff", x: strap / 2 },
    { part: "rightCuff", x: -strap / 2 },
  ] as const;
  return {
    id,
    name: "hobble",
    dimensions,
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
        length: strap - 2 * ring,
      },
    ],
    physics: { mass: EQUINE_HOBBLE_MASS, material: "leather" },
  };
}
