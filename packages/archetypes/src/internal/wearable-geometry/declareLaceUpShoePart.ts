import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRoundSection,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeLaceUpShoe } from "../../models/props/equipment/AutoMovieArchetypeLaceUpShoe";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { tilted } from "../object-parts/tilted";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { torusPiece } from "../stand-forms/torusPiece";
import { LACE_UP_SHOE_COLORS } from "./LACE_UP_SHOE_COLORS";
import { LACE_UP_SHOE_TOE } from "./LACE_UP_SHOE_TOE";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const SIDES = [
  { side: "left", sign: 1, lace: "leftLaceMouth" },
  { side: "right", sign: -1, lace: "rightLaceMouth" },
] as const;

/** A lace-up shoe resting on its sole at `y = 0`, toe toward `+Z`, with hinged toe flex. */
export function declareLaceUpShoePart(
  params: AutoMovieArchetypeLaceUpShoe.IPartParams,
  reference: typeof AutoMovieArchetypeLaceUpShoe.REFERENCE,
): IAutoMoviePartAssembly {
  const rows: number = params.rows ?? 3;
  const toeBend: number = params.toeBend ?? 60;
  const { size, kg } = ownSizes(reference, params, [
    params.heelWidth,
    params.heelDepth,
    params.ball,
    params.vamp,
    params.railWidth,
    params.railReach,
    params.railEnds,
    params.tipWidth,
    params.tabWidth,
    params.tongueWidth,
    params.tongueLength,
    params.eyeletReach,
    params.eyeletBack,
    params.eyeletPitch,
  ]);
  const colors = { ...LACE_UP_SHOE_COLORS, ...params.colors };
  const {
    length,
    width,
    soleThickness: sole,
    wall,
    collarHeight: collar,
    instepHeight: instep,
    toeHeight,
    railHeight,
    tongueThickness,
    eyeletBore: bore,
    eyeletWire: wire,
    heelSeat,
  } = size;

  const heelWidth: Measure = params.heelWidth ?? times(0.9, width);
  const heelDepth: Measure = params.heelDepth ?? times(0.16, length);
  const ball: Measure = params.ball ?? times(0.2, length);
  const vamp: Measure = params.vamp ?? times(0.1, length);
  const railWidth: Measure = params.railWidth ?? times(0.1, width);
  const railReach: Measure = params.railReach ?? times(0.42, width);
  const railEnds: Measure = params.railEnds ?? times(0.1, length);
  const tipWidth: Measure = params.tipWidth ?? times(0.1, width);
  const tabWidth: Measure = params.tabWidth ?? times(3, wire);
  const tongueWidth: Measure = params.tongueWidth ?? times(0.31, width);
  const tongueLength: Measure = params.tongueLength ?? times(0.27, length);
  const eyeletReach: Measure = params.eyeletReach ?? times(0.217, width);
  const eyeletBack: Measure = params.eyeletBack ?? times(0.083, length);
  const eyeletPitch: Measure = params.eyeletPitch ?? times(0.057, length);

  const halfWidth: Measure = times(0.5, width);
  const halfHeel: Measure = times(0.5, heelWidth);
  const halfLength: Measure = times(0.5, length);
  const toeDepth: Measure = less(halfLength, ball);
  const heelLine: Measure = less(heelDepth, halfLength);
  const eyeletY: Measure = plus(collar, railHeight);
  const rear: Measure = times(-1, eyeletBack);
  const rowSpan: Measure = times(rows - 1, eyeletPitch);
  const throat: Measure = less(plus(vamp, wall), tongueLength);
  const heelInside: Measure = less(wall, halfLength);

  const heel = {
    center: { x: 0, y: heelLine },
    radii: { x: halfHeel, y: heelDepth },
    from: 180,
    to: 360,
    segments: 12,
  } as const;

  const rise = (ahead: number): Measure =>
    plus(less(instep, sole), times(ahead, less(toeHeight, instep)));

  const arch = (
    z: Measure,
    half: Measure,
    ahead: number,
    inner: boolean,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelRoundSection, string> => {
    const high: Measure = rise(ahead);
    return {
      y: times(-1, z),
      radius: inner
        ? { x: less(half, wall), z: less(high, wall) }
        : { x: half, z: high },
      arc: { from: 0, to: 180 },
      segments: 12,
    };
  };

  const toward = (ahead: number): Measure => plus(ball, times(ahead, toeDepth));
  const vault = (inner: boolean) =>
    LACE_UP_SHOE_TOE.map(({ ahead, wide }) =>
      arch(toward(ahead), times(wide, halfWidth), ahead, inner),
    ).reverse();
  const cover = (inner: boolean) => [
    arch(ball, halfWidth, 0, inner),
    arch(vamp, halfWidth, 0, inner),
  ];

  const quarterH: Measure = less(collar, sole);
  const quarterMidY: Measure = times(0.5, plus(collar, sole));

  const pieces: Record<string, IObjectPart.IPiece> = {
    sole: {
      shape: {
        type: "extrusion",
        depth: sole,
        outer: [
          heel,
          { x: halfWidth, y: vamp },
          { x: halfWidth, y: ball },
          { x: times(-1, halfWidth), y: ball },
          { x: times(-1, halfWidth), y: vamp },
        ],
      },
      matter: "rubber",
      volume: product<string>(width, plus(halfLength, ball), sole, 0.8),
      color: colors.sole,
      at: [0, times(0.5, sole), 0],
      turn: tilted("x", 90),
    },
    "toe-sole": {
      shape: {
        type: "extrusion",
        depth: sole,
        outer: [
          {
            center: { x: 0, y: ball },
            radii: { x: halfWidth, y: toeDepth },
            from: 0,
            to: 180,
            segments: 12,
          },
        ],
      },
      matter: "rubber",
      volume: product<string>(Math.PI, 0.5, halfWidth, toeDepth, sole),
      color: colors.sole,
      at: [0, times(0.5, sole), 0],
      turn: tilted("x", 90),
      on: "toes",
    },
    "ball-upper": {
      shape: { type: "loft", outer: cover(false), inner: cover(true) },
      matter: "leather",
      volume: product<string>(width, less(ball, vamp), wall, 2),
      color: colors.upper,
      at: [0, sole, 0],
      turn: tilted("x", -90),
    },
    "toe-upper": {
      shape: { type: "loft", outer: vault(false), inner: vault(true) },
      matter: "leather",
      volume: product<string>(width, toeDepth, wall, 2),
      color: colors.upper,
      at: [0, sole, 0],
      turn: tilted("x", -90),
      on: "toes",
    },
    "toe-cap": {
      shape: {
        type: "loft",
        outer: [arch(halfLength, times(0.5, tipWidth), 1, false), vault(false)[0]!],
      },
      matter: "leather",
      volume: product<string>(tipWidth, toeHeight, wall),
      color: colors.upper,
      at: [0, sole, 0],
      turn: tilted("x", -90),
      on: "toes",
    },
    "heel-counter": {
      shape: {
        type: "extrusion",
        depth: quarterH,
        outer: [heel],
        wall: { thickness: wall, open: true },
      },
      matter: "leather",
      volume: product<string>(Math.PI, halfHeel, quarterH, wall),
      color: colors.upper,
      at: [0, quarterMidY, 0],
      turn: tilted("x", 90),
    },
    "left-quarter": {
      shape: {
        type: "extrusion",
        depth: quarterH,
        outer: [
          { x: halfHeel, y: heelLine },
          { x: halfWidth, y: vamp },
        ],
        wall: { thickness: wall, open: true },
      },
      matter: "leather",
      volume: product<string>(less(vamp, heelLine), quarterH, wall),
      color: colors.upper,
      at: [0, quarterMidY, 0],
      turn: tilted("x", 90),
    },
    "right-quarter": {
      shape: {
        type: "extrusion",
        depth: quarterH,
        outer: [
          { x: times(-1, halfWidth), y: vamp },
          { x: times(-1, halfHeel), y: heelLine },
        ],
        wall: { thickness: wall, open: true },
      },
      matter: "leather",
      volume: product<string>(less(vamp, heelLine), quarterH, wall),
      color: colors.upper,
      at: [0, quarterMidY, 0],
      turn: tilted("x", 90),
    },
    tongue: boxPiece([tongueWidth, tongueThickness, tongueLength], {
      matter: "leather",
      color: colors.tongue,
      at: [0, plus(instep, times(0.5, tongueThickness)), less(plus(vamp, wall), times(0.5, tongueLength))],
    }),
  };

  for (const { side, sign } of SIDES) {
    pieces[`${side}-lace-rail`] = boxPiece([railWidth, railHeight, plus(rowSpan, railEnds)], {
      matter: "leather",
      color: colors.upper,
      at: [times(sign, railReach), plus(collar, times(0.5, railHeight)), plus(rear, times(0.5, rowSpan))],
    });
    for (let i: number = 0; i < rows; ++i) {
      const z: Measure = plus(rear, times(i, eyeletPitch));
      const eyeletR: Measure = plus(bore, wire);
      const eyeletX: Measure = times(sign, eyeletReach);
      const tabLen: Measure = less(railReach, plus(eyeletReach, bore));
      pieces[`${side}-eyelet-${i + 1}`] = torusPiece(eyeletR, wire, {
        matter: "steel",
        color: colors.eyelets,
        at: [eyeletX, eyeletY, z],
      });
      pieces[`${side}-eyelet-${i + 1}-tab`] = boxPiece(
        [tabLen, tabWidth, plus(times(2, bore), times(4, wire))],
        {
          matter: "leather",
          color: colors.upper,
          at: [times(sign, plus(plus(eyeletReach, bore), times(0.5, tabLen))), eyeletY, z],
        },
      );
    }
  }

  return declareObjectPart({
    kg,
    pieces: dressPieces(pieces, FITTING_DETAILS.laceUpShoe),
    moves: {
      toes: {
        type: "hinge",
        at: [0, 0, ball],
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        range: [0, toeBend],
      },
    },
    sites: {
      leftLaceMouth: {
        at: [eyeletReach, plus(eyeletY, wire), rear],
        surface: { type: "round", radius: bore },
        matter: "steel",
      },
      rightLaceMouth: {
        at: [times(-1, eyeletReach), plus(eyeletY, wire), rear],
        surface: { type: "round", radius: bore },
        matter: "steel",
      },
      wear: {
        at: [0, sole, plus(heelInside, heelSeat)],
        surface: { type: "point" },
        matter: "rubber",
      },
      mouth: {
        at: [0, collar, times(0.5, plus(heelInside, throat))],
        surface: {
          type: "rectangle",
          width: times(2, less(halfHeel, wall)),
          depth: less(throat, heelInside),
        },
        matter: "leather",
      },
    },
  });
}
