import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeExerciseBike } from "../../gym/AutoMovieArchetypeExerciseBike";

/**
 * A stationary exercise bike (an indoor cycle): a frame on a floor base with a
 * saddle, a handlebar, a crank and two pedals.
 */
export function createExerciseBikeArchetype(
  params: AutoMovieArchetypeExerciseBike.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeExerciseBike.Affordance,
  AutoMovieArchetypeExerciseBike.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeExerciseBike.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeExerciseBike.Dimension>(
      "exerciseBike",
      AutoMovieArchetypeExerciseBike.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeExerciseBike.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeExerciseBike.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeExerciseBike.Affordance,
    AutoMovieArchetypeExerciseBike.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: "exercise bike",
    draw,
  });
  const steel: string = "#55595f";
  const saddle: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    d.saddleHeight,
    -AutoMovieArchetypeExerciseBike.SETBACK,
  );
  const bars: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    d.handlebarHeight,
    AutoMovieArchetypeExerciseBike.REACH,
  );
  builder.box(
    "base",
    AutoMovieEngineVector3.create(
      AutoMovieArchetypeExerciseBike.FOOTPRINT.width,
      0.06,
      AutoMovieArchetypeExerciseBike.FOOTPRINT.length,
    ),
    AutoMovieEngineVector3.create(0, 0.03, 0),
    { color: "#2c2f33" },
  );
  builder.rod(
    "seatPost",
    AutoMovieArchetypeExerciseBike.TUBE,
    AutoMovieEngineVector3.create(0, 0.06, saddle.z),
    AutoMovieEngineVector3.create(0, saddle.y - 0.03, saddle.z),
    { color: steel },
  );
  builder.rod(
    "stem",
    AutoMovieArchetypeExerciseBike.TUBE,
    AutoMovieEngineVector3.create(0, 0.06, bars.z),
    AutoMovieEngineVector3.create(0, bars.y, bars.z),
    {
      color: steel,
    },
  );
  builder.rod(
    "downTube",
    AutoMovieArchetypeExerciseBike.TUBE,
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeExerciseBike.BRACKET,
      0,
    ),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeExerciseBike.BRACKET,
      bars.z,
    ),
    {
      color: steel,
    },
  );
  builder.box(
    "saddle",
    AutoMovieEngineVector3.create(
      d.saddleWidth,
      0.03,
      AutoMovieArchetypeExerciseBike.SADDLE,
    ),
    AutoMovieEngineVector3.create(0, saddle.y - 0.015, saddle.z),
    {
      color: "#22262b",
    },
  );
  builder.affordance({
    id: "saddle",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        saddle.y,
        saddle.z + AutoMovieArchetypeExerciseBike.SADDLE / 2,
      ),
    ),
    extent: null,
    depth: AutoMovieArchetypeExerciseBike.SADDLE,
    width: d.saddleWidth,
    astride: true,
    // The rider's feet rest on the two pedals the crank carries.
    footrests: { left: "leftPedal", right: "rightPedal" },
  });
  builder.rod(
    "handlebar",
    AutoMovieArchetypeExerciseBike.GRIP / 2,
    AutoMovieEngineVector3.create(-d.handlebarWidth / 2, bars.y, bars.z),
    AutoMovieEngineVector3.create(d.handlebarWidth / 2, bars.y, bars.z),
    {
      color: "#1d1f22",
    },
  );
  for (const [id, sign] of [
    ["leftGrip", 1],
    ["rightGrip", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          sign * (d.handlebarWidth / 2 - 0.06),
          bars.y,
          bars.z,
        ),
      ),
      extent: null,
      grip: "power",
      aperture: AutoMovieArchetypeExerciseBike.GRIP,
      length: 0.12,
    });
  const half: number = AutoMovieArchetypeExerciseBike.STANCE / 2;
  builder.rod(
    "crank-left",
    0.01,
    AutoMovieEngineVector3.create(
      half,
      AutoMovieArchetypeExerciseBike.BRACKET,
      0,
    ),
    AutoMovieEngineVector3.create(
      half,
      AutoMovieArchetypeExerciseBike.BRACKET + d.crank,
      0,
    ),
    { color: "#8a8d91" },
  );
  builder.rod(
    "crank-right",
    0.01,
    AutoMovieEngineVector3.create(
      -half,
      AutoMovieArchetypeExerciseBike.BRACKET,
      0,
    ),
    AutoMovieEngineVector3.create(
      -half,
      AutoMovieArchetypeExerciseBike.BRACKET - d.crank,
      0,
    ),
    { color: "#8a8d91" },
  );
  builder.affordance({
    id: "crank",
    kind: "crank",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        half,
        AutoMovieArchetypeExerciseBike.BRACKET,
        0,
      ),
      AutoMovieEngineVector3.create(1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    radius: d.crank,
    parts: ["crank-left", "crank-right"],
  });
  for (const [id, sign] of [
    ["leftPedal", 1],
    ["rightPedal", -1],
  ] as const) {
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * (half + AutoMovieArchetypeExerciseBike.PEDAL.width / 2),
      AutoMovieArchetypeExerciseBike.BRACKET + sign * d.crank,
      0,
    );
    builder.box(
      `pedal-${sign === 1 ? "left" : "right"}`,
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeExerciseBike.PEDAL.width,
        0.02,
        AutoMovieArchetypeExerciseBike.PEDAL.depth,
      ),
      AutoMovieEngineVector3.create(at.x, at.y - 0.01, at.z),
      {
        color: "#22262b",
      },
    );
    builder.affordance({
      id,
      kind: "pedal",
      frame: AutoMovieArchetypeFrame.upright(at),
      extent: null,
      width: AutoMovieArchetypeExerciseBike.PEDAL.width,
      depth: AutoMovieArchetypeExerciseBike.PEDAL.depth,
      parts: [`pedal-${sign === 1 ? "left" : "right"}`],
      rides: "crank",
    });
  }
  return builder.build(d.mass);
}
