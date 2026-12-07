import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { CARE_BED_CONSTRUCTION_CASTER } from "./CARE_BED_CONSTRUCTION_CASTER";
import { CARE_BED_CONSTRUCTION_CASTER_SPREAD } from "./CARE_BED_CONSTRUCTION_CASTER_SPREAD";
import { CARE_BED_CONSTRUCTION_FRAME } from "./CARE_BED_CONSTRUCTION_FRAME";
import { CARE_BED_CONSTRUCTION_LINEN } from "./CARE_BED_CONSTRUCTION_LINEN";
import type { CareBedConstructionBuilder } from "./CareBedConstructionBuilder";
import type { CareBedConstructionDrawn } from "./CareBedConstructionDrawn";
import { sidesCareBedConstruction } from "./sidesCareBedConstruction";

/**
 * A hospital bed: a base on four casters under the litter, the mattress on
 * it, and a siderail panel along each side whose top is a bar.
 *
 * `leftRail` and `rightRail` are the siderails' tops, bars whose `+Y` points
 * out from the bed; `surface` and the side seats are the plain bed's.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function hospitalCareBedConstruction(builder: CareBedConstructionBuilder, d: CareBedConstructionDrawn): void {
  const width: number = d.width!;
  const length: number = d.length!;
  const litter: number = d.litter!;
  const top: number = litter + d.thickness!;
  const outer: number = d.overallWidth!;
  const long: number = d.overallLength!;
  for (const [id, sx, sz] of [
    ["caster-1", 1, 1],
    ["caster-2", -1, 1],
    ["caster-3", 1, -1],
    ["caster-4", -1, -1],
  ] as const)
    builder.ball(
      id,
      CARE_BED_CONSTRUCTION_CASTER,
      AutoMovieEngineVector3.create(
        sx * width * CARE_BED_CONSTRUCTION_CASTER_SPREAD,
        CARE_BED_CONSTRUCTION_CASTER,
        sz * (long / 2 - CARE_BED_CONSTRUCTION_CASTER),
      ),
      { color: "#3a3d42" },
    );
  builder.box(
    "base",
    AutoMovieEngineVector3.create(
      width,
      litter - 2 * CARE_BED_CONSTRUCTION_CASTER,
      long,
    ),
    AutoMovieEngineVector3.create(
      0,
      (litter + 2 * CARE_BED_CONSTRUCTION_CASTER) / 2,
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
  const railTop: number = top + d.rail!;
  const panel: number = (outer - width) / 2;
  for (const [id, part, sign] of [
    ["leftRail", "rail-left", 1],
    ["rightRail", "rail-right", -1],
  ] as const) {
    const x: number = (sign * (outer + width)) / 4;
    builder.box(
      part,
      AutoMovieEngineVector3.create(panel, railTop - litter, length),
      AutoMovieEngineVector3.create(x, (railTop + litter) / 2, 0),
      { color: CARE_BED_CONSTRUCTION_FRAME },
    );
    builder.affordance({
      id,
      kind: "bar",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(x, railTop, 0),
        AutoMovieEngineVector3.create(sign, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      length,
    });
  }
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
