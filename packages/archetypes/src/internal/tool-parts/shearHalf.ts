import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeShear } from "../../models/props/tool/AutoMovieArchetypeShear";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { product } from "../object-parts/product";
import { splitMass } from "../object-parts/splitMass";
import { tilted } from "../object-parts/tilted";

type Measure = IObjectPart.Measure;

/** How far the shut edges pass each other where no author states it, of the blade's width. */
const OVERLAP: number = 1 / 3;

/**
 * One half of a pair of shears: a blade toward `+Z` and the shank that crosses the pivot at
 * the origin to its handle. The lower half lies below the plane of the pivot, the upper one
 * above it.
 *
 * @returns Its pieces and sites, and `mount`, the middle of the shank's rear end.
 */
export function shearHalf(params: AutoMovieArchetypeShear.IBladeParams): Required<
  Pick<IObjectPart, "pieces" | "sites">
> & { readonly mount: IObjectPart.Point } {
  const { bladeLength, bladeWidth, thickness, shankLength, handleOffset } = params;
  const matter: IObjectPart.Matter = params.matter ?? "steel";
  const lower: boolean = params.pivotSide === "top";
  // The lower handle of right-handed shears lies on `+X`.
  const side: 1 | -1 = lower === (params.handedness !== "left") ? 1 : -1;
  const y: Measure = scaled<string>(lower ? -0.5 : 0.5, thickness);
  const overlap: Measure = params.overlap ?? scaled<string>(OVERLAP, bladeWidth);
  const lap: Measure = scaled<string>(0.5 * side, overlap);
  const mount: IObjectPart.Point = [
    scaled<string>(side, handleOffset),
    y,
    scaled<string>(-1, shankLength),
  ];
  return {
    pieces: splitMass(params.kg, {
      blade: {
        // The box stands for the blade that narrows from the pivot.
        ...boxPiece(
          [scaled<string>(0.5, sum<string>(bladeWidth, overlap)), thickness, bladeLength],
          { matter, at: [0, y, scaled<string>(0.5, bladeLength)] },
        ),
        drawing: bladeOf(bladeLength, bladeWidth, overlap, thickness, side),
      },
      shank: boxPiece(
        [
          bladeWidth,
          thickness,
          {
            function: "sqrt",
            of: sum<string>(
              product<string>(handleOffset, handleOffset),
              product<string>(shankLength, shankLength),
            ),
          },
        ],
        {
          matter,
          at: [scaled<string>(0.5, mount[0]), y, scaled<string>(0.5, mount[2])],
          turn: tilted(
            "y",
            scaled<string>(-side, {
              function: "atan",
              of: quotient<string>(handleOffset, shankLength),
            }),
          ),
        },
      ),
    }),
    sites: {
      cutEdge: {
        at: [lap, 0, scaled<string>(0.5, bladeLength)],
        surface: { type: "rectangle", width: overlap, depth: bladeLength },
        matter,
      },
      tip: { at: [0, 0, bladeLength], surface: { type: "point" }, matter },
    },
    mount,
  };
}

/** The sheet of a blade, full wide at the pivot and as wide as the lap from there on. */
function bladeOf(
  length: Measure,
  width: Measure,
  overlap: Measure,
  thickness: Measure,
  side: 1 | -1,
): IObjectPart.IPiece["drawing"] {
  const knot = (x: Measure, z: Measure): Sketch.ISection["outline"][number] => ({
    point: [scaled<string>(0.5 * side, x), z],
    corner: true,
  });
  const back: Measure = scaled<string>(-0.5, length);
  const front: Measure = scaled<string>(0.5, length);
  const outline = [
    knot(width, back),
    knot(overlap, sum<string>(back, scaled<string>(0.5, width))),
    knot(overlap, front),
    knot(scaled<string>(-1, overlap), front),
    knot(scaled<string>(-1, width), back),
  ];
  const turned: Sketch.ISection["outline"] = side === 1 ? outline : outline.reverse();
  return Sketch.loft<string>([
    Sketch.section<string>(scaled<string>(-0.5, thickness), turned),
    Sketch.section<string>(scaled<string>(0.5, thickness), turned),
  ]);
}
