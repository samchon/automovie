import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBanknote } from "../../models/props/equipment/AutoMovieArchetypeBanknote";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { sheetOf } from "../yielding-parts/sheetOf";
import { BANKNOTE } from "./BANKNOTE";
import { BANKNOTE_COLORS } from "./BANKNOTE_COLORS";
import { declareTabletopSites } from "./declareTabletopSites";

/** One banknote lying flat on its underside, its long side along `X`. */
export function createBanknoteArchetype(
  params: AutoMovieArchetypeBanknote.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBanknote.Affordance, Dimension> {
  const colors = { ...BANKNOTE_COLORS, ...params.colors };
  const thickness = quantity<Dimension>("thickness");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "banknote",
    name: "banknote",
    draw: authoredDraw<Dimension>(
      "banknote",
      { length: "m", width: "m", thickness: "m", mass: "kg" },
      { ...BANKNOTE, ...params.fixed },
      undefined,
    ),
    parts: [
      {
        id: "note",
        shape: {
          type: "box",
          width: quantity("length"),
          height: thickness,
          depth: quantity("width"),
        },
        color: colors.note,
        // Printed cotton paper, sized but not coated. Estimated.
        roughness: 0.85,
        ...sheetOf(params.sheet, "x", ["grip"]),
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "note", align: { y: "min" } },
      },
    ],
    sites: touching(declareTabletopSites<Dimension>("note", thickness)),
    physics: { mass: quantity("mass"), material: "paper" },
  };
}

type Dimension = AutoMovieArchetypeBanknote.Dimension;
