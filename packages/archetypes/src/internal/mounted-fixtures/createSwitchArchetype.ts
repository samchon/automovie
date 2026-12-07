import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeSwitch } from "../../architecture/AutoMovieArchetypeSwitch";
import { SWITCH_BANDS } from "./SWITCH_BANDS";
import { SWITCH_UNITS } from "./SWITCH_UNITS";

/**
 * A wall control pressed with a finger: a rocker light switch or a round call
 * button.
 */
export function createSwitchArchetype(
  params: AutoMovieArchetypeSwitch.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSwitch.Affordance,
  AutoMovieArchetypeSwitch.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSwitch.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSwitch.Dimension>(
      "switch",
      SWITCH_UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeSwitch.Kind = params.kind;
  const d: Record<AutoMovieArchetypeSwitch.Dimension, number> =
    draw.dimensions(
      SWITCH_BANDS[kind],
      SWITCH_BANDS,
    );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSwitch.Affordance,
    AutoMovieArchetypeSwitch.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    name: kind === "rocker" ? "light switch" : "call button",
    draw,
  });
  builder.box(
    "plate",
    AutoMovieEngineVector3.create(d.width + 0.03, d.size + 0.03, 0.004),
    AutoMovieEngineVector3.create(0, d.height, 0.002),
    { color: "#e9e6df" },
  );
  if (kind === "rocker")
    builder.box(
      "face",
      AutoMovieEngineVector3.create(d.width, d.size, 0.006),
      AutoMovieEngineVector3.create(0, d.height, 0.007),
      { color: "#f7f5f0" },
    );
  else
    builder.rod(
      "face",
      d.size / 2,
      AutoMovieEngineVector3.create(0, d.height, 0.004),
      AutoMovieEngineVector3.create(0, d.height, 0.01),
      { color: "#c9ccd1" },
    );
  builder.affordance({
    id: "press",
    kind: "button",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, d.height, 0.01),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    travel: d.travel,
    parts: ["face"],
  });
  return builder.build(d.mass);
}
