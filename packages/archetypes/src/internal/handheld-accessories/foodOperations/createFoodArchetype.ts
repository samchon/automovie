import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeFood } from "../../../props/AutoMovieArchetypeFood";

/**
 * Food a hand takes to the mouth: a loaf of bread, an apple or a chicken
 * drumstick.
 */
export function createFoodArchetype(
  params: AutoMovieArchetypeFood.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeFood.Affordance,
  AutoMovieArchetypeFood.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeFood.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeFood.Dimension>(
      "food",
      AutoMovieArchetypeFood.UNITS,
      seed,
      params,
    );
  const kind: AutoMovieArchetypeFood.Kind = params.kind;
  const drawn: Partial<Record<AutoMovieArchetypeFood.Dimension, number>> =
    draw.dimensions(
      AutoMovieArchetypeFood.BANDS[kind],
      AutoMovieArchetypeFood.BANDS,
    );
  // An apple is one of USDA's four portion sizes whole.
  const model: ICreateModel = draw.model<AutoMovieArchetypeFood.Model>(
    "model",
    params.model,
    AutoMovieArchetypeFood.MODELS[kind],
  );
  const d: Partial<Record<AutoMovieArchetypeFood.Dimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeFood.Affordance,
    AutoMovieArchetypeFood.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "food",
    id: params.id,
    name: NAMES[kind],
    draw,
  });

  if (kind === "bread") {
    // Two halves meeting at the middle: the -X one held, the +X one drawn away on the tear.
    const length: number = d.length!;
    const width: number = d.width!;
    const height: number = d.height!;
    const color: string = "#c98f4e";
    for (const [part, sign] of [
      ["half", -1],
      ["torn", 1],
    ] as const)
      builder.box(
        part,
        AutoMovieEngineVector3.create(length / 2, height, width),
        AutoMovieEngineVector3.create((sign * length) / 4, height / 2, 0),
        { color },
      );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, height / 2, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: height,
    });
    builder.affordance({
      id: "hold",
      kind: "handle",
      symmetry: "half",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-length / 4, height / 2, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: height,
    });
    builder.affordance({
      id: "tear",
      kind: "slider",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(length / 4, height / 2, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: height,
      travel: AutoMovieArchetypeFood.TEAR,
      parts: ["torn"],
    });
    builder.affordance({
      id: "bite",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-length / 2, height / 2, 0),
        AutoMovieEngineVector3.create(-1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  if (kind === "drumstick") {
    // The meat toward -X lying on the floor, the bare knuckle on its axis toward +X.
    const length: number = d.length!;
    const r: number = d.diameter! / 2;
    const knuckle: number = AutoMovieArchetypeFood.KNUCKLE.length;
    const joint: number = length / 2 - knuckle;
    builder.rod(
      "meat",
      r,
      AutoMovieEngineVector3.create(-length / 2, r, 0),
      AutoMovieEngineVector3.create(joint, r, 0),
      {
        color: "#b5703a",
      },
    );
    builder.rod(
      "knuckle",
      AutoMovieArchetypeFood.KNUCKLE.diameter / 2,
      AutoMovieEngineVector3.create(joint, r, 0),
      AutoMovieEngineVector3.create(length / 2, r, 0),
      { color: "#ece3d0" },
    );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(joint + knuckle / 2, r, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "power",
      aperture: AutoMovieArchetypeFood.KNUCKLE.diameter,
      length: knuckle,
    });
    builder.affordance({
      id: "bite",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(-length / 2, r, 0),
        AutoMovieEngineVector3.create(-1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  // An apple: one ball standing on its base, its stalk up.
  const r: number = d.diameter! / 2;
  builder.ball("flesh", r, AutoMovieEngineVector3.create(0, r, 0), {
    color: "#b8322a",
  });
  builder.rod(
    "stalk",
    AutoMovieArchetypeFood.STALK.radius,
    AutoMovieEngineVector3.create(0, 2 * r, 0),
    AutoMovieEngineVector3.create(
      0,
      2 * r + AutoMovieArchetypeFood.STALK.length,
      0,
    ),
    { color: "#5a3d22", density: 0.5 },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, r, 0),
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * r,
  });
  builder.affordance({
    id: "bite",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, r, r),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  return builder.build(d.mass!);
}

interface ICreateModel {
  name: AutoMovieArchetypeFood.Model | undefined;
  figures: AutoMovieArchetypeFood.Figures;
}

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeFood.Kind, string>> = {
  bread: "loaf of bread",
  apple: "apple",
  drumstick: "drumstick",
};
