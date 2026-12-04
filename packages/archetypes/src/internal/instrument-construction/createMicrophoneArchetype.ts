import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeMicrophone } from "../../music/AutoMovieArchetypeMicrophone";

/**
 * A microphone: a handheld vocal microphone, or a tripod boom stand that holds
 * one.
 */
export function createMicrophoneArchetype(
  params: AutoMovieArchetypeMicrophone.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMicrophone.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeMicrophone.Dimension>(
      "microphone",
      AutoMovieArchetypeMicrophone.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeMicrophone.Kind = params.kind;
  const d: Partial<Record<AutoMovieArchetypeMicrophone.Dimension, number>> =
    draw.dimensions(
      AutoMovieArchetypeMicrophone.BANDS[kind],
      AutoMovieArchetypeMicrophone.BANDS,
    );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeMicrophone.Affordance,
    AutoMovieArchetypeMicrophone.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: kind === "handheld" ? "microphone" : "microphone stand",
    draw,
  });
  if (kind === "handheld") {
    const length: number = d.length!;
    const head: number = d.head!;
    const tail: number = d.tail!;
    const axis: number = head / 2;
    const neck: number = length - head;
    builder.rod(
      "handle",
      tail / 2,
      AutoMovieEngineVector3.create(0, axis, 0),
      AutoMovieEngineVector3.create(neck, axis, 0),
      {
        color: "#3a3d42",
      },
    );
    builder.ball(
      "grille",
      head / 2,
      AutoMovieEngineVector3.create(neck + head / 2, axis, 0),
      {
        color: "#b9bcc0",
      },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(neck / 2, axis, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: tail,
      length: neck,
    });
    builder.affordance({
      id: "head",
      kind: "socket",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(length, axis, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  // The tripod: three legs from the hub to feet on the cited spread's circle, one back along -Z, away from the boom.
  const low: number = d.minHeight!;
  const legR: number = AutoMovieArchetypeMicrophone.ESTIMATES.leg / 2;
  for (let k: number = 0; k < 3; k++) {
    const angle: number = Math.PI / 2 + (2 * Math.PI * k) / 3;
    builder.rod(
      `leg-${k + 1}`,
      legR,
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeMicrophone.ESTIMATES.hub,
        0,
      ),
      AutoMovieEngineVector3.create(
        (Math.cos(angle) * d.spread!) / 2,
        legR,
        (-Math.sin(angle) * d.spread!) / 2,
      ),
      { color: "#2b2b2e", round: true },
    );
  }
  const sleeve: number = low - AutoMovieArchetypeMicrophone.ESTIMATES.overlap;
  builder.rod(
    "lower-tube",
    AutoMovieArchetypeMicrophone.ESTIMATES.lower / 2,
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeMicrophone.ESTIMATES.hub,
      0,
    ),
    AutoMovieEngineVector3.create(0, sleeve, 0),
    {
      color: "#2b2b2e",
    },
  );
  builder.rod(
    "upper-tube",
    AutoMovieArchetypeMicrophone.ESTIMATES.upper / 2,
    AutoMovieEngineVector3.create(
      0,
      sleeve - AutoMovieArchetypeMicrophone.ESTIMATES.overlap,
      0,
    ),
    AutoMovieEngineVector3.create(0, low, 0),
    {
      color: "#55595f",
    },
  );
  builder.rod(
    "boom",
    AutoMovieArchetypeMicrophone.ESTIMATES.upper / 2,
    AutoMovieEngineVector3.create(0, low, 0),
    AutoMovieEngineVector3.create(0, low, d.boom!),
    {
      color: "#55595f",
    },
  );
  builder.box(
    "clip",
    AutoMovieEngineVector3.create(
      0.03,
      AutoMovieArchetypeMicrophone.ESTIMATES.clip,
      0.03,
    ),
    AutoMovieEngineVector3.create(
      0,
      low + AutoMovieArchetypeMicrophone.ESTIMATES.clip / 2,
      d.boom!,
    ),
    {
      color: "#2b2b2e",
    },
  );
  builder.affordance({
    id: "height",
    kind: "slider",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, low, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    travel: d.maxHeight! - low,
    parts: ["upper-tube", "boom", "clip"],
  });
  builder.affordance({
    id: "clip",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, low, d.boom!),
    ),
    extent: null,
    rides: "height",
  });
  return builder.build(d.mass!);
}
