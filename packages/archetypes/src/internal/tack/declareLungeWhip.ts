import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeLungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { touching } from "../contact-surfaces/touching";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { dressModel } from "../detail-forms/dressModel";
import { cordOf } from "../yielding-parts/cordOf";
import { LUNGE_WHIP_BUILD } from "./LUNGE_WHIP_BUILD";
import { LUNGE_WHIP_COLORS } from "./LUNGE_WHIP_COLORS";
import { TACK_DRESSES } from "./TACK_DRESSES";

/**
 * A handle up from the butt, the long stock that carries on from it, and the lash
 * with its popper, folded back beside the stock's end as a handler gathers it.
 *
 * With a measured `matter` the lash is a cord that hangs from the stock's tip and
 * carries its popper. Without it, the lash is two stiff halves and the popper on
 * hinges, which a staging swings one after the other.
 */
export function declareLungeWhip(
  params: AutoMovieArchetypeLungeWhip.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLungeWhip.Affordance,
  AutoMovieArchetypeLungeWhip.Dimension
> {
  const {
    shaft, lash, popper, handle, handleRadius, stockRadius, lashRadius, popperRadius, mass,
  } = { ...LUNGE_WHIP_BUILD, ...params.build };
  const colors = { ...LUNGE_WHIP_COLORS, ...params.colors };
  type Dim = AutoMovieArchetypeLungeWhip.Dimension;
  type Measure = IAutoMovieModelDeclaration.IExpression<Dim>;
  const half = scaled<Dim>(0.5, { dimension: "lash" });
  const fold = difference<Dim>({ dimension: "shaft" }, half);
  // Each run lies behind the one before it.
  const first = scaled<Dim>(-1, sum(stockRadius, lashRadius));
  const second = difference<Dim>(first, scaled(2, lashRadius));
  const third = difference<Dim>(difference(second, lashRadius), popperRadius);
  const at = (y: Measure, z: Measure) => ({
    part: null,
    offset: { y, z },
  }) as const;
  const cord = (
    id: string,
    color: string,
    radius: number,
    z: Measure,
    from: Measure,
    to: Measure,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelElement, Dim> => ({
    id,
    color,
    shape: { type: "strut", radius, from: at(from, z), to: at(to, z) },
  });
  /** A fold that opens away from the stock, until the cord runs straight on. */
  const turn = (
    id: AutoMovieArchetypeLungeWhip.Affordance,
    y: Measure,
    z: Measure,
    about: number,
    carries: string[],
    rides: AutoMovieArchetypeLungeWhip.Affordance | null,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelJoint<AutoMovieArchetypeLungeWhip.Affordance>, Dim> => ({
    id,
    kind: "hinge",
    at: {
      ...at(y, z),
      facing: { out: { x: about, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    },
    carries,
    travel: 180,
    rides,
  });
  const positive = (
    source: string,
  ): IAutoMovieModelLimit<AutoMovieArchetypeLungeWhip.Dimension> => ({
    required: true,
    unit: "m",
    minimum: 0,
    open: "minimum",
    maximum: null,
    source,
  });
  return dressModel<AutoMovieArchetypeLungeWhip.Affordance, AutoMovieArchetypeLungeWhip.Dimension>({
    type: "model",
    location: params.location,
    id: params.id ?? "lungeWhip",
    name: "lungeWhip",
    draw: {
      family: "lungeWhip",
      units: { handle: "m", shaft: "m", lash: "m", popper: "m" },
      fixed: { handle, shaft, lash, popper },
      limits: {
        handle: positive("The handle's length up from the butt."),
        shaft: {
          ...positive("The stock runs on beyond the handle."),
          minimum: "handle",
        },
        lash: positive("The lash's length from the stock's tip."),
        popper: positive("The popper's length from the lash's end."),
      },
    },
    parts: [
      {
        id: "handle",
        color: colors.handle,
        shape: {
          type: "strut",
          radius: handleRadius,
          from: { part: null },
          to: at(handle, 0),
        },
      },
      {
        id: "stock",
        color: colors.stock,
        shape: {
          type: "strut",
          radius: stockRadius,
          from: { part: "handle", align: { y: "max" } },
          to: at(shaft, 0),
        },
      },
      ...(params.matter === undefined
        ? [
            cord("lash", colors.lash, lashRadius, first, shaft, fold),
            cord("lashEnd", colors.lash, lashRadius, second, fold, shaft),
          ]
        : [
            {
              id: "lash",
              color: colors.lash,
              shape: {
                type: "path",
                points: [
                  { x: 0, y: shaft, z: first },
                  { x: 0, y: fold, z: first },
                  { x: 0, y: fold, z: second },
                  { x: 0, y: shaft, z: second },
                ],
                radius: lashRadius,
                round: true,
              },
              ...cordOf(params.matter, ["tip"], ["popper"]),
            } as const,
          ]),
      cord("popper", colors.popper, popperRadius, third, shaft, difference({ dimension: "shaft" }, { dimension: "popper" })),
    ],
    joints:
      params.matter === undefined
        ? [
            turn("lash", shaft, first, 1, ["lash"], null),
            turn("lashEnd", fold, difference(first, lashRadius), -1, ["lashEnd"], "lash"),
            turn("popper", shaft, difference(second, lashRadius), 1, ["popper"], "lashEnd"),
          ]
        : [],
    sites: touching([
      {
        id: "tip",
        at: {
          part: "stock",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "grip",
        symmetry: "round",
        at: {
          part: "handle",
          axes: "model",
          offset: { z: handleRadius },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: scaled(2, handleRadius),
      },
    ]),
    physics: { mass, material: "wood" },
  }, params.detail, TACK_DRESSES.lungeWhip);
}
