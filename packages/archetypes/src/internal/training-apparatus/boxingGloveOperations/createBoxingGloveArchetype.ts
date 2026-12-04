import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeBoxingGlove } from "../../../gym/AutoMovieArchetypeBoxingGlove";

/**
 * A boxing glove, lying on its palm with the fist toward `+Z` and the cuff back
 * along `-Z`.
 */
export function createBoxingGloveArchetype(
  params: AutoMovieArchetypeBoxingGlove.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBoxingGlove.Affordance,
  AutoMovieArchetypeBoxingGlove.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoxingGlove.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoxingGlove.Dimension>(
      "boxingGlove",
      AutoMovieArchetypeBoxingGlove.UNITS,
      seed,
      params,
    );
  const weight: ICreateWeight =
    draw.model<AutoMovieArchetypeBoxingGlove.Weight>(
      "weight",
      params.weight,
      AutoMovieArchetypeBoxingGlove.WEIGHTS,
    );
  const d: Record<AutoMovieArchetypeBoxingGlove.Dimension, number> = {
    ...draw.dimensions(AutoMovieArchetypeBoxingGlove.BANDS),
    mass: weight.figures.mass!,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBoxingGlove.Affordance,
    AutoMovieArchetypeBoxingGlove.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "soft",
    id: params.id,
    name: `boxing glove ${weight.name}`,
    draw,
  });
  builder.box(
    "fist",
    AutoMovieEngineVector3.create(d.width, d.height, d.length),
    AutoMovieEngineVector3.create(0, d.height / 2, d.length / 2),
    {
      color: "#b3262d",
    },
  );
  builder.box(
    "cuff",
    AutoMovieEngineVector3.create(
      d.width * AutoMovieArchetypeBoxingGlove.CUFF,
      d.height * AutoMovieArchetypeBoxingGlove.CUFF,
      d.cuff,
    ),
    AutoMovieEngineVector3.create(
      0,
      (d.height * AutoMovieArchetypeBoxingGlove.CUFF) / 2,
      -d.cuff / 2,
    ),
    { color: "#b3262d" },
  );
  builder.affordance({
    id: "wear",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, d.height / 2, d.length / 2),
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
  });
  builder.affordance({
    id: "face",
    kind: "surface",
    direction: "normal",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, d.height / 2, d.length),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    width: d.width,
    depth: d.height,
  });
  return builder.build(d.mass);
}

interface ICreateWeight {
  name: AutoMovieArchetypeBoxingGlove.Weight | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeBoxingGlove.Dimension, number>>
  >;
}
