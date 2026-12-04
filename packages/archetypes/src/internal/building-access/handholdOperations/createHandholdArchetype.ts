import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeHandholdData } from "../AutoMovieArchetypeHandholdData";
import { AutoMovieArchetypeHandhold } from "../../../architecture/AutoMovieArchetypeHandhold";

/**
 * A handhold a standing passenger holds in a bus or a train: an upright pole,
 * or a strap hanging from the overhead rail.
 */
export function createHandholdArchetype(
  params: AutoMovieArchetypeHandhold.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHandhold.Affordance,
  AutoMovieArchetypeHandhold.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandhold.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHandhold.Dimension>(
      "handhold",
      AutoMovieArchetypeHandhold.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeHandhold.Kind = params.kind;
  const strap: ICreateStrap = draw.model<AutoMovieArchetypeHandhold.Strap>(
    "strap",
    params.strap,
    AutoMovieArchetypeHandhold.STRAPS[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeHandhold.Dimension, number>> = {
    ...draw.dimensions(
      AutoMovieArchetypeHandhold.BANDS[kind],
      AutoMovieArchetypeHandhold.BANDS,
    ),
    ...strap.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeHandhold.Affordance,
    AutoMovieArchetypeHandhold.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: kind === "pole" ? "steel" : "composite",
    acoustic: kind === "pole" ? "metal" : "plastic",
    id: params.id,
    name:
      strap.name === undefined ? "grab pole" : `hanging strap ${strap.name}`,
    draw,
  });
  const height: number = d.height!;
  const diameter: number = d.diameter!;
  if (kind === "pole") {
    builder.rod(
      "pole",
      diameter / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, height, 0),
      {
        color: "#d9c21a",
        surface: "steel",
      },
    );
    builder.affordance({
      id: "pole",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, height / 2, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: diameter,
      length: height,
    });
  } else {
    const length: number = d.length!;
    const foot: number = height - length;
    builder.rod(
      "rail",
      diameter / 2,
      AutoMovieEngineVector3.create(-ESTIMATES.run / 2, height, 0),
      AutoMovieEngineVector3.create(ESTIMATES.run / 2, height, 0),
      { color: "#b9bec4", surface: "steel" },
    );
    builder.box(
      "strap",
      AutoMovieEngineVector3.create(
        ESTIMATES.tape,
        length - AutoMovieArchetypeHandholdData.LOOP / 2,
        ESTIMATES.tape,
      ),
      AutoMovieEngineVector3.create(
        0,
        (height + foot + AutoMovieArchetypeHandholdData.LOOP / 2) / 2,
        0,
      ),
      { color: "#1d1d1d" },
    );
    builder.affordance({
      id: "rail",
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, height, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: diameter,
      length: ESTIMATES.run,
    });
    builder.affordance({
      id: "strap",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, foot, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "hook",
    });
  }
  return builder.build(d.mass!);
}

interface ICreateStrap {
  name: AutoMovieArchetypeHandhold.Strap | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeHandhold.Dimension, number>>
  >;
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `run`, the overhead rail's length a strap hangs
 * from; `tape`, a strap's tape width and thickness.
 */
const ESTIMATES: Readonly<IEstimates> = {
  run: 0.4,
  tape: 0.02,
};

interface IEstimates {
  run: number;
  tape: number;
}
