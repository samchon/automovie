import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeCanoePaddleData } from "./AutoMovieArchetypeCanoePaddleData";

import { drawPaddleBlade } from "./drawPaddleBlade";
import { gripPaddleBlade } from "./gripPaddleBlade";
import { tipPaddleBlade } from "./tipPaddleBlade";

import { AutoMovieArchetypeCanoePaddle } from "../../vehicles/AutoMovieArchetypeCanoePaddle";

/** Build a single-blade wooden canoe paddle with a transverse T-grip. */
export function createCanoePaddleArchetype(
  params: AutoMovieArchetypeCanoePaddle.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCanoePaddle.Affordance,
  AutoMovieArchetypeCanoePaddle.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCanoePaddle.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "canoePaddle",
      AutoMovieArchetypeCanoePaddle.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeCanoePaddle.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeCanoePaddle.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCanoePaddle.Affordance,
    AutoMovieArchetypeCanoePaddle.Dimension
  > = new AutoMovieArchetypeBuilder({
    name: "canoe paddle",
    material: "wood",
    id: params.id,
    draw,
  });
  const half: number = d.length / 2;
  const shoulder: number = -half + d.bladeLength;
  const diameter: number = 0.031;
  const top: number = half - 0.017;
  const handleSpan: number = 0.11;
  const wood: string = "#b7854d";
  builder.rod(
    "shaft",
    diameter / 2,
    AutoMovieArchetypeCanoePaddleData.v(shoulder, 0, 0),
    AutoMovieArchetypeCanoePaddleData.v(top, 0, 0),
    {
      color: wood,
    },
  );
  builder.rod(
    "top-grip",
    0.017,
    AutoMovieArchetypeCanoePaddleData.v(top, 0, -handleSpan / 2),
    AutoMovieArchetypeCanoePaddleData.v(top, 0, handleSpan / 2),
    {
      color: "#5d3c25",
    },
  );
  drawPaddleBlade(
    builder,
    "blade",
    shoulder,
    -1,
    d.bladeLength,
    d.bladeWidth,
    0.003,
    wood,
  );
  gripPaddleBlade(
    builder,
    "shaftGrip",
    AutoMovieArchetypeCanoePaddleData.v(shoulder + 0.24, 0, 0),
    AutoMovieArchetypeCanoePaddleData.v(1, 0, 0),
    diameter,
    0.14,
  );
  gripPaddleBlade(
    builder,
    "topGrip",
    AutoMovieArchetypeCanoePaddleData.v(top, 0, 0),
    AutoMovieArchetypeCanoePaddleData.v(0, 0, 1),
    0.034,
    handleSpan,
    AutoMovieArchetypeCanoePaddleData.v(1, 0, 0),
  );
  tipPaddleBlade(builder, "bladeTip", -half, -1, d.bladeWidth);
  return builder.build(d.mass);
}
