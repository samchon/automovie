import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_COLORS } from "./GARDEN_TOOLS_COLORS";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";
import { declareNurseryPot } from "./declareNurseryPot";

/** An empty nursery pot, open at the top. */
export function createNurseryPot(
  params: AutoMovieArchetypeGardenTool.INurseryPotParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGardenTool.Affordance,
  AutoMovieArchetypeGardenTool.Dimension
> {
  const { kind: _kind, location, id, form: given, colors, ...fixed } = params;
  const form = { ...GARDEN_TOOLS_FORMS.nurseryPot, ...given };
  const color = { ...GARDEN_TOOLS_COLORS.nurseryPot, ...colors };
  const pot = declareNurseryPot(form.rim, color.pot);
  const clear = { dimension: "potClear" } as const;
  return {
    type: "model",
    location,
    id: id ?? "nurseryPot",
    name: "nursery pot",
    draw: {
      family: "gardenTool",
      units: GARDEN_TOOLS_UNITS,
      seed,
      fixed,
      bands: GARDEN_TOOLS_BANDS.nurseryPot,
      laws: {
        potFloor: scaled(2, pot.inside.bottomRadius),
        potClear: { type: "inscribed-side", diameter: "potFloor", ratio: 1 },
      },
      choices: {
        kind: { value: "nurseryPot", options: GARDEN_TOOLS_OPTIONS },
      },
      constraints: pot.constraints,
    },
    parts: pot.parts,
    sites: touching([
      pot.grip,
      {
        id: "potInside",
        kind: "cavity",
        at: { part: "floor", align: { y: "max" } },
        width: clear,
        depth: clear,
        height: difference({ dimension: "potHeight" }, pot.inside.floor),
        retention: "open",
      },
    ]),
    stands: true,
    physics: { mass: { dimension: "mass" }, material: "plastic" },
  };
}
