import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHobble } from "../../models/animals/equine/AutoMovieArchetypeHobble";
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
  const values = { cannon, strap };
  const ring: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { cannon: 1 } },
        { factor: EQUINE_HOBBLE_CUFF.thickness },
      ],
    },
    values,
  );
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { strap: 1 } }] },
    values,
  );
  const cuffs = [
    { part: "leftCuff", x: half },
    { part: "rightCuff", x: -half },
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
      },
    ],
    physics: { mass: EQUINE_HOBBLE_MASS, material: "leather" },
  };
}
