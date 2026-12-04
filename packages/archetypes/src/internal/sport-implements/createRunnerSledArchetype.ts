import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeRunnerSled } from "../../sport/AutoMovieArchetypeRunnerSled";

/**
 * A steel-runner sled: a birch deck on two runners, with a steering bar ahead
 * of the deck where the runners curl up.
 */
export function createRunnerSledArchetype(
  params: AutoMovieArchetypeRunnerSled.IParams = {},
  seed?: number,
): AutoMovieArchetype<AutoMovieArchetypeRunnerSled.Affordance, AutoMovieArchetypeRunnerSled.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeRunnerSled.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeRunnerSled.Dimension>("runnerSled", AutoMovieArchetypeRunnerSled.UNITS, seed);
  const model: AutoMovieArchetypeDrawSession.IModel<AutoMovieArchetypeRunnerSled.Model, AutoMovieArchetypeRunnerSled.Dimension> =
    draw.model<AutoMovieArchetypeRunnerSled.Model>("model", params.model, AutoMovieArchetypeRunnerSled.MODELS);
  const length: number = model.figures.length!;
  const width: number = model.figures.width!;
  const height: number = model.figures.height!;
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeRunnerSled.Affordance, AutoMovieArchetypeRunnerSled.Dimension> =
    new AutoMovieArchetypeBuilder({
      material: "wood",
      id: params.id,
      name: `runner sled ${model.name}`,
      draw,
    });
  const rear: number = -length / 2;
  const front: number = length / 2 - AutoMovieArchetypeRunnerSled.NOSE;
  const gauge: number = width / 2 - AutoMovieArchetypeRunnerSled.INSET;
  const underside: number = height - AutoMovieArchetypeRunnerSled.DECK;
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = sign * gauge;
    builder.box(
      `${side}Runner`,
      AutoMovieEngineVector3.create(AutoMovieArchetypeRunnerSled.RUNNER, AutoMovieArchetypeRunnerSled.RUNNER_HEIGHT, front - rear),
      AutoMovieEngineVector3.create(x, AutoMovieArchetypeRunnerSled.RUNNER_HEIGHT / 2, (front + rear) / 2),
      { color: "#b3261e", surface: "steel" },
    );
    builder.rod(
      `${side}Curl`,
      AutoMovieArchetypeRunnerSled.RUNNER / 2,
      AutoMovieEngineVector3.create(x, AutoMovieArchetypeRunnerSled.RUNNER_HEIGHT / 2, front),
      AutoMovieEngineVector3.create(x, underside, length / 2),
      { color: "#b3261e" },
    );
    for (const share of [0.15, 0.5, 0.85])
      builder.box(
        `${side}Knee${Math.round(share * 100)}`,
        AutoMovieEngineVector3.create(
          AutoMovieArchetypeRunnerSled.RUNNER,
          underside - AutoMovieArchetypeRunnerSled.RUNNER_HEIGHT,
          AutoMovieArchetypeRunnerSled.KNEE,
        ),
        AutoMovieEngineVector3.create(
          x,
          (AutoMovieArchetypeRunnerSled.RUNNER_HEIGHT + underside) / 2,
          rear + share * (front - rear),
        ),
        { color: "#b3261e" },
      );
  }
  builder.box(
    "deck",
    AutoMovieEngineVector3.create(width, AutoMovieArchetypeRunnerSled.DECK, front - rear),
    AutoMovieEngineVector3.create(
      0,
      underside + AutoMovieArchetypeRunnerSled.DECK / 2,
      (front + rear) / 2,
    ),
    { color: "#d8b98a", surface: "wood" },
  );
  builder.box(
    "steeringBar",
    AutoMovieEngineVector3.create(width, AutoMovieArchetypeRunnerSled.DECK, AutoMovieArchetypeRunnerSled.BAR),
    AutoMovieEngineVector3.create(
      0,
      underside + AutoMovieArchetypeRunnerSled.DECK / 2,
      length / 2 - AutoMovieArchetypeRunnerSled.BAR / 2,
    ),
    { color: "#d8b98a", surface: "wood" },
  );
  builder.affordance({
    id: "deck",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, (front + rear) / 2),
    ),
    extent: null,
    width,
    depth: front - rear,
  });
  for (const [id, sign] of [
    ["leftRail", 1],
    ["rightRail", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          (sign * width) / 2,
          height,
          rear + AutoMovieArchetypeRunnerSled.SEAT,
        ),
      ),
      extent: null,
    });
  return builder.build(model.figures.mass!);
}
