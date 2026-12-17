import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { APPLIANCE_CONSTRUCTION_ESTIMATES } from "./APPLIANCE_CONSTRUCTION_ESTIMATES";
import { APPLIANCE_CONSTRUCTION_FREEZER } from "./APPLIANCE_CONSTRUCTION_FREEZER";
import { APPLIANCE_CONSTRUCTION_FRIDGE_SWING } from "./APPLIANCE_CONSTRUCTION_FRIDGE_SWING";
import { APPLIANCE_CONSTRUCTION_METAL } from "./APPLIANCE_CONSTRUCTION_METAL";
import { APPLIANCE_CONSTRUCTION_SHELVES } from "./APPLIANCE_CONSTRUCTION_SHELVES";
import { APPLIANCE_CONSTRUCTION_WHITE } from "./APPLIANCE_CONSTRUCTION_WHITE";
import type { ApplianceConstructionBuilder } from "./ApplianceConstructionBuilder";
import type { ApplianceConstructionDrawn } from "./ApplianceConstructionDrawn";
import { rectangleApplianceConstruction } from "./rectangleApplianceConstruction";
import { sideHingeApplianceConstruction } from "./sideHingeApplianceConstruction";

/**
 * A fridge-freezer: a solid freezer block under a hollow fridge whose four
 * walls and four glass shelves are parts, a door on each, hinged on the `+X`
 * edge, and a handle bar on each near the free edge.
 *
 * `fridgeHandle` is the fridge door's free edge at the drawn pull height,
 * `freezerHandle` the freezer door's free edge at its top; each rides its
 * door.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function refrigeratorApplianceConstruction(
  builder: ApplianceConstructionBuilder,
  d: ApplianceConstructionDrawn,
): void {
  const height: number = d.height!;
  const width: number = d.width!;
  const carcass: number = d.depth! -
    APPLIANCE_CONSTRUCTION_ESTIMATES.door -
    APPLIANCE_CONSTRUCTION_ESTIMATES.handle;
  const freezer: number = height * APPLIANCE_CONSTRUCTION_FREEZER;
  const face: number = carcass + APPLIANCE_CONSTRUCTION_ESTIMATES.door;
  const inner: number = width - 2 * APPLIANCE_CONSTRUCTION_ESTIMATES.wall;
  const fridge: number = height - freezer;
  builder.box(
    "freezer",
    AutoMovieCoreVector3.create(width, freezer, carcass),
    AutoMovieCoreVector3.create(0, freezer / 2, carcass / 2),
    { color: APPLIANCE_CONSTRUCTION_WHITE },
  );
  for (const [id, sign] of [
    ["side-left", 1],
    ["side-right", -1],
  ] as const)
    builder.box(
      id,
      AutoMovieCoreVector3.create(APPLIANCE_CONSTRUCTION_ESTIMATES.wall, fridge, carcass),
      AutoMovieCoreVector3.create(
        (sign * (width - APPLIANCE_CONSTRUCTION_ESTIMATES.wall)) / 2,
        freezer + fridge / 2,
        carcass / 2,
      ),
      { color: APPLIANCE_CONSTRUCTION_WHITE },
    );
  builder.box(
    "roof",
    AutoMovieCoreVector3.create(
      inner,
      APPLIANCE_CONSTRUCTION_ESTIMATES.wall,
      carcass,
    ),
    AutoMovieCoreVector3.create(
      0,
      height - APPLIANCE_CONSTRUCTION_ESTIMATES.wall / 2,
      carcass / 2,
    ),
    { color: APPLIANCE_CONSTRUCTION_WHITE },
  );
  builder.box(
    "back",
    AutoMovieCoreVector3.create(
      inner,
      fridge - APPLIANCE_CONSTRUCTION_ESTIMATES.wall,
      APPLIANCE_CONSTRUCTION_ESTIMATES.wall,
    ),
    AutoMovieCoreVector3.create(
      0,
      freezer + (fridge - APPLIANCE_CONSTRUCTION_ESTIMATES.wall) / 2,
      APPLIANCE_CONSTRUCTION_ESTIMATES.wall / 2,
    ),
    { color: APPLIANCE_CONSTRUCTION_WHITE },
  );

  // The shelves stand at even steps up the fridge's inside.
  const shelfDepth: number = carcass - APPLIANCE_CONSTRUCTION_ESTIMATES.wall;
  for (let k: number = 1; k <= APPLIANCE_CONSTRUCTION_SHELVES; k++) {
    const y: number =
      freezer +
        ((fridge -
        APPLIANCE_CONSTRUCTION_ESTIMATES.wall) *
        k) / (APPLIANCE_CONSTRUCTION_SHELVES +
        1);
    builder.box(
      `shelf-${k}`,
      AutoMovieCoreVector3.create(
        inner,
        APPLIANCE_CONSTRUCTION_ESTIMATES.shelf,
        shelfDepth,
      ),
      AutoMovieCoreVector3.create(
        0,
        y - APPLIANCE_CONSTRUCTION_ESTIMATES.shelf / 2,
        APPLIANCE_CONSTRUCTION_ESTIMATES.wall + shelfDepth / 2,
      ),
      { color: "#cfe3e8", density: 2.5 },
    );
    builder.affordance({
      id: `shelf${k}`,
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieCoreVector3.create(
          0,
          y,
          APPLIANCE_CONSTRUCTION_ESTIMATES.wall + shelfDepth / 2,
        ),
      ),
      extent: rectangleApplianceConstruction(inner, shelfDepth),
    });
  }

  // A door on each section; each handle is the door's free edge, where a bar stands out from the door.
  const radius: number = 0.0125;
  const bar: number = face + APPLIANCE_CONSTRUCTION_ESTIMATES.handle - radius;
  const edge: number = -width / 2;
  const barX: number = edge + radius;
  for (const [door, handle, bottom, top, grip] of [
    ["fridgeDoor", "fridgeHandle", freezer, height, d.pullHeight!],
    ["freezerDoor", "freezerHandle", 0, freezer, freezer],
  ] as const) {
    builder.box(
      `${door}-leaf`,
      AutoMovieCoreVector3.create(
        width,
        top - bottom,
        APPLIANCE_CONSTRUCTION_ESTIMATES.door,
      ),
      AutoMovieCoreVector3.create(
        0,
        (top + bottom) / 2,
        carcass + APPLIANCE_CONSTRUCTION_ESTIMATES.door / 2,
      ),
      { color: APPLIANCE_CONSTRUCTION_WHITE },
    );
    const low: number = Math.min(grip - 0.15, top - 0.3);
    builder.rod(
      `${handle}-bar`,
      radius,
      AutoMovieCoreVector3.create(barX, low, bar),
      AutoMovieCoreVector3.create(barX, low + 0.3, bar),
      { color: APPLIANCE_CONSTRUCTION_METAL },
    );
    builder.affordance({
      id: door,
      kind: "hinge",
      frame: sideHingeApplianceConstruction(
        AutoMovieCoreVector3.create(width / 2, (top + bottom) / 2, face),
        1,
      ),
      extent: null,
      travel: APPLIANCE_CONSTRUCTION_FRIDGE_SWING,
      parts: [`${door}-leaf`, `${handle}-bar`],
    });
    builder.affordance({
      id: handle,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieCoreVector3.create(barX, grip, bar),
        AutoMovieCoreVector3.create(0, 0, 1),
        AutoMovieCoreVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      rides: door,
    });
  }
}
