import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeTrampoline } from "../../gym/AutoMovieArchetypeTrampoline";

/** A trampoline: a sprung bed laced inside a frame on legs. */
export function createTrampolineArchetype(
  params: AutoMovieArchetypeTrampoline.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTrampoline.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTrampoline.Dimension>(
      "trampoline",
      AutoMovieArchetypeTrampoline.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeTrampoline.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeTrampoline.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTrampoline.Affordance,
    AutoMovieArchetypeTrampoline.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "steel",
    id: params.id,
    name: "trampoline",
    draw,
  });
  const halfX: number = d.width / 2 + AutoMovieArchetypeTrampoline.MARGIN;
  const halfZ: number = d.length / 2 + AutoMovieArchetypeTrampoline.MARGIN;
  builder.box(
    "bed",
    AutoMovieEngineVector3.create(
      d.width,
      AutoMovieArchetypeTrampoline.BED,
      d.length,
    ),
    AutoMovieEngineVector3.create(
      0,
      d.height - AutoMovieArchetypeTrampoline.BED / 2,
      0,
    ),
    { color: "#1d1d1f" },
  );
  for (const [name, from, to] of [
    [
      "rail-left",
      AutoMovieEngineVector3.create(halfX, d.height, -halfZ),
      AutoMovieEngineVector3.create(halfX, d.height, halfZ),
    ],
    [
      "rail-right",
      AutoMovieEngineVector3.create(-halfX, d.height, -halfZ),
      AutoMovieEngineVector3.create(-halfX, d.height, halfZ),
    ],
    [
      "rail-front",
      AutoMovieEngineVector3.create(-halfX, d.height, halfZ),
      AutoMovieEngineVector3.create(halfX, d.height, halfZ),
    ],
    [
      "rail-back",
      AutoMovieEngineVector3.create(-halfX, d.height, -halfZ),
      AutoMovieEngineVector3.create(halfX, d.height, -halfZ),
    ],
  ] as const)
    builder.rod(name, AutoMovieArchetypeTrampoline.RAIL, from, to, {
      color: "#3c6fb4",
    });
  for (const [name, x, z] of [
    ["leg-1", halfX, halfZ],
    ["leg-2", -halfX, halfZ],
    ["leg-3", halfX, -halfZ],
    ["leg-4", -halfX, -halfZ],
  ] as const)
    builder.rod(
      name,
      AutoMovieArchetypeTrampoline.RAIL,
      AutoMovieEngineVector3.create(x, 0, z),
      AutoMovieEngineVector3.create(x, d.height, z),
      { color: "#3c6fb4" },
    );
  builder.affordance({
    id: "bed",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: d.width,
    depth: d.length,
  });
  return builder.build(d.mass);
}
