import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeFaceMask } from "../../models/props/equipment/AutoMovieArchetypeFaceMask";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { FACE_MASK_BUILD } from "./FACE_MASK_BUILD";
import { FACE_MASK_COLORS } from "./FACE_MASK_COLORS";
import { FACE_MASK_FORMS } from "./FACE_MASK_FORMS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A surgical, cloth or respirator face mask with inner face at `z = 0`, chin at `y = 0`, front `+Z`. */
export function declareFaceMaskPart(
  params: AutoMovieArchetypeFaceMask.IPartParams,
  reference: typeof AutoMovieArchetypeFaceMask.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeFaceMask.Kind = params.kind ?? "pleatedSurgical";
  const form: AutoMovieArchetypeFaceMask.IForm = params.form ?? FACE_MASK_FORMS[kind];
  const { size, kg } = ownSizes(reference[kind], params, [params.build]);
  const build = { ...FACE_MASK_BUILD, ...params.build };
  const colors = { ...FACE_MASK_COLORS[kind], ...params.colors };
  const { width, height, depth, thickness, loopReach } = size;

  const halfW: Measure = times(0.5, width);
  const west: Measure = times(-1, halfW);
  const halfH: Measure = times(0.5, height);
  const lowerY: Measure = times(build.loops.lower, height);
  const upperY: Measure = times(build.loops.upper, height);
  const middleZ: Measure = times(build.ends, plus(depth, thickness));
  const wireR: Measure = times(0.5 * build.wire.width, thickness);
  const cup: boolean = form.shell === "cup";
  const seamed: boolean = form.shell === "seamed";

  const spread = (share: number): number => {
    if (!cup) return 0.5;
    const ord: number = 2 * share - 1;
    return 0.5 * Math.sqrt(1 - ord * ord);
  };
  const highShare: number = spread(build.loops.upper);
  const lowShare: number = spread(build.loops.lower);

  const front = (
    y: Measure,
    z: Measure,
    cheek: Measure,
  ): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelPoint, string>[] => [
    { x: west, y, z: cheek },
    ...(seamed
      ? [{ x: 0, y, z }]
      : [
          { x: times(-0.5 * build.front, width), y, z },
          { x: times(0.5 * build.front, width), y, z },
        ]),
    { x: halfW, y, z: cheek },
  ];

  const levels: readonly (readonly [Measure, Measure])[] = [
    [0, seamed ? middleZ : thickness],
    [halfH, depth],
    [height, seamed ? middleZ : thickness],
  ];

  const pieces: Record<string, IObjectPart.IPiece> = {
    shell: cup
      ? {
          shape: {
            type: "dome",
            radii: { x: halfW, y: depth, z: halfH },
            wall: thickness,
            latitude: { from: 0, to: 90 },
          },
          matter: "fabric",
          volume: product<string>(Math.PI, 0.5, width, height, thickness),
          color: colors.shell,
          at: [0, halfH, 0],
          turn: tilted("x", 90),
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "x", ...params.sheet } }
            : {}),
        }
      : {
          shape: {
            type: "loft",
            outer: levels.map(([y, z]) => front(y, z, thickness)),
            inner: levels.map(([y, z]) => front(y, less(z, thickness), 0)),
          },
          matter: "fabric",
          volume: product<string>(width, height, thickness),
          color: colors.shell,
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "x", ...params.sheet } }
            : {}),
        },
  };

  const noseZ: Measure = cup
    ? times(Math.sin((build.wire.lean * Math.PI) / 180), depth)
    : seamed
      ? middleZ
      : thickness;
  const noseY: Measure = cup
    ? plus(halfH, times(Math.cos((build.wire.lean * Math.PI) / 180), halfH))
    : less(height, wireR);

  pieces["noseWire"] = rodPiece(wireR, times(build.bridge, width), {
    matter: "steel",
    color: colors.wire,
    at: [0, noseY, plus(noseZ, wireR)],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });

  if (form.shell !== "cup" && form.pleated) {
    const pleatR: Measure = times(0.5 * build.pleatWidth, thickness);
    const pleatZ = (share: number): Measure => {
      const t: number = 1 - Math.abs(2 * share - 1);
      return plus(times(1 - t, thickness), times(t, depth));
    };
    for (const [name, share] of [
      ["pleatLower", build.pleats.lower],
      ["pleatMiddle", build.pleats.middle],
      ["pleatUpper", build.pleats.upper],
    ] as const) {
      pieces[name] = rodPiece(pleatR, times(build.pleatSpan, width), {
        matter: "fabric",
        color: colors.pleats,
        at: [0, times(share, height), pleatZ(share)],
        turn: OBJECT_TURNS.Y_TO_POS_X,
      });
    }
  }

  for (const [id, sign] of [
    ["loopLeft", 1],
    ["loopRight", -1],
  ] as const) {
    const backX: Measure = times(0.5 * sign, width);
    const backZ: Measure = times(-1, loopReach);
    pieces[id] = {
      shape: {
        type: "path",
        radius: build.cord,
        round: true,
        points: [
          { x: times(sign * highShare, width), y: upperY, z: 0 },
          { x: backX, y: upperY, z: backZ },
          { x: backX, y: lowerY, z: backZ },
          { x: times(sign * lowShare, width), y: lowerY, z: 0 },
        ],
      },
      matter: "fabric",
      volume: product<string>(
        Math.PI,
        build.cord * build.cord,
        plus(times(2, loopReach), less(upperY, lowerY)),
      ),
      color: colors.loops,
      ...(params.elastic !== undefined ? { yields: { type: "cord", matter: params.elastic } } : {}),
    };
  }

  const loopMidY: Measure = times(0.5, plus(lowerY, upperY));

  return declareObjectPart({
    kg,
    pieces,
    sites: {
      wear: {
        at: [0, halfH, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      topEdge: {
        at: [0, height, 0],
        surface: { type: "point" },
        matter: "fabric",
      },
      leftEarLoop: {
        at: [halfW, loopMidY, times(-1, loopReach)],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "span", length: less(upperY, lowerY), radius: build.cord },
        matter: "fabric",
      },
      rightEarLoop: {
        at: [west, loopMidY, times(-1, loopReach)],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "span", length: less(upperY, lowerY), radius: build.cord },
        matter: "fabric",
      },
      leftLoopUpper: {
        at: [times(highShare, width), upperY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      leftLoopLower: {
        at: [times(lowShare, width), lowerY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      rightLoopUpper: {
        at: [times(-highShare, width), upperY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      rightLoopLower: {
        at: [times(-lowShare, width), lowerY, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      noseBridge: {
        at: [0, noseY, plus(noseZ, times(2, wireR))],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "span",
          length: times(0.5 * build.bridge, width),
          radius: times(0.5 * (1 + build.wire.width), thickness),
        },
        matter: "steel",
      },
      chinEdge: {
        at: [0, 0, seamed ? less(middleZ, times(0.5, thickness)) : times(0.5, thickness)],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "span", length: times(build.chin, width), radius: times(0.5, thickness) },
        matter: "fabric",
      },
    },
  });
}
