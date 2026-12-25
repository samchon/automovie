import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A stag's antlers: each a straight beam of the stated curve length from the
 * skull to half the stated tip-to-tip width, with its tines leaning forward.
 *
 * Each beam is rooted its own radius inside the skull, whose radius is the
 * `headRadius` of the animal's draw.
 */
export function declareDeerAntlers(
  antlers: Readonly<AutoMovieArchetypeDeer.IAntlerForm>,
  color: string,
): IQuadrupedFragment<never> {
  const { curve, tipWidth, baseLong, baseShort, rootLean, tines, tineLength, tineRadius, tineLean } = antlers;
  const headRadius = quantity("headRadius");
  const radius: number = (baseLong + baseShort) / 4;
  const beams = [
    ["leftAntler", 1],
    ["rightAntler", -1],
  ] as const;
  const poll: IAutoMovieModelAnchor = {
    part: "head",
    align: { y: "min" },
    axes: "model",
  };
  const parts: Part[] = beams.flatMap(
    ([id, side]): Part[] => {
      const root: Anchor = {
        ...poll,
        turn: { z: -rootLean * side },
        reach: { y: difference(headRadius, radius) },
      };
      return [
        {
          id,
          color,
          shape: {
            type: "strut",
            radius,
            from: root,
            to: {
              part: "head",
              cast: {
                from: { ...poll, offset: { x: (side * tipWidth) / 2 } },
                toward: { x: 0, y: 1, z: 0 },
                stop: { distance: curve, from: root },
              },
            },
          },
        },
        ...Array.from(
          { length: tines },
          (_: unknown, i: number): Part => {
            const from: IAutoMovieModelAnchor = {
              part: id,
              // The tines divide the beam evenly.
              align: { y: { share: (i + 1) / (tines + 1) } },
            };
            return {
              id: `${id}Tine${i + 1}`,
              color,
              shape: {
                type: "strut",
                radius: radius * tineRadius,
                from,
                to: {
                  ...from,
                  axes: "model",
                  turn: { x: tineLean },
                  reach: { y: curve * tineLength },
                },
              },
            };
          },
        ),
      ];
    },
  );
  return {
    parts,
    fits: [
      { parts: ["head", "leftAntler", "rightAntler"], depth: 2 * radius },
      ...(tines > 0
        ? beams.map(([id]) => ({
            parts: [
              id,
              ...Array.from({ length: tines }, (_, i) => `${id}Tine${i + 1}`),
            ],
            depth: radius,
          }))
        : []),
    ],
    carried: { head: parts.map(({ id }): string => id) },
  };
}
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;
