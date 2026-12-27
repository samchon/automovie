import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeSword } from "../../models/weapons/AutoMovieArchetypeSword";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { MATTER_DENSITIES } from "../object-parts/MATTER_DENSITIES";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { tilted } from "../object-parts/tilted";
import { swordBladeSections } from "../stage-prop-geometry/swordBladeSections";
import { edgeLine } from "../stage-prop-parts/edgeLine";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, least, cosine, arcsine } = MEASURE;

/**
 * A ground blade from its shoulder at the origin to its point, the true edge toward `+Z`.
 *
 * `length` is the straight line to the point, which a curved blade lays back toward `-Z`. The
 * solid is a bar of the width and thickness halfway along, and high detail draws the sections.
 *
 * @param kg The blade's own mass, kilograms, if its author states it.
 */
export function swordBlade(
  shape: AutoMovieArchetypeSword.IShape,
  size: { readonly length: Measure; readonly width: Measure },
  kg: Measure | undefined,
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const { length, width } = size;
  const reached: number = Math.min(0.5 / (1 - shape.pointLength), 1);
  const broad: Measure = times(1 - (1 - shape.narrowing) * reached, width);
  const thick: number = shape.thickness * (1 - (1 - shape.thinning) * reached);
  /** The middle of the width halfway along, off the line to the point. */
  const middle: Measure = plus(
    shape.curve / 4,
    times(0.5 * shape.pointPlace * shape.narrowing * reached, width),
  );
  const front: Measure = plus(middle, times(0.5, broad));
  const back: Measure = less(middle, times(0.5, broad));
  /** The bar holds the point too, which a strong curve leaves behind the back. */
  const rear: Measure = least(0, back);
  const centre: Measure = times(0.5, plus(front, rear));

  /** The sine of the angle by which the line to the point leans back. */
  const lean: Measure = shape.curve > 0 ? over(shape.curve, length) : 0;
  const upright: Measure = cosine(arcsine(lean));
  const turn: IObjectPart.Turn =
    shape.curve > 0 ? tilted("x", times(-1, arcsine(lean))) : OBJECT_TURNS.IDENTITY;
  /** A place of the object, `up` along the line to the point and `out` across it toward the edge. */
  const place = (x: Measure, up: Measure, out: Measure): IObjectPart.Point => [
    x,
    plus(times(up, upright), times(out, lean)),
    less(times(out, upright), times(up, lean)),
  ];
  const half: Measure = times(0.5, length);
  const edge = (side: 1 | -1): IObjectPart.ISite => ({
    at: place(0, half, side > 0 ? front : back),
    turn: side > 0 ? OBJECT_TURNS.UPRIGHT_FACING_POS_Z : OBJECT_TURNS.UPRIGHT_FACING_NEG_Z,
    surface: edgeLine(length),
    matter: "steel",
  });

  return {
    pieces: {
      blade: {
        ...boxPiece([thick, length, less(front, rear)], {
          matter: "steel",
          at: place(0, half, centre),
          turn,
          // A section ground from its ridge to its edges fills half of its box.
          kgPerM3: 0.5 * MATTER_DENSITIES.steel,
          ...(kg !== undefined ? { kg } : {}),
        }),
        drawing: Sketch.loft<string>(
          swordBladeSections<string>(shape, width).map(({ at, corners }) =>
            Sketch.section<string>(
              // Turned back, a blade reaches into its guard by the rise of its shoulder.
              at === 0
                ? less(times(-0.5, length), times(times(0.5, width), lean))
                : times(at - 0.5, length),
              corners
                .map(({ x, z }) => ({ point: [x, less(z, centre)] as const, corner: true }))
                .reverse(),
            ),
          ),
        ),
      },
    },
    sites: {
      edge: edge(1),
      ...(shape.double ? { falseEdge: edge(-1) } : {}),
      flat: {
        at: place(0.5 * thick, half, middle),
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
        surface: { type: "rectangle", width: length, depth: broad },
        matter: "steel",
      },
      tip: { at: place(0, length, 0), turn, surface: { type: "point" }, matter: "steel" },
    },
  };
}
