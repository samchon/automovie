import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeSledgehammer } from "../../props/AutoMovieArchetypeSledgehammer";

/**
 * A sledgehammer or a pickaxe: a heavy head on a long handle, swung in two
 * hands.
 */
export function createSledgehammerArchetype(
  params: AutoMovieArchetypeSledgehammer.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSledgehammer.Affordance,
  AutoMovieArchetypeSledgehammer.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSledgehammer.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "sledgehammer",
      AutoMovieArchetypeSledgehammer.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeSledgehammer.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeSledgehammer.BANDS);
  const pick: boolean = params.kind === "pickaxe";
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSledgehammer.Affordance,
    AutoMovieArchetypeSledgehammer.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: pick ? "a pickaxe" : "a sledgehammer",
    material: "steel",
    draw,
  });
  const head: number = d.head;
  const reach: number = pick ? 0.28 : head / 2;
  builder.box(
    "head",
    pick
      ? AutoMovieEngineVector3.create(0.04, 0.05, 2 * reach)
      : AutoMovieEngineVector3.create(0.08, 0.08, head),
    AutoMovieEngineVector3.create(0, 0.04, 0),
    { color: "#5c6066", share: d.headMass / d.mass },
  );
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0.04, reach),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    width: pick ? 0.02 : 0.08,
  });
  builder.rod(
    "handle",
    0.018,
    AutoMovieEngineVector3.create(0, 0.08, 0),
    AutoMovieEngineVector3.create(0, d.length, 0),
    {
      color: "#b98d5b",
      share: 1 - d.headMass / d.mass,
    },
  );
  builder.affordance({
    id: "shaft",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, (0.08 + d.length) / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "two-hand",
    aperture: 0.036,
    length: d.length - 0.08,
  });
  return builder.build(d.mass);
}
