import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeKayak } from "../../vehicles/water/AutoMovieArchetypeKayak";
import type { IKayakHullStation } from "./IKayakHullStation";
import { KAYAK_FLOOR } from "./KAYAK_FLOOR";
import { KAYAK_PAINT } from "./KAYAK_PAINT";
import { KAYAK_POLYMER } from "./KAYAK_POLYMER";
import { KAYAK_WALL } from "./KAYAK_WALL";
import type { KayakBuilder } from "./KayakBuilder";

/**
 * Build a kayak's hull as one longitudinal family of wall cells, its deck
 * strips around an unobstructed cockpit, and the coaming along the opening.
 */
export function hullKayak(
  builder: KayakBuilder,
  d: Readonly<Record<AutoMovieArchetypeKayak.Dimension, number>>,
): void {
  const half: number = d.length / 2;
  const middle: number = d.cockpitLength / 2;
  const rim: number = KAYAK_FLOOR + d.depth;
  const aperture: number = d.cockpitWidth / 2;
  const stations: readonly IKayakHullStation[] = [
    { z: -half, halfWidth: 0.008, bottom: rim - 0.06, opening: 0 },
    {
      z: -half * 0.7,
      halfWidth: d.beam * 0.31,
      bottom: KAYAK_FLOOR * 0.68,
      opening: 0,
    },
    { z: -middle, halfWidth: d.beam * 0.46, bottom: KAYAK_FLOOR, opening: 0 },
    {
      z: -middle * 0.78,
      halfWidth: d.beam / 2,
      bottom: KAYAK_FLOOR,
      opening: aperture,
    },
    {
      z: middle * 0.78,
      halfWidth: d.beam / 2,
      bottom: KAYAK_FLOOR,
      opening: aperture,
    },
    { z: middle, halfWidth: d.beam * 0.44, bottom: KAYAK_FLOOR, opening: 0 },
    {
      z: half * 0.7,
      halfWidth: d.beam * 0.26,
      bottom: KAYAK_FLOOR * 0.59,
      opening: 0,
    },
    { z: half, halfWidth: 0.008, bottom: rim - 0.05, opening: 0 },
  ];
  // Each section's six corners from the left rim round the keel to the right rim, outside and inside the wall.
  function ring(s: IKayakHullStation, inner: boolean): IAutoMovieVector3[] {
    const w: number = s.halfWidth * (inner ? 0.93 : 1);
    const bottom: number = s.bottom + (inner ? KAYAK_WALL : 0);
    const chine: number = (s.bottom + rim) * 0.46 + (inner ? KAYAK_WALL : 0);
    return [
      AutoMovieCoreVector3.create(-w * 0.94, rim, s.z),
      AutoMovieCoreVector3.create(-w, chine, s.z),
      AutoMovieCoreVector3.create(-w * 0.56, bottom, s.z),
      AutoMovieCoreVector3.create(w * 0.56, bottom, s.z),
      AutoMovieCoreVector3.create(w, chine, s.z),
      AutoMovieCoreVector3.create(w * 0.94, rim, s.z),
    ];
  }
  const sections = stations.map((s: IKayakHullStation) => ({
    ...s,
    outer: ring(s, false),
    inner: ring(s, true),
  }));
  sections.reduce((first, next, k: number) => {
    const i: number = k - 1;
    for (let j: number = 0; j < 5; ++j)
      builder.convex(
        `side-${i}-${j}`,
        [first, next].flatMap((s): IAutoMovieVector3[] => [
          ...s.outer.slice(j, j + 2),
          ...s.inner.slice(j, j + 2),
        ]),
        undefined,
        { color: KAYAK_PAINT },
      );
    for (const [index, sign] of [
      [0, -1],
      [5, 1],
    ] as const) {
      const corners: IAutoMovieVector3[] = [first, next].flatMap((
        s,
      ): IAutoMovieVector3[] => [
        ...s.outer.slice(index, index + 1),
        AutoMovieCoreVector3.create(sign * s.opening, rim, s.z),
      ]);
      builder.convex(
        `deck-${i}-${index}`,
        corners.flatMap((point: IAutoMovieVector3): IAutoMovieVector3[] => [
          point,
          { ...point, y: point.y - KAYAK_WALL },
        ]),
        undefined,
        { color: KAYAK_PAINT },
      );
      if (first.opening !== 0 || next.opening !== 0)
        builder.rod(
          `coaming-${i}-${index}`,
          0.012,
          AutoMovieCoreVector3.create(sign * first.opening, rim, first.z),
          AutoMovieCoreVector3.create(sign * next.opening, rim, next.z),
          { color: KAYAK_POLYMER },
        );
    }
    return next;
  });
}
