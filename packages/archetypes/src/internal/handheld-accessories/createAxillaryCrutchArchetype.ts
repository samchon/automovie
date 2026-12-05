import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeAxillaryCrutch } from "../../props/AutoMovieArchetypeAxillaryCrutch";

/**
 * An axillary (underarm) crutch: a shaft from its rubber tip to its underarm
 * pad, with a handgrip across it where the hand bears the body's weight.
 */
export function createAxillaryCrutchArchetype(
  params: AutoMovieArchetypeAxillaryCrutch.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeAxillaryCrutch.Affordance,
  AutoMovieArchetypeAxillaryCrutch.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeAxillaryCrutch.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeAxillaryCrutch.Dimension>(
      "axillaryCrutch",
      AutoMovieArchetypeAxillaryCrutch.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeAxillaryCrutch.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeAxillaryCrutch.BANDS);
  const length: number = d.length;
  const r: number = d.diameter / 2;
  const grip: number = AutoMovieArchetypeAxillaryCrutch.GRIP * length;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeAxillaryCrutch.Affordance,
    AutoMovieArchetypeAxillaryCrutch.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: "axillary crutch",
    draw,
  });
  builder.rod(
    "shaft",
    r,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(
      0,
      length - AutoMovieArchetypeAxillaryCrutch.PAD_HEIGHT,
      0,
    ),
    { color: "#b8bcc2" },
  );
  builder.rod(
    "handgrip",
    r,
    AutoMovieEngineVector3.create(
      0,
      grip,
      -AutoMovieArchetypeAxillaryCrutch.GRIP_LENGTH / 2,
    ),
    AutoMovieEngineVector3.create(
      0,
      grip,
      AutoMovieArchetypeAxillaryCrutch.GRIP_LENGTH / 2,
    ),
    { color: "#2c2f33" },
  );
  builder.box(
    "pad",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeAxillaryCrutch.PAD_DEPTH,
      AutoMovieArchetypeAxillaryCrutch.PAD_HEIGHT,
      AutoMovieArchetypeAxillaryCrutch.PAD_WIDTH,
    ),
    AutoMovieEngineVector3.create(
      0,
      length - AutoMovieArchetypeAxillaryCrutch.PAD_HEIGHT / 2,
      0,
    ),
    { color: "#3a3d42" },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, grip, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * r,
    length: AutoMovieArchetypeAxillaryCrutch.GRIP_LENGTH,
  });
  builder.affordance({
    id: "tip",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "pad",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, length, 0),
    ),
    extent: null,
    width: AutoMovieArchetypeAxillaryCrutch.PAD_DEPTH,
    depth: AutoMovieArchetypeAxillaryCrutch.PAD_WIDTH,
  });
  return builder.build(d.mass);
}
