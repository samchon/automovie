import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { withReference } from "../authored-measures/withReference";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { CART_DRESS } from "../vehicle-detail/CART_DRESS";
import { CART_BANDS } from "./CART_BANDS";
import { CART_COLORS } from "./CART_COLORS";
import { CART_LIMITS } from "./CART_LIMITS";
import { CART_UNITS } from "./CART_UNITS";
import type { ICartDesign } from "./ICartDesign";
import { paintSlots } from "./paintSlots";

/**
 * A carrier joined from the forms it is made of.
 *
 * Along the way of any of them each wheel rolls on its radius, and a castor turns
 * its wheel behind the pin.
 */
export function declareCart(
  design: ICartDesign,
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCart.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const { kind, build, limits, reference, catalogue } = design;
  const { forms, constraints, laws, figures } = build;
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension> = {
    type: "model",
    id: params.id ?? "cart",
    location: params.location,
    name: design.name,
    draw: withReference<AutoMovieArchetypeCart.Dimension>(
      {
        family: "cart",
        units: CART_UNITS,
        seed,
        fixed: { ...params, ...figures },
        limits: { ...limits, ...build.limits },
        constraints,
        ...(laws === undefined ? {} : { laws }),
        choices: {
          kind: {
            value: kind,
            options: {
              ...(kind === "own"
                ? {}
                : Object.fromEntries(
                    (
                      Object.keys(CART_LIMITS) as AutoMovieArchetypeCart.Kind[]
                    )
                      .filter((other) => other !== kind)
                      .map((other) => [
                        other,
                        {
                          bands: CART_BANDS[other],
                          limits: CART_LIMITS[other],
                        },
                      ]),
                  )),
              [kind]: catalogue,
            },
          },
        },
      },
      reference,
    ),
    parts: paintSlots(
      forms.flatMap((form) => form.parts),
      { ...CART_COLORS, ...params.colors },
    ),
    fits: forms.flatMap((form) => form.fits ?? []),
    connections: forms.flatMap((form) => form.connections ?? []),
    joints: forms.flatMap((form) => form.joints ?? []),
    rig: {
      couplings: forms.flatMap((form) => form.couplings ?? []),
      symmetries: sidesAlike(
        forms.flatMap((form) => form.pairs ?? []),
        "x",
        forms.flatMap((form) => form.opposed ?? []).map((of) => ({ of })),
      ),
    },
    sites: touching(forms.flatMap((form) => form.sites ?? [])),
    repeats: forms.flatMap((form) => form.repeats ?? []),
    relations: forms.flatMap((form) => form.relations ?? []),
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: design.acoustic,
      ...design.rests,
    },
  };
  return dressModel(model, params.detail, CART_DRESS);
}
