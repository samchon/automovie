import { AutoMovieArchetypeSketch } from "../../../../primitives/shapes/AutoMovieArchetypeSketch";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

/** The axes of a section, in the order in which it runs counterclockwise against its normal. */
const ACROSS = { x: ["y", "z"], y: ["z", "x"], z: ["x", "y"] } as const;

/**
 * The high-detail form of a moulded body from its sections, in the axes of its piece.
 *
 * @param along The axis through the sections.
 * @param sections From low to high. Each has its place on the axis and its outline, a pair of
 *   coordinates for every corner in the next two axes in cyclic order. All outlines have the
 *   same corners, counterclockwise.
 */
export function sweptSkin(
  along: keyof typeof ACROSS,
  sections: readonly {
    readonly at: Measure;
    readonly outline: readonly (readonly [Measure, Measure])[];
  }[],
): IObjectPart.IPiece["drawing"] {
  const [low, high] = [sections[0]!.at, sections[sections.length - 1]!.at];
  const length: Measure = MEASURE.less(high, low);
  return AutoMovieArchetypeSketch.sweep<string>({
    correspondence: "parameter",
    spine: {
      points: [
        { x: 0, y: 0, z: 0, [along]: low },
        { x: 0, y: 0, z: 0, [along]: high },
      ],
      normal: { x: 0, y: 0, z: 0, [ACROSS[along][0]]: 1 },
    },
    stations: sections.map(({ at, outline }, index) => ({
      at:
        index === 0
          ? 0
          : index === sections.length - 1
            ? 1
            : MEASURE.over(MEASURE.less(at, low), length),
      section: { type: "polygon", points: outline.map(([x, y]) => ({ x, y })) },
    })),
  });
}
