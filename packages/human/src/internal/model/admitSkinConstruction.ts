import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Validate the declared accuracy before hashing or dispatching a child. */
export function admitSkinConstruction(
  construction: IAutoMovieModelProducts.ISkinPreparation["construction"],
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  if (Number.isFinite(construction.accuracy) && construction.accuracy > 0) return [];
  return [
    humanFinding(
      "human.skinPreparation",
      "range",
      ["accuracy"],
      "a positive finite value",
      "Invalid construction tolerance.",
    ),
  ];
}
