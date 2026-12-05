import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeKayakPaddleData } from "./AutoMovieArchetypeKayakPaddleData";

import { drawPaddleBlade } from "./drawPaddleBlade";
import { gripPaddleBlade } from "./gripPaddleBlade";
import { tipPaddleBlade } from "./tipPaddleBlade";

import { AutoMovieArchetypeKayakPaddle } from "../../vehicles/AutoMovieArchetypeKayakPaddle";

/** Build a straight kayak paddle with two non-feathered blades. */
export function createKayakPaddleArchetype(
  params: AutoMovieArchetypeKayakPaddle.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeKayakPaddle.Affordance,
  AutoMovieArchetypeKayakPaddle.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeKayakPaddle.Dimension> =
    new AutoMovieArchetypeDrawSession(
      "kayakPaddle",
      AutoMovieArchetypeKayakPaddle.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypeKayakPaddle.Dimension, number> =
    draw.dimensions(AutoMovieArchetypeKayakPaddle.BANDS);
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeKayakPaddle.Affordance,
    AutoMovieArchetypeKayakPaddle.Dimension
  > = new AutoMovieArchetypeBuilder({
    name: "kayak paddle",
    material: "composite",
    acoustic: "plastic",
    id: params.id,
    draw,
  });
  const half: number = d.length / 2;
  const shoulder: number = half - d.bladeLength;

  // The shaft's 29 mm diameter is authored.
  const diameter: number = 0.029;
  builder.rod(
    "shaft",
    diameter / 2,
    AutoMovieArchetypeKayakPaddleData.v(-shoulder, 0, 0),
    AutoMovieArchetypeKayakPaddleData.v(shoulder, 0, 0),
    {
      color: "#353b40",
    },
  );
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    drawPaddleBlade(
      builder,
      `${side}-blade`,
      sign * shoulder,
      sign,
      d.bladeLength,
      d.bladeWidth,
      0.011,
      "#e3af2b",
    );
    gripPaddleBlade(
      builder,
      `${side}Grip`,
      AutoMovieArchetypeKayakPaddleData.v(sign * 0.27, 0, 0),
      AutoMovieArchetypeKayakPaddleData.v(-sign, 0, 0),
      diameter,
      0.15,
    );
    tipPaddleBlade(builder, `${side}Tip`, sign * half, sign, d.bladeWidth);
  }
  return builder.build(d.mass);
}
