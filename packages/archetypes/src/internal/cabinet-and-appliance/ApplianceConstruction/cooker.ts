import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { ESTIMATES } from "./ESTIMATES";
import { WHITE } from "./WHITE";
import { DARK } from "./DARK";
import { METAL } from "./METAL";
import { rectangle } from "./rectangle";
import { ZONES } from "./ZONES";

/**
 * A freestanding cooker: a body behind a door on its plinth and a fascia
 * above it, the hob's four zones in the top's quarters, a handle across the
 * door's top and four knobs along the fascia.
 *
 * The hob and its zones are contacts; the oven door, its handle and the knobs
 * are drawn but are not contacts, since no source read places them or gives
 * their travel.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function cooker(builder: Builder, d: Drawn): void {
  const height: number = d.height!;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const body: number = depth - ESTIMATES.door;
  builder.box(
    "body",
    AutoMovieEngineVector3.create(width, height, body),
    AutoMovieEngineVector3.create(0, height / 2, body / 2),
    {
      color: WHITE,
    },
  );
  builder.box(
    "fascia",
    AutoMovieEngineVector3.create(width, ESTIMATES.fascia, ESTIMATES.door),
    AutoMovieEngineVector3.create(
      0,
      height - ESTIMATES.fascia / 2,
      body + ESTIMATES.door / 2,
    ),
    { color: WHITE },
  );
  builder.box(
    "plinth",
    AutoMovieEngineVector3.create(width, ESTIMATES.plinth, ESTIMATES.door),
    AutoMovieEngineVector3.create(
      0,
      ESTIMATES.plinth / 2,
      body + ESTIMATES.door / 2,
    ),
    { color: DARK },
  );
  const door: number = height - ESTIMATES.fascia - ESTIMATES.plinth;
  builder.box(
    "oven-door",
    AutoMovieEngineVector3.create(width, door, ESTIMATES.door),
    AutoMovieEngineVector3.create(
      0,
      ESTIMATES.plinth + door / 2,
      body + ESTIMATES.door / 2,
    ),
    { color: DARK },
  );
  const handleY: number = ESTIMATES.plinth + door - 0.05;
  builder.rod(
    "oven-handle",
    0.01,
    AutoMovieEngineVector3.create(-0.22, handleY, depth + 0.03),
    AutoMovieEngineVector3.create(0.22, handleY, depth + 0.03),
    { color: METAL },
  );
  builder.affordance({
    id: "top",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, body / 2),
    ),
    extent: rectangle(width, body),
  });
  ZONES.forEach((diameter: number, index: number): void => {
    const k: number = index + 1;
    const x: number = (index % 2 === 0 ? -1 : 1) * (width / 4);
    const z: number = index < 2 ? (body * 3) / 4 : body / 4;
    builder.rod(
      `zone-${k}`,
      diameter / 2,
      AutoMovieEngineVector3.create(x, height - 0.004, z),
      AutoMovieEngineVector3.create(x, height, z),
      { color: DARK },
    );
    builder.affordance({
      id: `zone${k}`,
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(x, height, z),
      ),
      extent: rectangle(diameter, diameter),
    });
    const knobX: number = width * (-0.3 + 0.2 * index);
    const knobY: number = height - ESTIMATES.fascia / 2;
    builder.rod(
      `knob-${k}`,
      0.018,
      AutoMovieEngineVector3.create(knobX, knobY, depth),
      AutoMovieEngineVector3.create(knobX, knobY, depth + 0.025),
      { color: "#55595f" },
    );
  });
}
