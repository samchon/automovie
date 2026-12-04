import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeSled } from "../../../gym/AutoMovieArchetypeSled";

/**
 * A push sled: a weighted base on the floor with two upright poles a pusher
 * leans into.
 */
export function createSledArchetype(
  params: AutoMovieArchetypeSled.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeSled.Affordance,
  AutoMovieArchetypeSled.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSled.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSled.Dimension>(
      "sled",
      AutoMovieArchetypeSled.UNITS,
      seed,
      params,
    );
  const model: ICreateModel = draw.model<AutoMovieArchetypeSled.Model>(
    "model",
    params.model,
    AutoMovieArchetypeSled.MODELS,
  );
  const d: Partial<Record<AutoMovieArchetypeSled.Dimension, number>> = {
    ...draw.dimensions(AutoMovieArchetypeSled.BANDS),
    ...model.figures,
  };
  const width: number = d.width!;
  const length: number = d.length!;
  const height: number = d.height!;
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeSled.Affordance,
    AutoMovieArchetypeSled.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "steel",
    id: params.id,
    name: `push sled ${model.name}`,
    draw,
  });
  builder.box(
    "base",
    AutoMovieEngineVector3.create(width, AutoMovieArchetypeSled.BASE, length),
    AutoMovieEngineVector3.create(
      0,
      AutoMovieArchetypeSled.BASE / 2,
      length / 2,
    ),
    {
      color: "#2c2f33",
      density: 3,
    },
  );
  for (const [id, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    const x: number = (sign * d.spacing!) / 2;
    builder.rod(
      `${id}Pole`,
      AutoMovieArchetypeSled.POLE / 2,
      AutoMovieEngineVector3.create(
        x,
        AutoMovieArchetypeSled.BASE,
        AutoMovieArchetypeSled.POLE,
      ),
      AutoMovieEngineVector3.create(x, height, AutoMovieArchetypeSled.POLE),
      {
        color: "#8a8d91",
      },
    );
    builder.affordance({
      id,
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          x,
          height - AutoMovieArchetypeSled.HAND,
          AutoMovieArchetypeSled.POLE,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: AutoMovieArchetypeSled.POLE,
      length: AutoMovieArchetypeSled.HAND,
    });
  }
  builder.affordance({
    id: "deck",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeSled.BASE,
        length / 2,
      ),
    ),
    extent: null,
    width,
    depth: length,
  });
  return builder.build(d.mass!);
}

interface ICreateModel {
  name: AutoMovieArchetypeSled.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeSled.Dimension, number>>
  >;
}
