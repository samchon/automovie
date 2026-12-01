import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeFoodPortion } from "../AutoMovieArchetypeFoodPortion";

/*
 * A plated portion of food: a steak cut at the table, a bite-sized piece of it,
 * or a morsel taken with chopsticks or a serving spoon.
 *
 * The portion is a slab standing on its underside at the origin, its width
 * along `X`. `top` is its upper face, the surface a knife saws and a fork's
 * tines pin, facing `+Y`; `base` is the underside, the socket set on a plate;
 * `pick` is the centre of its upper face, where a fork's tines or chopstick
 * tips take it.
 * Parameter params: The kind and the optional scene id.
 * Returns: The portion and its contacts, metres.
 * For a kind outside the set.
 */
export function createFoodPortion(
  params: AutoMovieArchetypeFoodPortion.IParams,
): AutoMovieArchetype<
  AutoMovieArchetypeFoodPortion.Affordance,
  AutoMovieArchetypeFoodPortion.Dimension
> {
  const kind: AutoMovieArchetypeFoodPortion.Kind = params.kind;
  const size: AutoMovieArchetypeFoodPortion.ISize = SIZES[kind];
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeFoodPortion.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "foodPortion",
      { width: "m", height: "m", mass: "kg" },
      undefined,
    );
  draw.derive("width", size.width);
  draw.derive("height", size.height);
  draw.derive("mass", size.mass);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeFoodPortion.Affordance,
    AutoMovieArchetypeFoodPortion.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id ?? kind,
    name: kind,
    material: "foam",
    draw,
  });
  builder.box(
    "portion",
    AutoMovieEngineVector3.create(size.width, size.height, size.depth),
    AutoMovieEngineVector3.create(0, size.height / 2, 0),
    { color: kind === "morsel" ? "#e8d9b0" : "#7a3b2a" },
  );
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, size.height, 0),
    ),
    extent: null,
    width: size.width,
    depth: size.depth,
  });
  builder.affordance({
    id: "base",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "pick",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, size.height, 0),
    ),
    extent: null,
  });
  return builder.build(size.mass);
}

/*
 * Each portion's size, metres and kilograms. No source is read: every figure is
 * a provisional construction estimate of a plated portion, a bite-sized piece
 * cut from it, and a morsel taken with chopsticks.
 */
const SIZES: Readonly<
  Record<
    AutoMovieArchetypeFoodPortion.Kind,
    AutoMovieArchetypeFoodPortion.ISize
  >
> = {
  steak: { width: 0.12, height: 0.02, depth: 0.08, mass: 0.2 },
  piece: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.012 },
  morsel: { width: 0.025, height: 0.02, depth: 0.025, mass: 0.01 },
};
