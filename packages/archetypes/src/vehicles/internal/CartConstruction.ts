import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeCart } from "../AutoMovieArchetypeCart";
import { CartFit } from "./CartFit";
import { CartRecipe } from "./CartRecipe";

/*
 * Assemble a land carrier from the historical catalogue.
 *
 * The per-form callback records the supports and geometry after the legacy draw
 * session resolves measured dimensions.
 * Parameter kind: The fixed operating form.
 * Parameter build: The form's measured geometry and contact builder.
 * Parameter fit: Optional preparation of the drawn measurements.
 * Parameter params: The carrier's authored options.
 * Parameter seed: Uses the original named draw session to resolve omitted settings.
 * Returns: The digital model and its authored contact frames.
 * For inputs the selected catalogue profile
 * cannot use.
 */
export function CartConstruction(
  kind: AutoMovieArchetypeCart.Kind,
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed: number | undefined,
  build: CartConstruction.Build,
  fit?: typeof CartFit.harness,
): AutoMovieArchetype<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCart.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCart.Dimension>(
      "cart",
      CartRecipe.UNITS,
      seed,
      params,
    );
  // One read model of the kind, among those made for the horse when its height is fixed, then its castors or its shafts, their figures recorded first; the kind's bands and the model's own ranges draw what they leave.
  const model: ICartConstructionModel =
    draw.model<AutoMovieArchetypeCart.Model>(
      "model",
      params.model,
      params.model === undefined
        ? CartFit.models(AutoMovieArchetypeCart.MODELS.figures[kind], { ...params, kind })
        : AutoMovieArchetypeCart.MODELS.figures[kind],
    );
  draw.model<AutoMovieArchetypeCart.Castor>(
    "castor",
    params.castor,
    AutoMovieArchetypeCart.MODELS.castors[kind],
  );
  draw.model<AutoMovieArchetypeCart.Shaft>(
    "shaft",
    params.shaft,
    model.name === undefined ? undefined : AutoMovieArchetypeCart.MODELS.shafts[model.name],
  );
  draw.dimensions(
    {
      ...AutoMovieArchetypeCart.BANDS[kind],
      ...(model.name === undefined ? {} : AutoMovieArchetypeCart.MODELS.ranges[model.name]),
    },
    AutoMovieArchetypeCart.BANDS,
  );
  fit?.(draw);
  const d: Partial<Record<AutoMovieArchetypeCart.Dimension, number>> = {
    ...draw.values,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: kind === "trolley" || kind === "wheelbarrow" ? "metal" : "wood",
    id: params.id,
    name: CartRecipe.NAMES[kind],
    draw,
  });
  build(builder, d);
  return builder.build(d.mass!, CartRecipe.RESTS[kind]);
}

/*
 * Shared builder signature for canonical land carrier producers.
 */
export namespace CartConstruction {
  /*
   * Adds one carrier form's model-space geometry and contacts.
   */
  export type Build = (
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCart.Affordance,
      AutoMovieArchetypeCart.Dimension
    >,
    dimensions: Readonly<
      Partial<Record<AutoMovieArchetypeCart.Dimension, number>>
    >,
  ) => void;
}

interface ICartConstructionModel {
  name: AutoMovieArchetypeCart.Model | undefined;
  figures: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>;
}
