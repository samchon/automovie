import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { APPLIANCE_CONSTRUCTION_DARK } from "./APPLIANCE_CONSTRUCTION_DARK";
import { APPLIANCE_CONSTRUCTION_ESTIMATES } from "./APPLIANCE_CONSTRUCTION_ESTIMATES";
import { APPLIANCE_CONSTRUCTION_METAL } from "./APPLIANCE_CONSTRUCTION_METAL";
import { APPLIANCE_CONSTRUCTION_WHITE } from "./APPLIANCE_CONSTRUCTION_WHITE";
import { APPLIANCE_CONSTRUCTION_ZONES } from "./APPLIANCE_CONSTRUCTION_ZONES";
import type { ApplianceConstructionBuilder } from "./ApplianceConstructionBuilder";
import type { ApplianceConstructionDrawn } from "./ApplianceConstructionDrawn";
import { rectangleApplianceConstruction } from "./rectangleApplianceConstruction";

/**
 * A freestanding cooker: a body behind a door on its plinth and a fascia
 * above it, the hob's four zones in the top's quarters, a handle across the
 * door's top and four knobs along the fascia.
 *
 * The hob and its zones are contacts; the oven door, its handle and the knobs
 * are drawn but are not contacts, since no source read places them or gives
 * their travel.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function cookerApplianceConstruction(builder: ApplianceConstructionBuilder, d: ApplianceConstructionDrawn): void {
  const height: number = d.height!;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const body: number = depth - APPLIANCE_CONSTRUCTION_ESTIMATES.door;
  builder.box(
    "body",
    AutoMovieEngineVector3.create(width, height, body),
    AutoMovieEngineVector3.create(0, height / 2, body / 2),
    {
      color: APPLIANCE_CONSTRUCTION_WHITE,
    },
  );
  builder.box(
    "fascia",
    AutoMovieEngineVector3.create(
      width,
      APPLIANCE_CONSTRUCTION_ESTIMATES.fascia,
      APPLIANCE_CONSTRUCTION_ESTIMATES.door,
    ),
    AutoMovieEngineVector3.create(
      0,
      height - APPLIANCE_CONSTRUCTION_ESTIMATES.fascia / 2,
      body + APPLIANCE_CONSTRUCTION_ESTIMATES.door / 2,
    ),
    { color: APPLIANCE_CONSTRUCTION_WHITE },
  );
  builder.box(
    "plinth",
    AutoMovieEngineVector3.create(
      width,
      APPLIANCE_CONSTRUCTION_ESTIMATES.plinth,
      APPLIANCE_CONSTRUCTION_ESTIMATES.door,
    ),
    AutoMovieEngineVector3.create(
      0,
      APPLIANCE_CONSTRUCTION_ESTIMATES.plinth / 2,
      body + APPLIANCE_CONSTRUCTION_ESTIMATES.door / 2,
    ),
    { color: APPLIANCE_CONSTRUCTION_DARK },
  );
  const door: number = height - APPLIANCE_CONSTRUCTION_ESTIMATES.fascia - APPLIANCE_CONSTRUCTION_ESTIMATES.plinth;
  builder.box(
    "oven-door",
    AutoMovieEngineVector3.create(
      width,
      door,
      APPLIANCE_CONSTRUCTION_ESTIMATES.door,
    ),
    AutoMovieEngineVector3.create(
      0,
      APPLIANCE_CONSTRUCTION_ESTIMATES.plinth + door / 2,
      body + APPLIANCE_CONSTRUCTION_ESTIMATES.door / 2,
    ),
    { color: APPLIANCE_CONSTRUCTION_DARK },
  );
  const handleY: number = APPLIANCE_CONSTRUCTION_ESTIMATES.plinth + door - 0.05;
  builder.rod(
    "oven-handle",
    0.01,
    AutoMovieEngineVector3.create(-0.22, handleY, depth + 0.03),
    AutoMovieEngineVector3.create(0.22, handleY, depth + 0.03),
    { color: APPLIANCE_CONSTRUCTION_METAL },
  );
  builder.affordance({
    id: "top",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, body / 2),
    ),
    extent: rectangleApplianceConstruction(width, body),
  });
  APPLIANCE_CONSTRUCTION_ZONES.forEach(
    (diameter: number, index: number): void => {
      const k: number = index + 1;
      const x: number = (index % 2 === 0 ? -1 : 1) * (width / 4);
      const z: number = index < 2 ? (body * 3) / 4 : body / 4;
      builder.rod(
        `zone-${k}`,
        diameter / 2,
        AutoMovieEngineVector3.create(x, height - 0.004, z),
        AutoMovieEngineVector3.create(x, height, z),
        { color: APPLIANCE_CONSTRUCTION_DARK },
      );
      builder.affordance({
        id: `zone${k}`,
        kind: "stack-top",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(x, height, z),
        ),
        extent: rectangleApplianceConstruction(diameter, diameter),
      });
      const knobX: number = width * (-0.3 + 0.2 * index);
      const knobY: number = height - APPLIANCE_CONSTRUCTION_ESTIMATES.fascia / 2;
      builder.rod(
        `knob-${k}`,
        0.018,
        AutoMovieEngineVector3.create(knobX, knobY, depth),
        AutoMovieEngineVector3.create(knobX, knobY, depth + 0.025),
        { color: "#55595f" },
      );
    },
  );
}
