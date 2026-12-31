import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { sweptSkin } from "./sweptSkin";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * The four upright walls round a hollow case whose corners are cut: `<name>Front`, `Back`,
 * `Left` and `Right`. The low form has square corners, and in the high one each wall ends in
 * the middle of a cut.
 *
 * @param shell Half its size along `X` and `Z`, the thickness of its walls, the length cut from
 *   each side at the corners of the outside and of the hollow, and the heights of both ends.
 */
export function cutShell(
  name: string,
  shell: {
    readonly half: readonly [Measure, Measure];
    readonly wall: Measure;
    readonly cut: Measure;
    readonly inner: Measure;
    readonly from: Measure;
    readonly to: Measure;
  },
  more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3" | "on">,
): Record<string, IObjectPart.IPiece> {
  const { half, wall, cut, inner, from, to } = shell;
  const height: Measure = less(to, from);
  const middle: Measure = times(0.5, plus(from, to));
  const hollow = [less(half[0], wall), less(half[1], wall)] as const;
  /** From the corner's middle to the flat side: across the wall and along it. */
  const steps = [
    [half, cut, 0.5],
    [half, cut, 0],
    [hollow, inner, 0],
    [hollow, inner, 0.5],
  ] as const;
  const wallOf = (axis: 0 | 1, sign: 1 | -1): IObjectPart.IPiece => {
    const place: Measure = times(sign, less(half[axis], times(0.5, wall)));
    const point = (index: 0 | 1 | 2 | 3, end: 1 | -1): readonly [Measure, Measure] => {
      const [size, back, share] = steps[index];
      const away: Measure = less(times(sign, less(size[axis], times(share, back))), place);
      const along: Measure = times(end, less(size[axis === 0 ? 1 : 0], times(difference<never>(1, share), back)));
      // A section across Y has Z first.
      return axis === 0 ? [along, away] : [away, along];
    };
    // Seen so, the outside runs from one end to the other and the hollow back again.
    const first: 1 | -1 = axis === 0 ? 1 : -1;
    const other: 1 | -1 = axis === 0 ? -1 : 1;
    const outline = [
      point(0, first),
      point(1, first),
      point(1, other),
      point(0, other),
      point(3, other),
      point(2, other),
      point(2, first),
      point(3, first),
    ];
    const turned = sign === 1 ? outline : [...outline].reverse();
    const long: Measure = times(2, axis === 0 ? hollow[1] : half[0]);
    return {
      ...boxPiece(axis === 0 ? [wall, height, long] : [long, height, wall], {
        ...more,
        at: axis === 0 ? [place, middle, 0] : [0, middle, place],
      }),
      drawing: sweptSkin("y", [
        { at: times(-0.5, height), outline: turned },
        { at: times(0.5, height), outline: turned },
      ]),
    };
  };
  return {
    [`${name}Front`]: wallOf(1, 1),
    [`${name}Back`]: wallOf(1, -1),
    [`${name}Left`]: wallOf(0, 1),
    [`${name}Right`]: wallOf(0, -1),
  };
}
