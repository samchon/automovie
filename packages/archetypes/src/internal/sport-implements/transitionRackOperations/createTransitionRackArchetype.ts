import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeTransitionRack } from "../../../sport/AutoMovieArchetypeTransitionRack";

/** One bay of a triathlon transition rack: a horizontal bar on two A-frame ends. */
export function createTransitionRackArchetype(
  params: AutoMovieArchetypeTransitionRack.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTransitionRack.Affordance,
  AutoMovieArchetypeTransitionRack.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTransitionRack.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "transitionRack",
      AutoMovieArchetypeTransitionRack.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeTransitionRack.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeTransitionRack.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTransitionRack.Affordance,
    AutoMovieArchetypeTransitionRack.Dimension
  > = new AutoMovieArchetypeBuilder({
    id: params.id,
    name: "transition rack",
    material: "steel",
    draw,
  });
  const radius: number = AutoMovieArchetypeTransitionRack.BAR / 2;
  const axis: number = d.height - radius;
  builder.rod(
    "bar",
    radius,
    AutoMovieEngineVector3.create(-d.length / 2, axis, 0),
    AutoMovieEngineVector3.create(d.length / 2, axis, 0),
    { color: STEEL },
  );
  for (const [end, x] of [
    ["left", -d.length / 2],
    ["right", d.length / 2],
  ] as const)
    for (const [leg, z] of [
      ["front", 0.4],
      ["back", -0.4],
    ] as const)
      builder.rod(
        `${end}-${leg}`,
        radius,
        AutoMovieEngineVector3.create(x, 0, z),
        AutoMovieEngineVector3.create(x, axis, 0),
        {
          color: STEEL,
        },
      );
  builder.affordance({
    id: "bar",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.height, 0),
    ),
    extent: null,
    width: d.length,
    depth: AutoMovieArchetypeTransitionRack.BAR,
  });
  return builder.build(d.mass);
}

/*
 * Frame colour.
 */
const STEEL: string = "#9aa1a6";
