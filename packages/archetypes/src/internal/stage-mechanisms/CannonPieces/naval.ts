import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";

/**
 * Lay a naval gun on its four-truck carriage.
 * Parameter builder: The cannon under construction.
 * Parameter d: The cannon's dimensions.
 */
export function naval(builder: Builder, d: Drawn): void {
  const c: typeof ESTIMATES.carriage = ESTIMATES.carriage;
  const iron: INavalIron = { color: "#3f4246" };
  const wood: INavalWood = { color: "#6b5a3e" };
  const fore: number = d.frontWheelDiameter! / 2;
  const hind: number = d.wheelDiameter! / 2;
  const deck: number = Math.max(fore, hind);
  const axis: number = deck + c.height;
  const length: number = d.length!;
  const outer: number = (d.bore! / 2) * ESTIMATES.tube;
  const trunnions: number = -length * ESTIMATES.trunnion;
  const muzzle: number = trunnions + length / 2 + length * ESTIMATES.trunnion;
  const breech: number = muzzle - length;
  builder.box(
    "carriage",
    AutoMovieEngineVector3.create(c.width, c.height, c.length),
    AutoMovieEngineVector3.create(0, deck + c.height / 2, 0),
    wood,
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    builder.rod(
      `truck-fore-${side}`,
      fore,
      AutoMovieEngineVector3.create(
        (sign * c.width) / 2,
        fore,
        (c.length * c.trucks) / 2,
      ),
      AutoMovieEngineVector3.create(
        sign * (c.width / 2 + outer / 2),
        fore,
        (c.length * c.trucks) / 2,
      ),
      wood,
    );
    builder.rod(
      `truck-hind-${side}`,
      hind,
      AutoMovieEngineVector3.create(
        (sign * c.width) / 2,
        hind,
        (-c.length * c.trucks) / 2,
      ),
      AutoMovieEngineVector3.create(
        sign * (c.width / 2 + outer / 2),
        hind,
        (-c.length * c.trucks) / 2,
      ),
      wood,
    );
  }
  builder.rod(
    "tube",
    outer,
    AutoMovieEngineVector3.create(0, axis, breech),
    AutoMovieEngineVector3.create(0, axis, muzzle),
    iron,
  );
  builder.affordance({
    id: "elevation",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, trunnions),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: ESTIMATES.elevation,
    reverse: ESTIMATES.depression,
    parts: ["tube"],
  });
  builder.affordance({
    id: "muzzle",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, axis, muzzle),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "elevation",
  });
  builder.affordance({
    id: "vent",
    kind: "socket",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        axis + outer,
        breech + length * ESTIMATES.vent,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    rides: "elevation",
  });
}

interface INavalIron {
  color: string;
}

interface INavalWood {
  color: string;
}
