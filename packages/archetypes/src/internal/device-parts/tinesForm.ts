import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

type Length<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
type Corner<D extends string> = readonly [Length<D>, Length<D>];

/** How a neck widens to the bridge: shares of the way to the roots, and of the widening. */
const SHOULDER: readonly (readonly [up: number, wide: number])[] = [
  [0, 0],
  [0.2, 0.1],
  [0.45, 0.5],
  [0.7, 0.9],
];

/**
 * The tines of a comb outline that thin to round tips, in the frame of its extrusion.
 *
 * @param teeth How many stand side by side.
 * @param gap Width of a gap over the width of a tine at its root.
 * @param root Where the tines leave the bridge, from its back at zero.
 * @param tip Width of a tine before its rounded tip over that at its root.
 * @param neck Width of the bridge's back over the whole width, which it reaches below the roots.
 * @param hollow How deep a gap is hollowed into the bridge, over half the gap.
 */
export function tinesForm<D extends string>(
  { teeth, gap, width, root, end, thickness, tip, neck = 1, hollow = 0 }: Readonly<{
    teeth: number;
    gap: number;
    width: Length<D>;
    root: Length<D>;
    end: Length<D>;
    thickness: Length<D>;
    tip: number;
    neck?: number;
    hollow?: number;
  }>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D> {
  // The width in tines: every tine and the gaps between them.
  const run: number = teeth + (teeth - 1) * gap;
  const place = (fromLeft: number, y: Length<D>): Corner<D> => [
    scaled(fromLeft / run - 0.5, width),
    y,
  ];
  const along = (share: number): Length<D> => sum(
    scaled(1 - share, root),
    scaled(share, end),
  );
  const shoulder = (side: 1 | -1): Corner<D>[] => SHOULDER.map(([up, wide]) =>
    place(0.5 * run * (1 + side * (neck + (1 - neck) * wide)), scaled(up, root)),
  );
  const tines = Array.from({ length: teeth }, (_, back): Corner<D>[] => {
    const left: number = (teeth - 1 - back) * (1 + gap);
    const middle: number = left + 0.5;
    const half: number = 0.5 * tip;
    return [
      place(left + 1, root),
      place(middle + half, along(0.94)),
      place(middle + 0.5 * half, end),
      place(middle - 0.5 * half, end),
      place(middle - half, along(0.94)),
      place(left, root),
      ...(left === 0 || hollow === 0
        ? []
        : [place(left - 0.5 * gap, difference(root, scaled((0.5 * hollow * gap) / run, width)))]),
    ];
  }).flat();
  const outline = [...shoulder(1), ...tines, ...shoulder(-1).reverse()].map(
    ([x, y]) => ({ x, y }),
  );
  return Sketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: ([-0.5, 0.5] as const).map((side) => ({
        x: 0,
        y: 0,
        z: scaled(side, thickness),
      })),
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: [{ at: 0, section: { type: "polygon", points: outline } }],
  });
}
