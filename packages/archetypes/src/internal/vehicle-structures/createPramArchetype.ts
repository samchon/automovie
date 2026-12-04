import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypePram } from "../../vehicles/AutoMovieArchetypePram";

/**
 * A pram (a baby carriage): a bassinet on a four-wheeled chassis, pushed by a
 * bar at its back.
 */
export function createPramArchetype(
  params: AutoMovieArchetypePram.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypePram.Affordance,
  AutoMovieArchetypePram.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePram.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypePram.Dimension>(
      "pram",
      AutoMovieArchetypePram.UNITS,
      seed,
      params,
    );
  const d: Record<AutoMovieArchetypePram.Dimension, number> = draw.dimensions(
    AutoMovieArchetypePram.BANDS,
  );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypePram.Affordance,
    AutoMovieArchetypePram.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: "pram",
    draw,
  });
  const wheel: number = AutoMovieArchetypePram.WHEEL.rear;
  const hx: number = d.width / 2;
  const hz: number = (d.length - AutoMovieArchetypePram.REACH) / 2;
  for (const [id, x, z, radius] of [
    ["frontLeftWheel", hx, hz, AutoMovieArchetypePram.WHEEL.front],
    ["frontRightWheel", -hx, hz, AutoMovieArchetypePram.WHEEL.front],
    ["backLeftWheel", hx, -hz, AutoMovieArchetypePram.WHEEL.rear],
    ["backRightWheel", -hx, -hz, AutoMovieArchetypePram.WHEEL.rear],
  ] as const)
    builder.rod(
      id,
      radius,
      AutoMovieEngineVector3.create(x - 0.015, radius, z),
      AutoMovieEngineVector3.create(x + 0.015, radius, z),
      {
        color: "#1d1f22",
      },
    );
  const floor: number = 2 * wheel + AutoMovieArchetypePram.CLEARANCE;
  builder.box(
    "bassinet",
    AutoMovieEngineVector3.create(
      d.width - 0.06,
      AutoMovieArchetypePram.DEPTH,
      2 * hz,
    ),
    AutoMovieEngineVector3.create(
      0,
      floor + AutoMovieArchetypePram.DEPTH / 2,
      0,
    ),
    {
      color: "#3a4a6b",
    },
  );
  // The push rods from the bassinet's back up and back to the bar.
  const back: number = -hz - AutoMovieArchetypePram.REACH;
  for (const [id, x] of [
    ["leftPushRod", hx - 0.05],
    ["rightPushRod", -hx + 0.05],
  ] as const)
    builder.rod(
      id,
      AutoMovieArchetypePram.GRIP / 2,
      AutoMovieEngineVector3.create(
        x,
        floor + AutoMovieArchetypePram.DEPTH,
        -hz,
      ),
      AutoMovieEngineVector3.create(x, d.handleHeight, back),
      {
        color: "#8a8d91",
      },
    );
  builder.rod(
    "bar",
    AutoMovieArchetypePram.GRIP / 2,
    AutoMovieEngineVector3.create(-hx + 0.05, d.handleHeight, back),
    AutoMovieEngineVector3.create(hx - 0.05, d.handleHeight, back),
    {
      color: "#2c2f33",
    },
  );
  builder.affordance({
    id: "handle",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, d.handleHeight, back),
    ),
    extent: null,
    grip: "power",
    aperture: AutoMovieArchetypePram.GRIP,
    length: d.width - 0.1,
  });
  builder.affordance({
    id: "bassinet",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        floor + AutoMovieArchetypePram.FLOOR,
        0,
      ),
    ),
    extent: null,
    width: d.width - 0.1,
    depth: 2 * hz - 0.04,
  });
  return builder.build(d.mass);
}
