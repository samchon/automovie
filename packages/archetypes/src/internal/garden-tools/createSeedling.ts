import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { scaled } from "../authored-measures/scaled";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";
import { declareNurseryPot } from "./declareNurseryPot";
import { declareRootedShoot } from "./declareRootedShoot";

/** The authored relative density of the thin pot to the moist soil and the plant. */
const POT_DENSITY: number = 0.8;

/** A seedling in its nursery pot, the soil up to the foot of the rim band. */
export function createSeedling(
  params: AutoMovieArchetypeGardenTool.ISeedlingParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGardenTool.Affordance,
  AutoMovieArchetypeGardenTool.Dimension
> {
  const { kind: _kind, location, id, ...fixed } = params;
  const pot = declareNurseryPot();
  const shoot = declareRootedShoot(pot.inside);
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
    parts: [
      ...pot.parts.map((part) => ({ ...part, density: POT_DENSITY })),
      ...shoot.parts,
    ],
    connections: shoot.connections,
    sites: [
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
    ],
    stands: true,
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
