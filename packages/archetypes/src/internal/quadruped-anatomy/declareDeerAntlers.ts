import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { quantity } from "../authored-measures/quantity";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A stag's antlers: each a straight beam of the stated curve length from the
 * skull to half the stated tip-to-tip width, with its tines leaning up and
 * forward at 45 degrees.
 *
 * Each beam is rooted inside the skull, 45 degrees out from the poll, by the
 * `headRadius` of the animal's draw.
 */
export function declareDeerAntlers(
  antlers: Readonly<AutoMovieArchetypeDeer.IAntlerForm>,
  color: string,
): IQuadrupedFragment<never> {
  const { curve, tipWidth, baseLong, baseShort, tines, tineLength, tineRadius } = antlers;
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
      // The beam's root lies its radius inside the skull: a head's radius from
      // the point that far behind the poll on the same line.
      const out = { x: side, y: 1, z: 0 } as const;
      const root: Anchor = {
        part: "head",
        cast: {
          from: poll,
          toward: out,
          stop: {
            distance: headRadius,
            from: { ...poll, facing: { out }, reach: { y: -radius } },
          },
        },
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
                  part: id,
                  cast: {
                    from,
                    toward: { x: 0, y: 1, z: 1 },
                    stop: {
                      distance: curve * tineLength,
                      from,
                    },
                  },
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
    carried: { head: parts.map(({ id }): string => id) },
  };
}
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;
