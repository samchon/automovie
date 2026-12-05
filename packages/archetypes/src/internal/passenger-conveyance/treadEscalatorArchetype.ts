import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeEscalatorData } from "./AutoMovieArchetypeEscalatorData";

import type { AutoMovieArchetypeEscalator } from "../../architecture/AutoMovieArchetypeEscalator";

/**
 * One moving step as its own rigid model: a tread one pitch deep whose `tread`
 * surface lies at its local origin, the point `station` places, with the
 * handrail grip point above it on each side.
 */
export function treadEscalatorArchetype(
  escalator: Pick<AutoMovieArchetype<AutoMovieArchetypeEscalator.Affordance, AutoMovieArchetypeEscalator.Dimension>, "dimensions">,
): AutoMovieArchetype<AutoMovieArchetypeEscalator.TreadAffordance, AutoMovieArchetypeEscalator.TreadDimension> {
  const width: number = escalator.dimensions.width!;
  const handrail: number = escalator.dimensions.handrail!;
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeEscalator.TreadDimension> =
    new AutoMovieArchetypeDrawSession(
      "escalatorTread",
      { width: "m", depth: "m", mass: "kg" },
      undefined,
      {},
    );
  draw.derive("width", width);
  draw.derive("depth", AutoMovieArchetypeEscalatorData.PITCH);
  draw.derive("mass", 15);
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeEscalator.TreadAffordance, AutoMovieArchetypeEscalator.TreadDimension> =
    new AutoMovieArchetypeBuilder({
      name: "escalator tread",
      material: "aluminium",
      draw,
    });
  builder.box(
    "tread",
    AutoMovieEngineVector3.create(
      width,
      AutoMovieArchetypeEscalatorData.PLATE,
      AutoMovieArchetypeEscalatorData.PITCH,
    ),
    AutoMovieEngineVector3.create(
      0,
      -AutoMovieArchetypeEscalatorData.PLATE / 2,
      0,
    ),
    { color: "#3a3f46" },
  );
  builder.affordance({
    id: "tread",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, 0, 0),
    ),
    extent: null,
    width,
    depth: AutoMovieArchetypeEscalatorData.PITCH,
  });

  // The handrails run at the step band's speed (EN 115-1), so the grip
  // point above a tread keeps its offset from it.
  for (const side of [-1, 1] as const)
    builder.affordance({
      id: side < 0 ? "rightRail" : "leftRail",
      kind: "handle",
      symmetry: "round",
      grip: "power",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          side * (width / 2 + AutoMovieArchetypeEscalatorData.RAIL_OFFSET),
          handrail,
          0,
        ),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      length: AutoMovieArchetypeEscalatorData.PITCH,
      aperture: 0.08,
    });
  return builder.build(15);
}
