import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Validate the declared tessellation budget before hashing or dispatching a child. */
export function admitSkinConstruction(
  construction: IAutoMovieModelProducts.ISkinPreparation["construction"],
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  if (construction.piecesChord > 0 && Number.isFinite(construction.piecesChord))
    return [];
  return [
    humanFinding(
      "human.skinPreparation",
      "range",
      ["piecesChord"],
      "a positive finite value",
      "Invalid construction tolerance.",
    ),
  ];
}
