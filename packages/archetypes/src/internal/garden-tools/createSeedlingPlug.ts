import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { GARDEN_TOOLS_BANDS } from "./GARDEN_TOOLS_BANDS";
import { GARDEN_TOOLS_COLORS } from "./GARDEN_TOOLS_COLORS";
import { GARDEN_TOOLS_FORMS } from "./GARDEN_TOOLS_FORMS";
import { GARDEN_TOOLS_OPTIONS } from "./GARDEN_TOOLS_OPTIONS";
import { GARDEN_TOOLS_UNITS } from "./GARDEN_TOOLS_UNITS";
import { declareRootedShoot } from "./declareRootedShoot";

/** A seedling lifted out of its pot, standing on its bare root ball. */
export function createSeedlingPlug(
  params: AutoMovieArchetypeGardenTool.ISeedlingPlugParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGardenTool.Affordance,
  AutoMovieArchetypeGardenTool.Dimension
> {
  const { kind: _kind, location, id, form: given, colors, ...fixed } = params;
  const rootTop = { dimension: "rootTopDiameter" } as const;
  const rootBottom = { dimension: "rootBottomDiameter" } as const;
  const rootHeight = { dimension: "rootHeight" } as const;
  const shoot = declareRootedShoot(
    {
      floor: 0,
      top: rootHeight,
      bottomRadius: scaled(0.5, rootBottom),
      topRadius: scaled(0.5, rootTop),
    },
    { ...GARDEN_TOOLS_FORMS.seedlingPlug, ...given },
    { ...GARDEN_TOOLS_COLORS.seedlingPlug, ...colors },
  );
  return {
    type: "model",
    location,
    id: id ?? "seedlingPlug",
    name: "seedling with its root ball",
    draw: {
      family: "gardenTool",
      units: GARDEN_TOOLS_UNITS,
      seed,
      fixed,
      bands: GARDEN_TOOLS_BANDS.seedlingPlug,
      choices: {
        kind: { value: "seedlingPlug", options: GARDEN_TOOLS_OPTIONS },
      },
      constraints: [
        {
          terms: { rootTopDiameter: 1, rootBottomDiameter: -1 },
          minimum: 0,
          reason: "The root ball keeps the shape of a pot that flares upward.",
        },
      ],
    },
    relations:
      shoot.leaves.length === 0
        ? []
        : [{ type: "apart", things: shoot.leaves, from: ["rootball"] }],
    parts: shoot.parts,
    repeats: shoot.repeats,
    connections: shoot.connections,
    sites: touching([
      shoot.stem,
      {
        id: "rootGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "rootball",
          align: { y: "center" },
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: scaled(0.5, sum(rootTop, rootBottom)),
        length: rootHeight,
      },
      {
        id: "rootball",
        kind: "surface",
        direction: "normal",
        symmetry: "round",
        at: { part: "rootball", align: { y: "max" } },
        width: rootTop,
        depth: rootTop,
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
