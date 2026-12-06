import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeSledgehammer } from "../../props/AutoMovieArchetypeSledgehammer";
import { FOREST_AXE_HICKORY } from "./FOREST_AXE_HICKORY";
import { SLEDGEHAMMER_BANDS } from "./SLEDGEHAMMER_BANDS";
import { SLEDGEHAMMER_HANDLE_RADIUS } from "./SLEDGEHAMMER_HANDLE_RADIUS";
import { SLEDGEHAMMER_UNITS } from "./SLEDGEHAMMER_UNITS";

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
      SLEDGEHAMMER_UNITS,
      seed,
      params,
    );
  const { length, head, headMass }: Record<"length" | "head" | "headMass", number> =
    draw.dimensions({
      length: SLEDGEHAMMER_BANDS.length,
      head: SLEDGEHAMMER_BANDS.head,
      headMass: SLEDGEHAMMER_BANDS.headMass,
    });
  // The whole weighs at least the head and the hickory handle's own volume.
  const handle: number =
    FOREST_AXE_HICKORY * Math.PI * SLEDGEHAMMER_HANDLE_RADIUS ** 2 * (length - 0.08);
  const { mass }: Record<"mass", number> = draw.dimensions({
    mass: AutoMovieArchetypeBand.of(
      "kg",
      Math.max(SLEDGEHAMMER_BANDS.mass.minimum, headMass + handle),
      SLEDGEHAMMER_BANDS.mass.maximum,
      SLEDGEHAMMER_BANDS.mass.source,
      SLEDGEHAMMER_BANDS.mass.provisional,
    ),
  });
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
  const reach: number = pick ? 0.28 : head / 2;
  builder.box(
    "head",
    pick
      ? AutoMovieEngineVector3.create(0.04, 0.05, 2 * reach)
      : AutoMovieEngineVector3.create(0.08, 0.08, head),
    AutoMovieEngineVector3.create(0, 0.04, 0),
    { color: "#5c6066", share: headMass / mass },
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
    SLEDGEHAMMER_HANDLE_RADIUS,
    AutoMovieEngineVector3.create(0, 0.08, 0),
    AutoMovieEngineVector3.create(0, length, 0),
    {
      color: "#b98d5b",
      share: 1 - headMass / mass,
    },
  );
  builder.affordance({
    id: "shaft",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, (0.08 + length) / 2, 0),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "two-hand",
    aperture: 2 * SLEDGEHAMMER_HANDLE_RADIUS,
    length: length - 0.08,
  });
  return builder.build(mass);
}
