import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { MAGAZINE_FOLDS } from "../stage-prop-geometry/MAGAZINE_FOLDS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A level cut through a magazine's box: its height and its middle along `Z`, metres. */
type ILevel = readonly [y: Measure, at: Measure];

/**
 * The four walls of a magazine's box from its foot over its waist to its brim.
 *
 * The box bends forward to its foot, so its upper and its lower half have walls of their own.
 * Each solid stands upright at the middle of its half, and high detail draws the bend, the
 * folded corners and the grooves in both sides.
 *
 * @param half Half the box's width and depth, metres.
 * @param wall The thickness of its sheet, metres.
 * @param levels Its foot, its waist and its brim.
 */
export function magazineBox(
  half: { readonly x: Measure; readonly z: Measure },
  wall: Measure,
  [foot, waist, brim]: readonly [ILevel, ILevel, ILevel],
): Record<string, IObjectPart.IPiece> {
  const inner: Measure = times(2, less(half.x, wall));
  const course = (
    name: string,
    lower: ILevel,
    upper: ILevel,
    pressed: readonly (readonly [share: number, depth: number])[],
  ): Record<string, IObjectPart.IPiece> => {
    const height: Measure = less(upper[0], lower[0]);
    const middle: Measure = times(0.5, plus(upper[0], lower[0]));
    const centre: Measure = times(0.5, plus(upper[1], lower[1]));
    /** How far the box's middle lies off the solid's at a share of the height. */
    const shift = (share: number): Measure =>
      less(plus(times(less(1, share), lower[1]), times(share, upper[1])), centre);
    const side = (toward: 1 | -1): IObjectPart.IPiece => ({
      ...boxPiece([wall, height, times(2, half.z)], {
        matter: "plastic",
        at: [times(toward, less(half.x, times(0.5, wall))), middle, centre],
      }),
      drawing: AutoMovieArchetypeSketch.loft<string>(
        pressed.map(([share, depth]) =>
          AutoMovieArchetypeSketch.section<string>(
            times(less(share, 0.5), height),
            flank(toward, depth, half.z, wall).map(([x, z]) => ({
              point: [x, plus(z, shift(share))] as const,
              corner: true,
            })),
          ),
        ),
      ),
    });
    const across = (toward: 1 | -1): IObjectPart.IPiece => {
      const face: Measure = times(toward, less(half.z, times(0.5, wall)));
      return {
        ...boxPiece([inner, height, wall], {
          matter: "plastic",
          at: [0, middle, plus(centre, face)],
        }),
        drawing: taperedDrawing(
          [0, 1].map((share) => ({
            y: times(less(share, 0.5), height),
            width: inner,
            depth: wall,
            z: shift(share),
          })),
        ),
      };
    };
    return {
      [`${name}Left`]: side(1),
      [`${name}Right`]: side(-1),
      [`${name}Front`]: across(1),
      [`${name}Back`]: across(-1),
    };
  };
  return {
    ...course("lower", foot, waist, [[0, 0], [0.1, 0], [0.14, 0.5], [1, 0.5]]),
    ...course("upper", waist, brim, [[0, 0.5], [0.7, 0.5], [0.76, 0], [1, 0]]),
  };
}

/** The level section of a side wall in the axes of its box, its grooves pressed in by a share of its thickness. */
function flank(
  toward: 1 | -1,
  pressed: number,
  half: Measure,
  wall: Measure,
): readonly (readonly [x: Measure, z: Measure])[] {
  /** A knot so many walls inside the outer face. */
  const knot = (inside: number, z: Measure): readonly [Measure, Measure] => [
    times(times(toward, less(0.5, inside)), wall),
    z,
  ];
  const corner = (front: 1 | -1) =>
    MAGAZINE_FOLDS.corner.map(([a, b]) => knot(b, times(front, less(half, times(a, wall)))));
  const grooves = MAGAZINE_FOLDS.grooves.flatMap(([from, to]) =>
    (
      [
        [from, 0],
        [plus(from, 0.05), pressed],
        [less(to, 0.05), pressed],
        [to, 0],
      ] as const
    ).map(([along, inside]) => knot(inside, times(times(-toward, along), half))),
  );
  // Seen from above, from the front of the left side to its back and from the back of the right one.
  return [
    ...corner(toward),
    ...grooves,
    ...corner(toward === 1 ? -1 : 1).reverse(),
  ].reverse();
}
