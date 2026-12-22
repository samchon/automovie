import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";
import { TREE_BANDS } from "./TREE_BANDS";
import { TREE_COUNT_BANDS } from "./TREE_COUNT_BANDS";
import { TREE_UNITS } from "./TREE_UNITS";
import { declareTree } from "./declareTree";

/** Declare dry biomass by species and bind each limb measurement to its authored value. */
export function createTreeArchetype(
  params: AutoMovieArchetypeTree.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTree.Affordance, AutoMovieArchetypeTree.Dimension> {
  const { kind, height, dbh, moisture, crownBase, branches } = params;
  const inputs = [{ variable: "dbh", dimension: "dbh" }] as const;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeTree.Dimension> = {
    family: "tree",
    units: TREE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { height, dbh, moisture, crownBase, branches },
    // A tree without lower branches has no count to draw.
    ...(branches === undefined ? {} : { bands: TREE_COUNT_BANDS }),
    choices: {
      kind: {
        value: kind,
        options: {
          whiteOak: { bands: TREE_BANDS.whiteOak },
          douglasFir: { bands: TREE_BANDS.douglasFir },
        },
      },
      limbs: {
        value: "branchHeight" in params ? "branched" : "bare",
        options: {
          bare: {},
          branched: "branchHeight" in params ? {
            figures: {
              branchHeight: params.branchHeight,
              branchGap: params.branchGap,
              branchDiameter: params.branchDiameter,
              branchLength: params.branchLength,
            },
          } : {},
        },
      },
    },
    laws: {
      dryMass: { source: `Jenkins2003.${kind}.aboveground`, inputs },
      dryStem: { source: `Jenkins2003.${kind}.stem`, inputs },
    },
  };
  return declareTree(params, draw);
}
