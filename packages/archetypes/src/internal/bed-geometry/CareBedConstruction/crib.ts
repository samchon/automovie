import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";
import { FRAME } from "./FRAME";
import { LINEN } from "./LINEN";
import { SLAT_GAP } from "./SLAT_GAP";

/**
 * A full-size crib: its mattress on a support panel, four corner posts, a top
 * rail along each long side at the drawn height, and slats under each rail
 * and across each end no further apart than the regulation allows.
 *
 * The support lies the regulation's rail height below the rails' tops, at its
 * lowest setting. `leftRail` and `rightRail` are the long sides' top rails,
 * round bars a hand lifts a child over; `surface` is the mattress's top.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function crib(builder: Builder, d: Drawn): void {
  const width: number = d.width!;
  const length: number = d.length!;
  const thick: number = d.thickness!;
  const rail: number = d.height!;
  const support: number = rail - d.rail!;
  const r: number = ESTIMATES.bar / 2;
  const x: number = width / 2 + r;
  const z: number = length / 2 + r;
  builder.box(
    "support",
    AutoMovieEngineVector3.create(width, 0.02, length),
    AutoMovieEngineVector3.create(0, support - 0.01, 0),
    {
      color: FRAME,
    },
  );
  builder.box(
    "mattress",
    AutoMovieEngineVector3.create(width, thick, length),
    AutoMovieEngineVector3.create(0, support + thick / 2, 0),
    { color: LINEN, density: 0.3 },
  );
  for (const [id, sx, sz] of [
    ["post-1", 1, 1],
    ["post-2", -1, 1],
    ["post-3", 1, -1],
    ["post-4", -1, -1],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(ESTIMATES.post, rail, ESTIMATES.post),
      AutoMovieEngineVector3.create(sx * x, rail / 2, sz * z),
      {
        color: FRAME,
      },
    );
  for (const [id, part, sign] of [
    ["leftRail", "rail-left", 1],
    ["rightRail", "rail-right", -1],
  ] as const) {
    builder.rod(
      part,
      r,
      AutoMovieEngineVector3.create(sign * x, rail - r, -z),
      AutoMovieEngineVector3.create(sign * x, rail - r, z),
      { color: FRAME },
    );
    builder.affordance({
      id,
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(sign * x, rail - r, 0),
        AutoMovieEngineVector3.create(sign, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      length: 2 * z,
    });
  }

  // Slats: the centre spacing never exceeds a slat plus the regulation's clear gap, so no gap between neighbours does.
  const pitch: number = SLAT_GAP + ESTIMATES.slat;
  const alongSide: number = Math.ceil(length / pitch);
  const acrossEnd: number = Math.ceil(width / pitch);
  for (const sign of [1, -1] as const) {
    const tag: string = sign > 0 ? "a" : "b";
    for (let k: number = 0; k < alongSide; k++) {
      const at: number = -length / 2 + (length * (k + 0.5)) / alongSide;
      builder.rod(
        `slat-side-${tag}-${k + 1}`,
        ESTIMATES.slat / 2,
        AutoMovieEngineVector3.create(sign * x, support, at),
        AutoMovieEngineVector3.create(sign * x, rail - ESTIMATES.bar, at),
        { color: FRAME },
      );
    }
    for (let k: number = 0; k < acrossEnd; k++) {
      const at: number = -width / 2 + (width * (k + 0.5)) / acrossEnd;
      builder.rod(
        `slat-end-${tag}-${k + 1}`,
        ESTIMATES.slat / 2,
        AutoMovieEngineVector3.create(at, support, sign * z),
        AutoMovieEngineVector3.create(at, rail - ESTIMATES.bar, sign * z),
        { color: FRAME },
      );
    }
  }
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, support + thick, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
}
