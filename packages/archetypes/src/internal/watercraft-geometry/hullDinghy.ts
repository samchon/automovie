import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { DINGHY_DECK } from "./DINGHY_DECK";
import { DINGHY_FLOOR } from "./DINGHY_FLOOR";
import { DINGHY_PAINT } from "./DINGHY_PAINT";
import { DINGHY_SPARS } from "./DINGHY_SPARS";
import type { DinghyBuilder } from "./DinghyBuilder";
import type { IDinghyRing } from "./IDinghyRing";
import type { IDinghySection } from "./IDinghySection";

/**
 * Thin hull cells on one longitudinal section family beneath the common cockpit
 * floor.
 */
export function hullDinghy(
  builder: DinghyBuilder,
  length: number,
  beam: number,
): void {
  const rim: number = 0.31;
  const panels: readonly IDinghySection[] = [
    { z: -length / 2, half: beam * 0.39, keel: -0.1 },
    { z: -length * 0.3, half: beam / 2, keel: -0.2 },
    { z: length * 0.17, half: beam / 2, keel: -0.2 },
    { z: length * 0.38, half: beam * 0.32, keel: -0.125 },
    { z: length / 2, half: 0.02, keel: 0.12 },
  ];
  function ring(s: IDinghySection, inner: boolean): IAutoMovieVector3[] {
    const width: number = s.half * (inner ? 0.94 : 1);
    const keel: number = s.keel + (inner ? 0.017 : 0);
    return [
      AutoMovieCoreVector3.create(-width, rim, s.z),
      AutoMovieCoreVector3.create(-width * 0.76, keel + 0.06, s.z),
      AutoMovieCoreVector3.create(-width * 0.44, keel, s.z),
      AutoMovieCoreVector3.create(width * 0.44, keel, s.z),
      AutoMovieCoreVector3.create(width * 0.76, keel + 0.06, s.z),
      AutoMovieCoreVector3.create(width, rim, s.z),
    ];
  }
  const frames: readonly IDinghyRing[] = panels.map(
    (p: IDinghySection): IDinghyRing => ({
      inner: ring(p, true),
      outer: ring(p, false),
    }),
  );
  frames.reduce((
    from: IDinghyRing,
    to: IDinghyRing,
    k: number,
  ): IDinghyRing => {
    for (let j: number = 0; j < 5; ++j)
      builder.convex(
        `shell-${k - 1}-${j}`,
        [from, to].flatMap((
          { inner, outer }: IDinghyRing,
        ): IAutoMovieVector3[] => [
          ...inner.slice(j, j + 2),
          ...outer.slice(j, j + 2),
        ]),
        undefined,
        { color: DINGHY_PAINT },
      );
    return to;
  });
  // The transom closes the first section and the stem the last, each a plank thick inward.
  for (const [name, ends, inward] of [
    ["transom", frames.slice(0, 1), 0.017],
    ["stem", frames.slice(-1), -0.017],
  ] as const)
    for (const frame of ends)
      builder.convex(
        name,
        frame.outer.flatMap((point: IAutoMovieVector3): IAutoMovieVector3[] => [
          point,
          { ...point, z: point.z + inward },
        ]),
        undefined,
        { color: DINGHY_PAINT },
      );
  const width: number = beam * 0.78;
  const depth: number = length * 0.62;
  builder.box(
    "cockpit",
    AutoMovieCoreVector3.create(width, 0.055, depth),
    AutoMovieCoreVector3.create(0, DINGHY_FLOOR - 0.0275, -length * 0.11),
    {
      color: DINGHY_DECK,
    },
  );
  for (const [id, z] of [
    ["helmDeck", -0.3],
    ["crewDeck", 0.34],
  ] as const)
    builder.affordance({
      id,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieCoreVector3.create(0, DINGHY_FLOOR, z),
      ),
      extent: null,
      width,
      depth: 0.76,
    });
  builder.box(
    "daggerboard",
    AutoMovieCoreVector3.create(0.046, 0.56, 0.29),
    AutoMovieCoreVector3.create(0, -0.37, 0.51),
    {
      color: DINGHY_SPARS,
    },
  );
}
