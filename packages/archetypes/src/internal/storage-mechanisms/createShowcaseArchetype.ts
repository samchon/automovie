import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { SHOWCASE_MODELS } from "./SHOWCASE_MODELS";
import { SHOWCASE_UNITS } from "./SHOWCASE_UNITS";
import { AutoMovieArchetypeShowcase } from "../../furniture/AutoMovieArchetypeShowcase";

/** Build a closed display-case model from a Full Vision catalogue entry. */
export function createShowcaseArchetype(
  params: AutoMovieArchetypeShowcase.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShowcase.Affordance,
  AutoMovieArchetypeShowcase.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeShowcase.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeShowcase.Dimension>(
      "showcase",
      SHOWCASE_UNITS,
      seed,
    );
  const model: ICreateShowcaseModel =
    draw.model<AutoMovieArchetypeShowcase.Model>(
      "model",
      params.model,
      SHOWCASE_MODELS,
    );
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeShowcase.Affordance,
    AutoMovieArchetypeShowcase.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "glass",
    id: params.id,
    name: `glass showcase ${model.name}`,
    draw,
  });
  const length: number = model.figures.length!;
  builder.box(
    "case",
    AutoMovieEngineVector3.create(length, CASE.height, CASE.depth),
    AutoMovieEngineVector3.create(0, CASE.height / 2, 0),
    {
      color: "#d9e4e8",
    },
  );
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, CASE.height, 0),
    ),
    extent: null,
    width: length,
    depth: CASE.depth,
  });
  builder.affordance({
    id: "edge",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, CASE.height, CASE.depth / 2),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length,
  });
  return builder.build(model.figures.mass!);
}

/**
 * A Full Vision showcase's depth and height, metres, the same for both models:
 * the sheet's "20" deep x 38" high".
 */
const CASE: Readonly<ICase> = {
  depth: 20 * AutoMovieArchetypeUnits.INCH,
  height: 38 * AutoMovieArchetypeUnits.INCH,
};

interface ICreateShowcaseModel {
  name: AutoMovieArchetypeShowcase.Model | undefined;
  figures: Readonly<
    Partial<Record<AutoMovieArchetypeShowcase.Dimension, number>>
  >;
}

interface ICase {
  depth: number;
  height: number;
}
