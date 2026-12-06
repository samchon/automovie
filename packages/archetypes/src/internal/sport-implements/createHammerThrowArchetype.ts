import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeHammerThrow } from "../../sport/AutoMovieArchetypeHammerThrow";
import { HAMMER_THROW_BANDS } from "./HAMMER_THROW_BANDS";
import { HAMMER_THROW_HANDLE } from "./HAMMER_THROW_HANDLE";
import { HAMMER_THROW_HANDLE_WIDTH } from "./HAMMER_THROW_HANDLE_WIDTH";
import { HAMMER_THROW_UNITS } from "./HAMMER_THROW_UNITS";
import { HAMMER_THROW_WIRE } from "./HAMMER_THROW_WIRE";

/**
 * A competition hammer of the hammer throw, the men's or the women's: a metal
 * head on a steel wire with a two-hand handle.
 */
export function createHammerThrowArchetype(
  params: AutoMovieArchetypeHammerThrow.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHammerThrow.Affordance,
  AutoMovieArchetypeHammerThrow.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHammerThrow.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHammerThrow.Dimension>(
      "hammerThrow",
      HAMMER_THROW_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeHammerThrow.Kind = params.kind;
  const d: Record<AutoMovieArchetypeHammerThrow.Dimension, number> =
    draw.dimensions(HAMMER_THROW_BANDS[kind]);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHammerThrow.Affordance,
    AutoMovieArchetypeHammerThrow.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: `${kind}'s hammer`,
    draw,
  });
  const radius: number = d.diameter / 2;
  const top: number = d.length + HAMMER_THROW_HANDLE / 2;
  builder.ball("head", radius, AutoMovieEngineVector3.create(0, radius, 0), {
    color: "#4a4d52",
  });
  builder.rod(
    "wire",
    HAMMER_THROW_WIRE / 2,
    AutoMovieEngineVector3.create(0, d.diameter, 0),
    AutoMovieEngineVector3.create(0, d.length, 0),
    { color: "#8a8d91" },
  );
  builder.rod(
    "handle",
    HAMMER_THROW_HANDLE / 2,
    AutoMovieEngineVector3.create(
      -HAMMER_THROW_HANDLE_WIDTH / 2,
      top,
      0,
    ),
    AutoMovieEngineVector3.create(
      HAMMER_THROW_HANDLE_WIDTH / 2,
      top,
      0,
    ),
    { color: "#2c2f33" },
  );
  builder.affordance({
    id: "handle",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "two-hand",
    aperture: HAMMER_THROW_HANDLE,
    length: HAMMER_THROW_HANDLE_WIDTH,
  });
  builder.affordance({
    id: "head",
    kind: "surface",
    direction: "along",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, radius, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass);
}
