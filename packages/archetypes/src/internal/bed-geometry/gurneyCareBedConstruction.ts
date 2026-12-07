import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { CARE_BED_CONSTRUCTION_FRAME } from "./CARE_BED_CONSTRUCTION_FRAME";
import { CARE_BED_CONSTRUCTION_LINEN } from "./CARE_BED_CONSTRUCTION_LINEN";
import { CARE_BED_CONSTRUCTION_PRIME_CASTER } from "./CARE_BED_CONSTRUCTION_PRIME_CASTER";
import type { CareBedConstructionBuilder } from "./CareBedConstructionBuilder";
import type { CareBedConstructionDrawn } from "./CareBedConstructionDrawn";
import { sidesCareBedConstruction } from "./sidesCareBedConstruction";

/**
 * A hospital stretcher: a base on four casters under the litter and the
 * mattress on it, its siderails not built since no source read gives their
 * height.
 *
 * `surface` and the side seats are the plain bed's.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function gurneyCareBedConstruction(builder: CareBedConstructionBuilder, d: CareBedConstructionDrawn): void {
  const width: number = d.width!;
  const length: number = d.length!;
  const litter: number = d.litter!;
  const top: number = litter + d.thickness!;
  const long: number = d.overallLength!;
  for (const [id, sx, sz] of [
    ["caster-1", 1, 1],
    ["caster-2", -1, 1],
    ["caster-3", 1, -1],
    ["caster-4", -1, -1],
  ] as const)
    builder.ball(
      id,
      CARE_BED_CONSTRUCTION_PRIME_CASTER,
      AutoMovieEngineVector3.create(
        sx * (d.overallWidth! / 2 - CARE_BED_CONSTRUCTION_PRIME_CASTER),
        CARE_BED_CONSTRUCTION_PRIME_CASTER,
        sz * (long / 2 - CARE_BED_CONSTRUCTION_PRIME_CASTER),
      ),
      { color: "#3a3d42" },
    );
  builder.box(
    "base",
    AutoMovieEngineVector3.create(
      width,
      litter - 2 * CARE_BED_CONSTRUCTION_PRIME_CASTER,
      long,
    ),
    AutoMovieEngineVector3.create(
      0,
      (litter + 2 * CARE_BED_CONSTRUCTION_PRIME_CASTER) / 2,
      0,
    ),
    { color: CARE_BED_CONSTRUCTION_FRAME },
  );
  builder.box(
    "mattress",
    AutoMovieEngineVector3.create(width, d.thickness!, length),
    AutoMovieEngineVector3.create(0, (litter + top) / 2, 0),
    { color: CARE_BED_CONSTRUCTION_LINEN, density: 0.3 },
  );
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  sidesCareBedConstruction(builder, width, length, top);
}
