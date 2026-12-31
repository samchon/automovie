import type { IAutoMovieModelAnchor, IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { MEASURE } from "../authored-measures/MEASURE";
import { larger } from "../authored-measures/larger";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";

/**
 * An open U hook of three bars and the link that holds it, with its contact on
 * the inner face of the lower bar.
 *
 * @param name Prefix of the bars' ids.
 * @param id The contact's id.
 * @param hook The hook's authored dimensions.
 * @param from The frame's bar the link leaves, from its middle.
 * @param at Middle of the hook's lower bar from there, metres in the model's
 *   axes.
 * @param color The bars' colour.
 */
export function declareQuadrupedHook(
  name: string,
  id: AutoMovieArchetypeQuadrupedEquipment.Affordance,
  hook: Readonly<AutoMovieArchetypeQuadrupedEquipment.IHook>,
  from: string,
  at: IAutoMovieModelDeclaration.IBind<{ x?: number; z?: number }, string>,
  color: string,
  fromRadius: number = 0,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { radius } = hook;
  // From the lower bar's middle to an upright's axis: half the opening and the
  // bar's radius.
  const half = MEASURE.plus(MEASURE.times(0.5, hook.opening), radius);
  const look = { radius, color };
  const base: string = `${name}-base`;
  const endOf = (end: -1 | 1): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string> => ({
    part: from,
    axes: "model",
    offset: at,
    reach: { z: MEASURE.times(end, half) },
  });
  return {
    parts: declareBars([
      { ...look, id: `${name}-link`, from: { part: from }, to: { part: base } },
      { ...look, id: base, from: endOf(-1), to: endOf(1) },
      ...([-1, 1] as const).map((end) => {
        const foot: IAutoMovieModelAnchor = {
          part: base,
          align: { y: end < 0 ? "min" : "max" },
          ...UPRIGHT,
        };
        return {
          ...look,
          id: `${name}-upright-${end}`,
          from: foot,
          to: { ...foot, offset: { y: radius }, reach: { y: hook.depth } },
        };
      }),
    ]),
    fits: [
      {
        parts: [from, `${name}-link`, base, `${name}-upright--1`, `${name}-upright-1`],
        depth: larger(radius, fromRadius),
      },
    ],
    sites: [
      {
        id,
        at: { part: base, ...UPRIGHT, reach: { y: radius } },
      },
    ],
  };
}
