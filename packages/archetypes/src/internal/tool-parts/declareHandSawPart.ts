import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHandSaw } from "../../models/props/tool/AutoMovieArchetypeHandSaw";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { pieceLeaf } from "../object-parts/pieceLeaf";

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
  const heel = heelOf(params, size, root, kg !== undefined);
  return declareObjectPart({
    groups: [toothed(params, size)],
    kg,
    pieces: {
      blade: {
        // Its `+Y` lies across the sheet, so that the drawing can follow the teeth.
        ...boxPiece([blade, sheet, bladeWidth], {
          matter: "steel",
          at: [0, sum<string>(root, scaled<string>(0.5, blade)), 0],
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        }),
      },
      ...heel.pieces,
    },
    components: { handle: heel.handle },
    sites: {
      face: {
        at: [0, sum<string>(root, scaled<string>(0.5, blade)), front],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        surface: { type: "rectangle", width: blade, depth: sheet },
        matter: "steel",
      },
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
  weighed: boolean,
): { pieces: Record<string, IObjectPart.IPiece>; handle: IObjectPart.IComponent } {
  if (params.handle !== undefined)
    return {
      pieces: {},
      handle: {
        part: params.handle,
        at: [0, root, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        sites: { grip: "grip" },
      },
    };
  const { length, bladeWidth, gripDiameter, gripLength } = size;
  const radius: Measure = scaled<string>(0.5, gripDiameter);
  const middle: Measure = scaled<string>(0.5, root);
  const half: Measure = scaled<string>(0.5, gripLength);
  const reach: Measure = difference<string>(half, radius);
  const onGrip = (side: 1 | -1, distance: Measure) => ({
    part: null,
    offset: { y: middle },
    facing: { out: { x: 0, y: scaled<string>(-1, bladeWidth), z: length } },
    reach: { y: scaled<string>(side, distance) },
  });
  const thick: Measure = params.cheekDiameter ?? scaled<string>(CHEEK.diameter, gripDiameter);
  const apart: Measure = params.cheekSpacing ?? scaled<string>(CHEEK.spacing, bladeWidth);
  const cheek = (side: 1 | -1): IObjectPart.IPiece => ({
    matter: "wood",
    shape: {
      type: "strut",
      radius: scaled<string>(0.5, thick),
      from: onGrip(side, reach),
      to: {
        part: null,
        offset: { y: sum<string>(root, scaled<string>(0.5, thick)), z: scaled<string>(scaled<string>(0.5, side), apart) },
      },
    },
  });
  const bar = pieceLeaf({
    matter: "wood",
    shape: { type: "strut", radius, from: onGrip(-1, half), to: onGrip(1, half) },
  }, weighed);
  return {
    pieces: { heelFront: cheek(1), heelBack: cheek(-1) },
    handle: {
      part: {
        ...bar,
        sites: {
          grip: {
            frame: {
              type: "facing",
              xyz: [0, middle, 0],
              out: [1, 0, 0],
              along: [0, bladeWidth, scaled<string>(-1, length)],
            },
            surface: { type: "span", length: gripLength, radius },
            material: "wood",
          },
        },
      },
      sites: { grip: "grip" },
    },
  };
}

/** The sheet with its teeth, along its `+X` from the point to the heel. */
function toothed(
  params: AutoMovieArchetypeHandSaw.IPartParams,
  { blade, bladeWidth, sheet }: Readonly<Record<"blade" | "bladeWidth" | "sheet", Measure>>,
): IObjectPart.IGroup {
  const teeth = { dimension: "{tooth.count}" };
  const tooth = { dimension: "{tooth}" };
  const front: Measure = scaled<string>(0.5, bladeWidth);
  const gullet: Measure = difference<string>(
    front,
    params.toothDepth ?? MEASURE.times(MEASURE.over(TEETH.depth, teeth), blade),
  );
  const knot = (along: Measure, z: Measure): AutoMovieArchetypeSketch.ISection["outline"][number] => ({
    point: [MEASURE.times(MEASURE.less(along, 0.5), blade), z],
    corner: true,
  });
  const outline: AutoMovieArchetypeSketch.ISection["outline"] = [
    knot(1, scaled<string>(-1, front)),
    knot(1, gullet),
  ];
  const bladeDrawing = AutoMovieArchetypeSketch.loft<string>([
    AutoMovieArchetypeSketch.section<string>(scaled<string>(-0.5, sheet), outline),
    AutoMovieArchetypeSketch.section<string>(scaled<string>(0.5, sheet), outline),
  ]);
  return {
    index: "tooth",
    count: {
      name: "teeth", value: params.teeth ?? TEETH.count, least: 1,
      reason: "A cutting edge needs teeth.",
    },
    atFirst: { childDrawings: { blade: bladeDrawing } },
    each: {
      childLoftOutlines: {
        blade: [
          knot(MEASURE.less(1, MEASURE.over(MEASURE.plus(tooth, 0.5), teeth)), front),
          knot(MEASURE.less(1, MEASURE.over(MEASURE.plus(tooth, 1), teeth)), gullet),
        ],
      },
    },
    atLast: { childLoftOutlines: { blade: [knot(0, scaled<string>(-1, front))] } },
  };
}
