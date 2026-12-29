import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { builtCount } from "../authored-measures/builtCount";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { fitHandle } from "../object-parts/fitHandle";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodBetween } from "../object-parts/rodBetween";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";

type Measure = IObjectPart.Measure;

/** The hold that the CCOHS recommends and an estimated sheet, metres. */
const DETAIL = { gripLength: 0.12, sheet: 0.001 } as const;

/** The cheeks, as estimated shares of the grip's diameter and the blade's width. */
const CHEEK = { diameter: 0.5, spacing: 2 / 3 } as const;

/** The estimated number of teeth, and their depth as a share of their pitch. */
const TEETH = { count: 120, depth: 0.8 } as const;

/** A hand saw with its heel at the origin, the blade up and the teeth toward `+Z`. */
export function declareHandSawPart(
  params: AutoMovieArchetypeHandSaw.IPartParams,
  reference: typeof AutoMovieArchetypeHandSaw.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, ...DETAIL }, params, [params.handle]);
  const { length, blade, bladeWidth, sheet } = size;
  const root: Measure = difference<string>(length, blade);
  const front: Measure = scaled<string>(0.5, bladeWidth);
  const handle = fitHandle(
    params.handle,
    { at: [0, root, 0], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    heelOf(params, size, root),
  );
  return declareObjectPart({
    counts: {
      teeth: { count: params.teeth ?? TEETH.count, least: 1, reason: "A cutting edge needs teeth." },
    },
    kg,
    pieces: {
      blade: {
        // Its `+Y` lies across the sheet, so that the drawing can follow the teeth.
        ...boxPiece([blade, sheet, bladeWidth], {
          matter: "steel",
          at: [0, sum<string>(root, scaled<string>(0.5, blade)), 0],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        }),
        drawing: toothed(params, size),
      },
      ...handle.pieces,
    },
    components: handle.components,
    sites: {
      face: {
        at: [0, sum<string>(root, scaled<string>(0.5, blade)), front],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        surface: { type: "rectangle", width: blade, depth: sheet },
        matter: "steel",
      },
      ...handle.sites,
    },
  });
}

/**
 * The grip across the heel, square to the line from it to the middle of the teeth, so that
 * the fist pushes along that line, and two cheeks from it to the root of the blade.
 */
function heelOf(
  params: AutoMovieArchetypeHandSaw.IPartParams,
  size: Readonly<
    Record<"length" | "bladeWidth" | "gripDiameter" | "gripLength", Measure>
  >,
  root: Measure,
): Parameters<typeof fitHandle>[2] {
  const { length, bladeWidth, gripDiameter, gripLength } = size;
  const radius: Measure = scaled<string>(0.5, gripDiameter);
  const hang: Measure = { function: "atan", of: quotient<string>(bladeWidth, length) };
  const slope: Measure = sum<string>(90, hang);
  const half: Measure = scaled<string>(0.5, slope);
  const sine: Measure = { function: "sin", of: half };
  const cosine: Measure = { function: "cos", of: half };
  const middle: Measure = scaled<string>(0.5, root);
  const reach: Measure = difference<string>(scaled<string>(0.5, gripLength), radius);
  const thick: Measure = params.cheekDiameter ?? scaled<string>(CHEEK.diameter, gripDiameter);
  const apart: Measure = params.cheekSpacing ?? scaled<string>(CHEEK.spacing, bladeWidth);
  const cheek = (side: 1 | -1): IObjectPart.IPiece =>
    rodBetween(
      scaled<string>(0.5, thick),
      [
        0,
        sum<string>(
          middle,
          scaled<string>(side, product<string>(reach, { function: "cos", of: slope })),
        ),
        scaled<string>(side, product<string>(reach, { function: "sin", of: slope })),
      ],
      [0, sum<string>(root, scaled<string>(0.5, thick)), scaled<string>(0.5 * side, apart)],
      { matter: "wood" },
    );
  return {
    pieces: {
      handle: rodPiece(radius, gripLength, {
        matter: "wood",
        at: [0, middle, 0],
        turn: tilted("x", slope),
      }),
      heelFront: cheek(1),
      heelBack: cheek(-1),
    },
    sites: {
      grip: {
        at: [0, middle, 0],
        // `+Y` out to the tool's `+X`, and `+X` back along the grip.
        turn: [
          scaled<string>(Math.SQRT1_2, sine),
          scaled<string>(Math.SQRT1_2, sine),
          scaled<string>(-Math.SQRT1_2, cosine),
          scaled<string>(Math.SQRT1_2, cosine),
        ],
        surface: { type: "span", length: gripLength, radius },
        matter: "wood",
      },
    },
  };
}

/** The sheet with its teeth, along its `+X` from the point to the heel. */
function toothed(
  params: AutoMovieArchetypeHandSaw.IPartParams,
  { blade, bladeWidth, sheet }: Readonly<Record<"blade" | "bladeWidth" | "sheet", Measure>>,
): IObjectPart.IPiece["drawing"] {
  const teeth: number = builtCount(params.teeth ?? TEETH.count, 1);
  if (teeth === 0) return undefined;
  const front: Measure = scaled<string>(0.5, bladeWidth);
  const gullet: Measure = difference<string>(
    front,
    params.toothDepth ?? scaled<string>(TEETH.depth / teeth, blade),
  );
  const knot = (along: number, z: Measure): Sketch.ISection["outline"][number] => ({
    point: [scaled<string>(along - 0.5, blade), z],
    corner: true,
  });
  const outline: Sketch.ISection["outline"] = [
    knot(1, scaled<string>(-1, front)),
    knot(1, gullet),
    ...Array.from({ length: teeth }, (_, tooth) => [
      knot(1 - (tooth + 0.5) / teeth, front),
      knot(1 - (tooth + 1) / teeth, gullet),
    ]).flat(),
    knot(0, scaled<string>(-1, front)),
  ];
  return Sketch.loft<string>([
    Sketch.section<string>(scaled<string>(-0.5, sheet), outline),
    Sketch.section<string>(scaled<string>(0.5, sheet), outline),
  ]);
}
