import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeScenicShip } from "../../vehicles/water/AutoMovieArchetypeScenicShip";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { declareBars } from "../vehicle-structures/declareBars";

/**
 * Three masts from aft to fore, each with two yards and the filled sail that
 * hangs from each yard.
 */
export function declareShipSails(
  d: Readonly<Record<AutoMovieArchetypeScenicShip.Dimension, number>>,
): IAutoMovieModelElement[] {
  const spar = { color: "#604331" };
  // Each mast's place along the hull, as a share of its length, and its height
  // in beams.
  return (
    [
      [-0.17, 1.25],
      [0.035, 1.65],
      [0.25, 1.45],
    ] as const
  ).flatMap(([share, beams], mast) => {
    const z: number = sumArchetypeTerms([share, d.length]);
    const height: number = sumArchetypeTerms([beams, d.beam]);
    const at = (x: number, y: number): IAutoMovieModelAnchor => ({
      part: null,
      offset: { x, y, z },
    });
    return [
      ...declareBars([
        {
          id: `mast-${mast}`,
          radius: 0.12,
          from: at(0, d.freeboard),
          to: at(0, sumArchetypeTerms([1, d.freeboard], [1, height])),
          ...spar,
        },
      ]),
      ...[0, 1].flatMap((tier): IAutoMovieModelElement[] => {
        const y: number = sumArchetypeTerms(
          [1, d.freeboard],
          [0.57 + tier * 0.31, height],
        );
        const half: number = sumArchetypeTerms([(0.95 - tier * 0.26) / 2, d.beam]);
        return [
          ...declareBars([
            {
              id: `yard-${mast}-${tier}`,
              radius: 0.055,
              from: at(sumArchetypeTerms([-1, half]), y),
              to: at(half, y),
              ...spar,
            },
          ]),
          {
            id: `sail-${mast}-${tier}`,
            shape: {
              type: "loft",
              // The head on the yard, then the foot the wind carries forward.
              outer: (
                [
                  [half, y, z],
                  [
                    sumArchetypeTerms([0.86, half]),
                    sumArchetypeTerms([1, y], [-0.24, height]),
                    sumArchetypeTerms([1, z], [0.38]),
                  ],
                ] as const
              ).map(([x, up, fore]) => {
                const left: number = sumArchetypeTerms([-1, x]);
                const front: number = sumArchetypeTerms([1, fore], [-0.035]);
                const back: number = sumArchetypeTerms([1, fore], [0.035]);
                return [
                  { x: left, y: up, z: front },
                  { x, y: up, z: front },
                  { x, y: up, z: back },
                  { x: left, y: up, z: back },
                ];
              }),
            },
            color: "#e5d5b7",
          },
        ];
      }),
    ];
  });
}
