import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import { AutoMovieArchetypeBench } from "../../gym/AutoMovieArchetypeBench";

/**
 * A flat weight bench: a padded top on four legs, lain on for a press or sat
 * on.
 */
export function createBenchArchetype(
  params: AutoMovieArchetypeBench.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBench.Affordance,
  AutoMovieArchetypeBench.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBench.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBench.Dimension>(
      "bench",
      AutoMovieArchetypeBench.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeBench.Kind = params.kind ?? "flat";
  const d: Partial<Record<AutoMovieArchetypeBench.Dimension, number>> =
    draw.dimensions(
      AutoMovieArchetypeBench.BANDS[kind],
      AutoMovieArchetypeBench.BANDS,
    );
  const length: number = d.length!;
  const width: number = d.width!;
  const height: number = d.height!;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBench.Affordance,
    AutoMovieArchetypeBench.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "soft",
    id: params.id,
    name: "weight bench",
    draw,
  });
  builder.box(
    "pad",
    AutoMovieEngineVector3.create(width, AutoMovieArchetypeBench.PAD, length),
    AutoMovieEngineVector3.create(
      0,
      height - AutoMovieArchetypeBench.PAD / 2,
      0,
    ),
    { color: "#2c2f33" },
  );
  for (const x of [1, -1] as const)
    for (const z of [1, -1] as const)
      builder.rod(
        `leg-${x === 1 ? "left" : "right"}-${z === 1 ? "front" : "back"}`,
        AutoMovieArchetypeBench.LEG,
        AutoMovieEngineVector3.create(
          x * (width / 2 - AutoMovieArchetypeBench.LEG),
          0,
          z * (length / 2 - AutoMovieArchetypeBench.INSET),
        ),
        AutoMovieEngineVector3.create(
          x * (width / 2 - AutoMovieArchetypeBench.LEG),
          height - AutoMovieArchetypeBench.PAD,
          z * (length / 2 - AutoMovieArchetypeBench.INSET),
        ),
        { color: "#b8bcc2" },
      );
  builder.affordance({
    id: "surface",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: null,
    width,
    depth: length,
  });
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        height,
        length / 2 - AutoMovieArchetypeBench.SEAT / 2,
      ),
    ),
    extent: null,
    depth: AutoMovieArchetypeBench.SEAT,
    width,
  });
  builder.affordance({
    id: "edge",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(width / 2, height, 0),
    ),
    extent: null,
    depth: length,
  });
  return builder.build(d.mass!);
}
