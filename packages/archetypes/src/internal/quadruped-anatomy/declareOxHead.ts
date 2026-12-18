import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_CONSTRUCTION } from "./OX_CONSTRUCTION";

/**
 * An ox's horns, its ears and the three places a roper's loop aims at: the poll,
 * the middle between the horns' bases and the middle between the hocks.
 *
 * @param headRadius Radius of the head, metres.
 * @param track How far each limb stands from the midline, metres.
 */
export function declareOxHead(
  headRadius: number,
  track: number,
): IQuadrupedFragment<"head" | "horns" | "hind"> {
  const { horn, ear } = OX_BODY_MEASURES;
  const hornRadius: number = horn * OX_CONSTRUCTION.hornRadius;
  const earRadius: number = ear * OX_CONSTRUCTION.earRadius;
  const rise: number = sumArchetypeTerms([0.5, headRadius]);
  const poll = {
    part: "head",
    align: { y: "min" },
    axes: "model",
  } as const satisfies IAutoMovieModelAnchor;
  return {
    parts: (
      [
        ["left", 1],
        ["right", -1],
      ] as const
    ).flatMap(([side, sign]): IAutoMovieModelElement[] => {
      const base: IAutoMovieModelAnchor = {
        ...poll,
        offset: { x: sumArchetypeTerms([0.5 * sign, headRadius]), y: rise },
      };
      // The ear's root lies its radius inside the side of the skull.
      const root: IAutoMovieModelAnchor = {
        ...poll,
        offset: { x: sumArchetypeTerms([sign, headRadius]) },
        reach: { x: -sign * earRadius },
      };
      return [
        {
          id: `${side}Horn`,
          color: "#c0ac7a",
          shape: {
            type: "strut",
            radius: hornRadius,
            from: base,
            to: { ...base, turn: { z: -45 * sign }, reach: { y: horn } },
          },
        },
        {
          id: `${side}Ear`,
          color: "#8a6a46",
          shape: {
            type: "strut",
            radius: earRadius,
            from: root,
            to: {
              part: "head",
              cast: {
                from: root,
                toward: { x: sign, y: 0, z: 0 },
                stop: { distance: ear, from: root },
              },
            },
          },
        },
      ];
    }),
    sites: [
      {
        id: "head",
        kind: "surface",
        direction: "normal",
        at: poll,
        width: sumArchetypeTerms([2, headRadius]),
      },
      {
        id: "horns",
        kind: "surface",
        direction: "normal",
        at: { ...poll, offset: { y: rise } },
        width: headRadius,
      },
      {
        id: "hind",
        kind: "surface",
        direction: "normal",
        at: {
          part: "leftHindTibia",
          align: { y: "max" },
          axes: "model",
          offset: { x: sumArchetypeTerms([-1, track]) },
        },
        rides: null,
        width: sumArchetypeTerms([2, track]),
      },
    ],
    carried: { head: ["leftHorn", "rightHorn"] },
  };
}
