import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeTableware } from "../../../props/AutoMovieArchetypeTableware";

/** Build a level ceramic plate, platter or saucer with its base at model Y zero. */
export function createTablewareArchetype(
  params: AutoMovieArchetypeTableware.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTableware.Affordance,
  AutoMovieArchetypeTableware.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTableware.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeTableware.Dimension>(
      "tableware",
      AutoMovieArchetypeTableware.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeTableware.Kind = params.kind;
  const drawn: Partial<
    Record<AutoMovieArchetypeTableware.Dimension, number>
  > = draw.dimensions(
    AutoMovieArchetypeTableware.BANDS[kind],
    AutoMovieArchetypeTableware.BANDS,
  );
  // A round plate or a platter is one of the read models whole: IKEA's, Rosenthal's or Thomas's.
  const model: ICreateModel = draw.model<AutoMovieArchetypeTableware.Model>(
    "model",
    params.model,
    AutoMovieArchetypeTableware.MODELS[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeTableware.Dimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeTableware.Affordance,
    AutoMovieArchetypeTableware.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "ceramic",
    id: params.id,
    name: kind,
    draw,
  });
  const height: number = d.height!;
  const round: boolean = kind !== "platter";
  const length: number = round ? d.diameter! : d.length!;
  const width: number = round ? d.diameter! : d.width!;
  const color: string = "#f2efe8";
  if (round)
    builder.rod(
      "plate",
      length / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, height, 0),
      { color },
    );
  else
    builder.box(
      "plate",
      AutoMovieEngineVector3.create(length, height, width),
      AutoMovieEngineVector3.create(0, height / 2, 0),
      {
        color,
      },
    );

  // The face: the plate's own outline, a regular polygon on a round plate's circle.
  const outline: IAutoMovieVector3[] = round
    ? Array.from(
        { length: AutoMovieArchetypeTableware.OUTLINE },
        (_: unknown, k: number): IAutoMovieVector3 => {
          const angle: number =
            (2 * Math.PI * k) / AutoMovieArchetypeTableware.OUTLINE;
          return AutoMovieEngineVector3.create(
            (length / 2) * Math.cos(angle),
            0,
            (length / 2) * Math.sin(angle),
          );
        },
      )
    : [
        AutoMovieEngineVector3.create(-length / 2, 0, -width / 2),
        AutoMovieEngineVector3.create(length / 2, 0, -width / 2),
        AutoMovieEngineVector3.create(length / 2, 0, width / 2),
        AutoMovieEngineVector3.create(-length / 2, 0, width / 2),
      ];
  builder.affordance({
    id: "top",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, 0),
    ),
    extent: outline,
  });

  // The edge at each end of X, pinched across the plate's height from above.
  for (const [id, sign] of [
    ["leftRim", 1],
    ["rightRim", -1],
  ] as const)
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create((sign * length) / 2, height / 2, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, sign),
      ),
      extent: null,
      grip: "precision",
      aperture: height,
    });
  builder.affordance({
    id: "underside",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, -1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: length,
    depth: width,
  });
  return builder.build(d.mass!);
}

interface ICreateModel {
  name: AutoMovieArchetypeTableware.Model | undefined;
  figures: AutoMovieArchetypeTableware.Figures;
}
