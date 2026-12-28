import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeGardenTool } from "../../models/props/tool/AutoMovieArchetypeGardenTool";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { taperedDrawing } from "../object-parts/taperedDrawing";
import { tilted } from "../object-parts/tilted";

type Measure = IObjectPart.Measure;
type Form = AutoMovieArchetypeGardenTool.IForms["pruningShears"];

/**
 * Pruning shears that lie flat with the pivot over the origin. The hook with the `+X` grip
 * stands still, and the cutting blade over it turns with the other grip.
 */
export function declarePruningShearsPart(
  params: AutoMovieArchetypeGardenTool.IPruningShearsPartParams,
  reference: (typeof AutoMovieArchetypeGardenTool.REFERENCE)["pruningShears"],
  form: Form,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { handleThickness, bladeLength, bladeWidth, bladeThickness } = size;
  const middle: Measure = scaled<string>(0.5, handleThickness);
  const head: Measure = scaled<string>(form.boltHead, bladeThickness);
  const bolt = (side: 1 | -1): IObjectPart.IPiece =>
    rodPiece(scaled<string>(0.5 * form.bolt, bladeWidth), head, {
      matter: "steel",
      at: [
        0,
        sum<string>(
          middle,
          scaled<string>(side, sum<string>(bladeThickness, scaled<string>(0.5, head))),
        ),
        0,
      ],
    });
  const lower = halfOf(size, form, middle, 1);
  const upper = halfOf(size, form, middle, -1);
  return declareObjectPart({
    kg,
    pieces: { bolt: bolt(1), nut: bolt(-1), ...lower.pieces, ...upper.pieces },
    moves: {
      pivot: { type: "hinge", range: [0, size.opening], at: [0, middle, 0] },
    },
    sites: {
      ...lower.sites,
      ...upper.sites,
      blade: {
        on: "pivot",
        at: [
          scaled<string>(form.tip, bladeWidth),
          sum<string>(middle, scaled<string>(0.5, bladeThickness)),
          bladeLength,
        ],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "steel",
      },
      cutEdge: {
        at: [0, middle, scaled<string>(form.throat, bladeLength)],
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}

type Sizes = Readonly<
  Record<Exclude<AutoMovieArchetypeGardenTool.PruningShearsDimension, "mass">, Measure>
>;

/** The plate, the tang behind the pivot and the grip of the half whose grip lies on `side`. */
function halfOf(
  size: Sizes,
  form: Form,
  middle: Measure,
  side: 1 | -1,
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const { handleWidth, handleSpread, gripLength, bladeLength, bladeWidth, bladeThickness } = size;
  const half = side === 1 ? "lower" : "upper";
  const on: Pick<IObjectPart.IPlaced, "on"> = side === 1 ? {} : { on: "pivot" };
  const tang: Measure = difference<string>(size.handleLength, gripLength);
  const y: Measure = difference<string>(middle, scaled<string>(0.5 * side, bladeThickness));
  const grip: IObjectPart.Point = [
    scaled<string>(form.gripHold * side, handleSpread),
    middle,
    scaled<string>(-1, sum<string>(tang, scaled<string>(0.5, gripLength))),
  ];
  const outline =
    side === 1
      ? form.hook
      : [...form.edge, { along: 1, across: form.tip }, ...form.spine];
  const section = (up: number): Sketch.ISection =>
    Sketch.section<string>(
      scaled<string>(up, bladeThickness),
      // Both outlines run from the pivot along the `-X` side to the tip and back.
      [...outline].reverse().map(({ along, across }) => ({
        point: [
          scaled<string>(across, bladeWidth),
          scaled<string>(along - 0.5, bladeLength),
        ],
        corner: true,
      })),
    );
  return {
    pieces: {
      [`${half}Blade`]: {
        // The box stands for the plate that narrows to its point.
        ...boxPiece([bladeWidth, bladeThickness, bladeLength], {
          matter: "steel",
          at: [0, y, scaled<string>(0.5, bladeLength)],
          ...on,
        }),
        drawing: Sketch.loft<string>([section(-0.5), section(0.5)]),
      },
      [`${half}Tang`]: boxPiece(
        [
          scaled<string>(2 * form.tang, handleWidth),
          bladeThickness,
          {
            function: "sqrt",
            of: sum<string>(
              product<string>(handleSpread, handleSpread),
              product<string>(tang, tang),
            ),
          },
        ],
        {
          matter: "steel",
          at: [scaled<string>(0.5 * side, handleSpread), y, scaled<string>(-0.5, tang)],
          turn: tilted(
            "y",
            scaled<string>(-side, {
              function: "atan",
              of: quotient<string>(handleSpread, tang),
            }),
          ),
          ...on,
        },
      ),
      [`${half}Grip`]: {
        ...boxPiece([handleWidth, gripLength, size.handleThickness], {
          matter: "plastic",
          at: grip,
          turn: OBJECT_TURNS.Y_TO_POS_Z,
          ...on,
        }),
        drawing: taperedDrawing(
          form.grip.map(({ back, size: share, out }) => ({
            y: scaled<string>(0.5 - back, gripLength),
            width: scaled<string>(share, handleWidth),
            depth: scaled<string>(share, size.handleThickness),
            x: scaled<string>(side * (out - form.gripHold), handleSpread),
          })),
        ),
      },
    },
    sites: {
      [`${half}Grip`]: bodyGrip(
        grip,
        side === 1 ? "z+x" : "z-x",
        gripLength,
        scaled<string>(0.5, handleWidth),
        { matter: "plastic", ...on },
      ),
    },
  };
}
