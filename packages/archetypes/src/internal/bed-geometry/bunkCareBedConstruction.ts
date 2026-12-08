import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { BED_BANDS } from "./BED_BANDS";
import { CARE_BED_CONSTRUCTION_ESTIMATES } from "./CARE_BED_CONSTRUCTION_ESTIMATES";
import { CARE_BED_CONSTRUCTION_GUARD } from "./CARE_BED_CONSTRUCTION_GUARD";
import { CARE_BED_CONSTRUCTION_GUARD_GAP } from "./CARE_BED_CONSTRUCTION_GUARD_GAP";
import { CARE_BED_CONSTRUCTION_LINEN } from "./CARE_BED_CONSTRUCTION_LINEN";
import { CARE_BED_CONSTRUCTION_PINE as PINE } from "./CARE_BED_CONSTRUCTION_PINE";
import type { CareBedConstructionBuilder } from "./CareBedConstructionBuilder";
import type { CareBedConstructionDrawn } from "./CareBedConstructionDrawn";
import { sidesCareBedConstruction } from "./sidesCareBedConstruction";

/**
 * A bunk bed: four corner posts to its height, the lower mattress resting at
 * the maker's clearance above the floor, the upper the maker's gap above it,
 * and a guardrail along each long side of the upper bed at least 5 in over
 * its thickest mattress, the `+X` one stopping the regulation's opening short
 * of the foot end, where the bed is climbed.
 *
 * `surface` and the side seats are the lower bed's; `upper` is the upper
 * mattress's top; `guard` the continuous `-X` guardrail's top, a bar.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function bunkCareBedConstruction(builder: CareBedConstructionBuilder, d: CareBedConstructionDrawn): void {
  const width: number = d.width!;
  const length: number = d.length!;
  const thick: number = d.thickness!;
  const x: number = d.overallWidth! / 2 - CARE_BED_CONSTRUCTION_ESTIMATES.post / 2;
  const z: number = d.overallLength! / 2 - CARE_BED_CONSTRUCTION_ESTIMATES.post / 2;
  const lower: number = d.clearance!;
  const upper: number = lower + d.gap!;
  const guard: number = upper + BED_BANDS.bunk.thickness!.maximum + CARE_BED_CONSTRUCTION_GUARD;
  for (const [id, sx, sz] of [
    ["post-1", 1, 1],
    ["post-2", -1, 1],
    ["post-3", 1, -1],
    ["post-4", -1, -1],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(
        CARE_BED_CONSTRUCTION_ESTIMATES.post,
        d.height!,
        CARE_BED_CONSTRUCTION_ESTIMATES.post,
      ),
      AutoMovieEngineVector3.create(sx * x, d.height! / 2, sz * z),
      { color: PINE, surface: "wood" },
    );
  for (const [level, y] of [
    ["lower", lower],
    ["upper", upper],
  ] as const) {
    builder.box(
      `base-${level}`,
      AutoMovieEngineVector3.create(
        width,
        CARE_BED_CONSTRUCTION_ESTIMATES.base,
        length,
      ),
      AutoMovieEngineVector3.create(
        0,
        y - CARE_BED_CONSTRUCTION_ESTIMATES.base / 2,
        0,
      ),
      { color: PINE, surface: "wood" },
    );
    builder.box(
      `mattress-${level}`,
      AutoMovieEngineVector3.create(width, thick, length),
      AutoMovieEngineVector3.create(0, y + thick / 2, 0),
      { color: CARE_BED_CONSTRUCTION_LINEN, density: 0.3 },
    );
  }
  const r: number = CARE_BED_CONSTRUCTION_ESTIMATES.bar / 2;
  builder.rod(
    "guard-left",
    r,
    AutoMovieEngineVector3.create(-x, guard - r, -z),
    AutoMovieEngineVector3.create(-x, guard - r, z),
    {
      color: PINE,
      surface: "wood",
    },
  );
  builder.rod(
    "guard-right",
    r,
    AutoMovieEngineVector3.create(x, guard - r, -z),
    AutoMovieEngineVector3.create(
      x,
      guard - r,
      z - CARE_BED_CONSTRUCTION_GUARD_GAP,
    ),
    { color: PINE, surface: "wood" },
  );
  builder.affordance({
    id: "guard",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(-x, guard - r, 0),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    length: 2 * z,
  });
  builder.affordance({
    id: "upper",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, upper + thick, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, lower + thick, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  sidesCareBedConstruction(builder, width, length, lower + thick);
}
