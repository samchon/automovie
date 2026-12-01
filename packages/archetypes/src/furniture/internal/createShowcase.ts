import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShowcase } from "../AutoMovieArchetypeShowcase";
import { ShowcaseRecipe } from "./ShowcaseRecipe";

/*
 * A glass showcase counter: a case with a glass top and front, shown to the
 * customer at `+Z` and served from the clerk's side at `-Z`.
 *
 * The case stands on the floor centred on the origin, its length along `X`. It
 * is one of the maker's two showcases read, whole: the model given, or one
 * drawn from the seed. `top` is the glass top, leaned on or set on; `edge` is
 * its customer-side edge, where hands and forearms rest.
 * Parameter params: The model, if the author fixes it.
 * Parameter seed: The seed that draws the model when it is not given; absent, the
 * first.
 * Returns: The showcase.
 * For a model the maker's sheet does not
 * list.
 */
export function createShowcase(
  params: AutoMovieArchetypeShowcase.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeShowcase.Affordance,
  AutoMovieArchetypeShowcase.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeShowcase.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeShowcase.Dimension>(
      "showcase",
      ShowcaseRecipe.UNITS,
      seed,
    );
  const model: ICreateShowcaseModel =
    draw.model<AutoMovieArchetypeShowcase.Model>(
      "model",
      params.model,
      ShowcaseRecipe.MODELS,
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

/*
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
