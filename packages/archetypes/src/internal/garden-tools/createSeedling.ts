import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_COLORS } from "./GARDEN_TOOLS_COLORS";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";
import { declareNurseryPot } from "./declareNurseryPot";
import { declareRootedShoot } from "./declareRootedShoot";

/** A seedling in its nursery pot, the soil up to the foot of the rim band. */
export function createSeedling(
  params: AutoMovieArchetypeGardenTool.ISeedlingParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGardenTool.Affordance,
  AutoMovieArchetypeGardenTool.Dimension
> {
  const { kind: _kind, location, id, form: given, colors, ...fixed } = params;
  const form = { ...GARDEN_TOOLS_FORMS.seedling, ...given };
  const color = { ...GARDEN_TOOLS_COLORS.seedling, ...colors };
  const pot = declareNurseryPot(form.rim, color.pot);
  const shoot = declareRootedShoot(pot.inside, form, color);
  return {
    type: "model",
    location,
    id: id ?? "seedling",
    name: "potted seedling",
    draw: {
      family: "gardenTool",
      units: GARDEN_TOOLS_UNITS,
      seed,
      fixed,
      bands: GARDEN_TOOLS_BANDS.seedling,
      choices: {
        kind: { value: "seedling", options: GARDEN_TOOLS_OPTIONS },
      },
      constraints: pot.constraints,
    },
    relations:
      shoot.leaves.length === 0
        ? []
        : [{ type: "apart", things: shoot.leaves, from: ["rim", "rootball"] }],
    parts: [
      ...pot.parts.map((part) => ({ ...part, density: form.potDensity })),
      ...shoot.parts,
    ],
    repeats: shoot.repeats,
    connections: shoot.connections,
    sites: touching([
      pot.grip,
      shoot.stem,
      {
        id: "rootball",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: { part: "rootball", align: { y: "max" } },
        width: scaled(2, pot.inside.topRadius),
        depth: scaled(2, pot.inside.topRadius),
      },
    ]),
    stands: true,
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
