import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { CARE_BED_CONSTRUCTION_ESTIMATES } from "./CARE_BED_CONSTRUCTION_ESTIMATES";
import { CARE_BED_CONSTRUCTION_FRAME } from "./CARE_BED_CONSTRUCTION_FRAME";
import { CARE_BED_CONSTRUCTION_LINEN } from "./CARE_BED_CONSTRUCTION_LINEN";
import { CARE_BED_CONSTRUCTION_SLAT_GAP } from "./CARE_BED_CONSTRUCTION_SLAT_GAP";
import type { CareBedConstructionBuilder } from "./CareBedConstructionBuilder";
import type { CareBedConstructionDrawn } from "./CareBedConstructionDrawn";

/**
 * A full-size crib with a mattress on a support panel and four slatted
 * frames spanning the clear distances between the corner posts.
 *
 * The support lies the regulation's rail height below the rails' tops, at its
 * lowest setting. `leftRail` and `rightRail` are the long sides' top rails,
 * round bars a hand lifts a child over; `surface` is the mattress's top.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function cribCareBedConstruction(
  builder: CareBedConstructionBuilder,
  d: CareBedConstructionDrawn,
): void {
  const width: number = d.width!;
  const length: number = d.length!;
  const thick: number = d.thickness!;
  const rail: number = d.height!;
  const support: number = rail - d.rail!;
  const r: number = CARE_BED_CONSTRUCTION_ESTIMATES.bar / 2;
  const post: number = CARE_BED_CONSTRUCTION_ESTIMATES.post;
  const deck: number = 0.02;
  const x: number = width / 2 + r;
  const z: number = length / 2 + r;
  builder.box(
    "support",
    AutoMovieCoreVector3.create(width, deck, length),
    AutoMovieCoreVector3.create(0, support - deck / 2, 0),
    {
      color: CARE_BED_CONSTRUCTION_FRAME,
    },
  );
  builder.box(
    "mattress",
    AutoMovieCoreVector3.create(width, thick, length),
    AutoMovieCoreVector3.create(0, support + thick / 2, 0),
    { color: CARE_BED_CONSTRUCTION_LINEN, density: 0.3 },
  );
  for (const [id, sx, sz] of [
    ["post-1", 1, 1],
    ["post-2", -1, 1],
    ["post-3", 1, -1],
    ["post-4", -1, -1],
  ] as const)
    builder.box(
      id,
      AutoMovieCoreVector3.create(post, rail, post),
      AutoMovieCoreVector3.create(sx * (width + post) / 2, rail / 2, sz * (length + post) / 2),
      {
        color: CARE_BED_CONSTRUCTION_FRAME,
      },
    );
  for (const [id, part, sign] of [
    ["leftRail", "rail-left", 1],
    ["rightRail", "rail-right", -1],
  ] as const) {
    builder.rod(
      part,
      r,
      AutoMovieCoreVector3.create(sign * x, rail - r, -length / 2),
      AutoMovieCoreVector3.create(sign * x, rail - r, length / 2),
      { color: CARE_BED_CONSTRUCTION_FRAME },
    );
    builder.affordance({
      id,
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create(sign * x, rail - r, 0),
        AutoMovieCoreVector3.create(sign, 0, 0),
        AutoMovieCoreVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      length,
    });
  }

  // Slats: the centre spacing never exceeds a slat plus the regulation's clear gap, so no gap between neighbours does.
  const pitch: number = CARE_BED_CONSTRUCTION_SLAT_GAP +
    CARE_BED_CONSTRUCTION_ESTIMATES.slat;
  const alongSide: number = Math.ceil(length / pitch);
  const acrossEnd: number = Math.ceil(width / pitch);
  for (const sign of [1, -1] as const) {
    const tag: string = sign > 0 ? "a" : "b";
    // Flat lower rails share the deck's top plane and meet its four edges.
    builder.box(
      `base-side-${tag}`,
      AutoMovieCoreVector3.create(2 * r, deck, length),
      AutoMovieCoreVector3.create(sign * x, support - deck / 2, 0),
      { color: CARE_BED_CONSTRUCTION_FRAME },
    );
    builder.box(
      `base-end-${tag}`,
      AutoMovieCoreVector3.create(width, deck, 2 * r),
      AutoMovieCoreVector3.create(0, support - deck / 2, sign * z),
      { color: CARE_BED_CONSTRUCTION_FRAME },
    );
    builder.rod(
      `rail-end-${tag}`,
      r,
      AutoMovieCoreVector3.create(-width / 2, rail - r, sign * z),
      AutoMovieCoreVector3.create(width / 2, rail - r, sign * z),
      { color: CARE_BED_CONSTRUCTION_FRAME },
    );
    for (let k: number = 0; k < alongSide; k++) {
      const at: number = -length / 2 + (length * (k + 0.5)) / alongSide;
      builder.rod(
        `slat-side-${tag}-${k + 1}`,
        CARE_BED_CONSTRUCTION_ESTIMATES.slat / 2,
        AutoMovieCoreVector3.create(sign * x, support, at),
        AutoMovieCoreVector3.create(
          sign * x,
          rail - CARE_BED_CONSTRUCTION_ESTIMATES.bar,
          at,
        ),
        { color: CARE_BED_CONSTRUCTION_FRAME },
      );
    }
    for (let k: number = 0; k < acrossEnd; k++) {
      const at: number = -width / 2 + (width * (k + 0.5)) / acrossEnd;
      builder.rod(
        `slat-end-${tag}-${k + 1}`,
        CARE_BED_CONSTRUCTION_ESTIMATES.slat / 2,
        AutoMovieCoreVector3.create(at, support, sign * z),
        AutoMovieCoreVector3.create(
          at,
          rail - CARE_BED_CONSTRUCTION_ESTIMATES.bar,
          sign * z,
        ),
        { color: CARE_BED_CONSTRUCTION_FRAME },
      );
    }
  }
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, support + thick, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
}
