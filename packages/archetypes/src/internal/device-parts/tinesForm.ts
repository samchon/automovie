import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { tineRow } from "./tineRow";

type Length<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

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
): {
  form: IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ISweep, D>;
  group: IAutoMovieModelDeclaration.IGroup<D>;
} {
  const { count, index, pitch, place } = tineRow<D>(teeth, gap, width);
  const half = scaled<never>(0.5, tip);
  const quarter = scaled<never>(0.25, tip);
  const tipRoot = sum<D>(scaled<D>(0.06, root), scaled<D>(0.94, end));
  const shoulder = (side: 1 | -1) => SHOULDER.map(([up, wide]) => ({
    x: scaled<D>(scaled<never>(scaled<never>(0.5, side),
      sum<never>(neck, scaled<never>(difference<never>(1, neck), wide))), width),
    y: scaled<D>(up, root),
  }));
  const form = AutoMovieArchetypeSketch.sweep<D>({
    correspondence: "parameter",
    spine: {
      points: ([-0.5, 0.5] as const).map((side) => ({
        x: 0,
        y: 0,
        z: scaled(side, thickness),
      })),
      normal: { x: 1, y: 0, z: 0 },
    },
    stations: [{ at: 0, section: { type: "polygon", points: shoulder(1) } }],
  });
  return {
    form,
    group: {
      count,
      index,
      each: {
        sweepOutlines: {
          tines: [
            place(1, root),
            place(sum<never>(0.5, half), tipRoot),
            place(sum<never>(0.5, quarter), end),
            place(difference<never>(0.5, quarter), end),
            place(difference<never>(0.5, half), tipRoot),
            place(0, root),
          ],
        },
      },
      ...(hollow === 0 ? {} : {
        beforeLast: {
          sweepOutlines: {
            tines: [place(
              scaled<never>(-0.5, gap),
              difference<D>(root, scaled<D>(scaled<never>(scaled<never>(0.5, hollow), gap), pitch)),
            )],
          },
        },
      }),
      atLast: { sweepOutlines: { tines: shoulder(-1).reverse() } },
    },
  };
}
