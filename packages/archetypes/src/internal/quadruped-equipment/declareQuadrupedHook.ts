import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IQuadrupedFragment } from "../quadruped-anatomy/IQuadrupedFragment";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import { QUADRUPED_EQUIPMENT_METAL } from "./QUADRUPED_EQUIPMENT_METAL";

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
 */
export function declareQuadrupedHook(
  name: string,
  id: AutoMovieArchetypeQuadrupedEquipment.Affordance,
  hook: Readonly<AutoMovieArchetypeQuadrupedEquipment.IHook>,
  from: string,
  at: Readonly<{ x?: number; z?: number }>,
): IQuadrupedFragment<AutoMovieArchetypeQuadrupedEquipment.Affordance> {
  const { radius } = hook;
  // From the lower bar's middle to an upright's axis: half the opening and the
  // bar's radius.
  const half: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.5, powers: { opening: 1 } },
        { factor: 1, powers: { radius: 1 } },
      ],
    },
    { opening: hook.opening, radius },
  );
  const look = { radius, color: QUADRUPED_EQUIPMENT_METAL };
  const base: string = `${name}-base`;
  const endOf = (end: -1 | 1): IAutoMovieModelAnchor => ({
    part: from,
    axes: "model",
    offset: at,
    reach: { z: sumArchetypeTerms([end, half]) },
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
    sites: [
      {
        id,
        kind: "hook",
        at: { part: base, ...UPRIGHT, reach: { y: radius } },
      },
    ],
  };
}
