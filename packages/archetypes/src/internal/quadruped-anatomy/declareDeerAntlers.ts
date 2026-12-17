import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { DEER_ANTLERS } from "./DEER_ANTLERS";
import { DEER_CONSTRUCTION } from "./DEER_CONSTRUCTION";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A stag's antlers: each a straight beam of the measured curve length from the
 * skull to half the measured tip-to-tip width, with its tines leaning up and
 * forward at 45 degrees.
 *
 * Each beam is rooted inside the skull, 45 degrees out from the poll.
 */
export function declareDeerAntlers(
  headRadius: number,
): IQuadrupedFragment<never> {
  const { curve, tipWidth, baseLong, baseShort } = DEER_ANTLERS;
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
  const parts: IAutoMovieModelElement[] = beams.flatMap(
    ([id, side]): IAutoMovieModelElement[] => {
      const root: IAutoMovieModelAnchor = {
        ...poll,
        facing: { out: { x: side, y: 1, z: 0 } },
        reach: { y: headRadius - radius },
      };
      return [
        {
          id,
          color: HORN,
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
          { length: DEER_CONSTRUCTION.tines },
          (_: unknown, i: number): IAutoMovieModelElement => {
            const from: IAutoMovieModelAnchor = {
              part: id,
              align: { y: "min" },
              offset: { y: (curve * (i + 1)) / (DEER_CONSTRUCTION.tines + 1) },
            };
            return {
              id: `${id}Tine${i + 1}`,
              color: HORN,
              shape: {
                type: "strut",
                radius: radius * DEER_CONSTRUCTION.tineRadius,
                from,
                to: {
                  part: id,
                  cast: {
                    from,
                    toward: { x: 0, y: 1, z: 1 },
                    stop: {
                      distance: curve * DEER_CONSTRUCTION.tineLength,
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
    carried: { head: parts.map(({ id }: IAutoMovieModelElement): string => id) },
  };
}

/** The antlers' colour. */
const HORN: string = "#b2a184";
