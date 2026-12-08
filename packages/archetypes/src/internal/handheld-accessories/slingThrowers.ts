import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IThrowersSlingWool } from "./IThrowersSlingWool";
import type { SlingThrowersDrawn } from "./SlingThrowersDrawn";
import { THROWERS_ESTIMATES } from "./THROWERS_ESTIMATES";
import type { ThrowersBuilder } from "./ThrowersBuilder";

/**
 * Lay a sling: its two cords from the hand down to the pouch, the finger loop
 * and the release knot at the top.
 *
 * @param builder The tool under construction.
 * @param d The sling's drawn dimensions.
 */
export function slingThrowers(builder: ThrowersBuilder, d: SlingThrowersDrawn): void {
  const pouch: number = d.pouchLength;
  const cord: number = (d.length - pouch) / 2;
  // The hand above the pouch's middle, each cord's read share running straight from a pouch end to it.
  const hand: number = Math.sqrt(cord * cord - (pouch / 2) ** 2);
  const r: number = d.shaftDiameter / 2;
  const wool: IThrowersSlingWool = { color: "#a08a6a" };
  builder.box(
    "pouch",
    AutoMovieEngineVector3.create(d.pouchWidth, r * 2, pouch),
    AutoMovieEngineVector3.create(0, 0, 0),
    wool,
  );
  for (const [side, sign] of [
    ["loop", 1],
    ["release", -1],
  ] as const)
    builder.rod(
      `cord-${side}`,
      r,
      AutoMovieEngineVector3.create(0, 0, (sign * pouch) / 2),
      AutoMovieEngineVector3.create(0, hand, 0),
      wool,
    );
  // The finger loop and the release knot where the cords meet the hand, side by side across it.
  const loop: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    THROWERS_ESTIMATES.loop / 2,
    hand,
    0,
  );
  const knot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    -THROWERS_ESTIMATES.knot / 2,
    hand,
    0,
  );
  builder.ball("loop", THROWERS_ESTIMATES.loop / 2, loop, wool);
  builder.ball("knot", THROWERS_ESTIMATES.knot / 2, knot, wool);
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      loop,
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "hook",
    aperture: THROWERS_ESTIMATES.loop,
    length: THROWERS_ESTIMATES.loop,
  });
  builder.affordance({
    id: "release",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      knot,
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "lateral",
    aperture: THROWERS_ESTIMATES.knot,
    length: THROWERS_ESTIMATES.knot,
  });
  builder.affordance({
    id: "pouch",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, r, 0),
    ),
    extent: null,
  });
}
