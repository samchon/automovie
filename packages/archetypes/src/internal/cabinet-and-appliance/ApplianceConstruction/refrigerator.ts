import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";
import { FREEZER } from "./FREEZER";
import { WHITE } from "./WHITE";
import { SHELVES } from "./SHELVES";
import { rectangle } from "./rectangle";
import { METAL } from "./METAL";
import { sideHinge } from "./sideHinge";
import { FRIDGE_SWING } from "./FRIDGE_SWING";

/**
 * A fridge-freezer: a solid freezer block under a hollow fridge whose four
 * walls and four glass shelves are parts, a door on each, hinged on the `+X`
 * edge, and a handle bar on each near the free edge.
 *
 * `fridgeHandle` is the fridge door's free edge at the drawn pull height,
 * `freezerHandle` the freezer door's free edge at its top; each rides its
 * door.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function refrigerator(builder: Builder, d: Drawn): void {
  const height: number = d.height!;
  const width: number = d.width!;
  const carcass: number = d.depth! - ESTIMATES.door - ESTIMATES.handle;
  const freezer: number = height * FREEZER;
  const face: number = carcass + ESTIMATES.door;
  const inner: number = width - 2 * ESTIMATES.wall;
  const fridge: number = height - freezer;
  builder.box(
    "freezer",
    AutoMovieEngineVector3.create(width, freezer, carcass),
    AutoMovieEngineVector3.create(0, freezer / 2, carcass / 2),
    { color: WHITE },
  );
  for (const [id, sign] of [
    ["side-left", 1],
    ["side-right", -1],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(ESTIMATES.wall, fridge, carcass),
      AutoMovieEngineVector3.create(
        (sign * (width - ESTIMATES.wall)) / 2,
        freezer + fridge / 2,
        carcass / 2,
      ),
      { color: WHITE },
    );
  builder.box(
    "roof",
    AutoMovieEngineVector3.create(inner, ESTIMATES.wall, carcass),
    AutoMovieEngineVector3.create(
      0,
      height - ESTIMATES.wall / 2,
      carcass / 2,
    ),
    { color: WHITE },
  );
  builder.box(
    "back",
    AutoMovieEngineVector3.create(
      inner,
      fridge - ESTIMATES.wall,
      ESTIMATES.wall,
    ),
    AutoMovieEngineVector3.create(
      0,
      freezer + (fridge - ESTIMATES.wall) / 2,
      ESTIMATES.wall / 2,
    ),
    { color: WHITE },
  );

  // The shelves stand at even steps up the fridge's inside.
  const shelfDepth: number = carcass - ESTIMATES.wall;
  for (let k: number = 1; k <= SHELVES; k++) {
    const y: number =
      freezer + ((fridge - ESTIMATES.wall) * k) / (SHELVES + 1);
    builder.box(
      `shelf-${k}`,
      AutoMovieEngineVector3.create(inner, ESTIMATES.shelf, shelfDepth),
      AutoMovieEngineVector3.create(
        0,
        y - ESTIMATES.shelf / 2,
        ESTIMATES.wall + shelfDepth / 2,
      ),
      { color: "#cfe3e8", density: 2.5 },
    );
    builder.affordance({
      id: `shelf${k}`,
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, y, ESTIMATES.wall + shelfDepth / 2),
      ),
      extent: rectangle(inner, shelfDepth),
    });
  }

  // A door on each section; each handle is the door's free edge, where a bar stands out from the door.
  const radius: number = 0.0125;
  const bar: number = face + ESTIMATES.handle - radius;
  const edge: number = -width / 2;
  const barX: number = edge + radius;
  for (const [door, handle, bottom, top, grip] of [
    ["fridgeDoor", "fridgeHandle", freezer, height, d.pullHeight!],
    ["freezerDoor", "freezerHandle", 0, freezer, freezer],
  ] as const) {
    builder.box(
      `${door}-leaf`,
      AutoMovieEngineVector3.create(width, top - bottom, ESTIMATES.door),
      AutoMovieEngineVector3.create(
        0,
        (top + bottom) / 2,
        carcass + ESTIMATES.door / 2,
      ),
      { color: WHITE },
    );
    const low: number = Math.min(grip - 0.15, top - 0.3);
    builder.rod(
      `${handle}-bar`,
      radius,
      AutoMovieEngineVector3.create(barX, low, bar),
      AutoMovieEngineVector3.create(barX, low + 0.3, bar),
      { color: METAL },
    );
    builder.affordance({
      id: door,
      kind: "hinge",
      frame: sideHinge(
        AutoMovieEngineVector3.create(width / 2, (top + bottom) / 2, face),
        1,
      ),
      extent: null,
      travel: FRIDGE_SWING,
      parts: [`${door}-leaf`, `${handle}-bar`],
    });
    builder.affordance({
      id: handle,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(barX, grip, bar),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      rides: door,
    });
  }
}
