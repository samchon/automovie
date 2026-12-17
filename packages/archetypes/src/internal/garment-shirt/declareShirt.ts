import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../garment/AutoMovieArchetypeShirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { BRIAN_BLOCK } from "./BRIAN_BLOCK";
import { shirtArmhole } from "./shirtArmhole";
import { shirtCap } from "./shirtCap";
import { shirtNeck } from "./shirtNeck";
import { shirtWidths } from "./shirtWidths";

type Face = "front" | "back";
type Side = "left" | "right";

const FACES: readonly Face[] = ["front", "back"];
const SIDES: readonly Side[] = ["left", "right"];
const UP = { x: 0, y: 1 };

/** Each from the underarm up. */
const ARMHOLE = ["armhole", "armhole.pitch", "armhole.shoulder"] as const;
const CAP = ["cap", "cap.pitch", "cap.crown"] as const;

/**
 * An open-front shirt: a facing, a front, a back, two sleeve halves and two cuff
 * halves on each side, the hem along `Y = 0` and each torso piece measured
 * outward from its centre line.
 *
 * The pieces follow FreeSewing's shirt, `designs/simon` on `designs/brian` of
 * freesewing/freesewing `8a8de5a271` (MIT, Joost De Cock), whose lines the steps
 * name. Its sleeve lies here in two halves along its centre line.
 */
export function declareShirt(params: Shirt.IParams): IAutoMovieGarmentDeclaration {
  return {
    name: "shirt",
    density: params.density,
    spacing: params.spacing,
    pieces: SIDES.flatMap((side) => pieces(params, side)),
    unknowns: SIDES.map((side) => {
      const { arm, ease, length } = params[side] ?? params.left;
      return {
        id: `${side}.cap`,
        from: 1,
        // The underarm stays above the cuff.
        below: (length - params.band) / (BRIAN_BLOCK.cap.height * (arm + ease)),
      };
    }),
    // The cap grows until it is as long as its armhole, `brian/src/sleevecap.mjs`
    // 10-23 and 135-141.
    solve: SIDES.map((side) => ({
      unknowns: [`${side}.cap`],
      lengths: [
        {
          runs: FACES.flatMap((face) =>
            CAP.map((run) => ({ piece: `${side}.${face}.sleeve`, run })),
          ),
          equals: {
            runs: FACES.flatMap((face) =>
              ARMHOLE.map((run) => ({ piece: `${side}.${face}`, run })),
            ),
          },
        },
      ],
    })),
    seams: [
      sewRuns("back", "left.back", "right.back", ["centre"]),
      ...SIDES.flatMap((side) => [
        sewRuns(
          `${side}.placket`,
          `${side}.placket`,
          `${side}.front`,
          ["join"],
          ["centre"],
        ),
        sewSide(params, side),
        sewRuns(`${side}.shoulder`, `${side}.front`, `${side}.back`, ["shoulder"]),
        sewArmhole(side),
        ...["sleeve", "cuff"].flatMap((part) =>
          ["inner", "outer"].map((run) =>
            sewRuns(
              `${side}.${part}.${run}`,
              `${side}.front.${part}`,
              `${side}.back.${part}`,
              [run],
            ),
          ),
        ),
        ...FACES.map((face) => `${side}.${face}`).map((id) =>
          sewRuns(`${id}.band`, `${id}.sleeve`, `${id}.cuff`, ["band"]),
        ),
      ]),
    ],
    closures: params.stations.map((y, i) => ({
      id: `placket.${i}`,
      left: { panel: "left.placket", point: { x: 0, y } },
      right: { panel: "right.placket", point: { x: 0, y } },
    })),
    passages: SIDES.map((side) => ({
      opening: `${side}.cuff`,
      girth: (params[side] ?? params.left).passage,
    })),
    limits: [
      ...limits(params),
      // The side seam is drawn through the narrowest level alone.
      ...SIDES.flatMap((side) =>
        params.levels.flatMap(({ drop, arcs, ease }, i) =>
          params.torso - params.depth - drop === shirtWidths(params, side).waist?.height
            ? []
            : [
                {
                  path: `levels[${i}]`,
                  value: {
                    across: ["placket", ...FACES].map((id) => ({
                      piece: `${side}.${id}`,
                      point: { x: 0, y: params.torso - params.depth - drop },
                    })),
                  },
                  minimum: quarters(side).reduce(
                    (sum, name) => sum + arcs[name] + ease[name],
                    0,
                  ),
                  reason: "both quarters admit the eased arcs at each level",
                },
              ],
        ),
      ),
    ],
  };
}

/** One side's quarters, the front one first. */
function quarters(side: Side): readonly (keyof Shirt.IQuarters)[] {
  return side === "left"
    ? ["frontLeft", "backLeft"]
    : ["frontRight", "backRight"];
}

/** The side seam's runs from the hem up. */
function sideRuns(params: Shirt.IParams): readonly string[] {
  return params.levels.length ? ["side", "side.chest"] : ["side"];
}

/** The face whose chart is not mirrored walks the side up. */
function sewSide(params: Shirt.IParams, side: Side): IAutoMovieGarmentSeam {
  const [a, b]: readonly Face[] = side === "left" ? FACES : [...FACES].reverse();
  return sewRuns(`${side}.side`, `${side}.${a}`, `${side}.${b}`, sideRuns(params));
}

/**
 * Both armholes in one round from the underarm over the shoulder, against both
 * halves of the sleeve. The pitch of each face marks the cap, as
 * `simon/src/sleeve.mjs` 30 marks it.
 */
function sewArmhole(side: Side): IAutoMovieGarmentSeam {
  const round = (suffix: string, runs: readonly string[], forward: boolean) =>
    (side === "left" ? FACES : [...FACES].reverse()).flatMap((face, i) =>
      (i === 0 ? runs : [...runs].reverse()).map((edge) => ({
        panel: `${side}.${face}${suffix}`,
        edge,
        from: forward ? 0 : 1,
        to: forward ? 1 : 0,
      })),
    );
  return {
    id: `${side}.armhole`,
    a: round("", ARMHOLE, true),
    b: round(".sleeve", CAP, false),
    mark: true,
  };
}

/**
 * One side's pieces. They stand about the point midway between the shoulder
 * tips, the sleeves along the arm with their outer seam on top.
 */
function pieces(
  params: Shirt.IParams,
  side: Side,
): IAutoMovieGarmentDeclaration.IPiece[] {
  const { torso, depth, placket, band, segments } = params;
  const { seam, neck, hem, cuff: rim } = params.allowance;
  const s: Shirt.ISide = params[side] ?? params.left;
  const { chest, hem: hips, waist } = shirtWidths(params, side);
  const girth: number = s.arm + s.ease;
  const out: number = side === "left" ? 1 : -1;
  const trunk = (face: Face, gap: number) => ({
    translation: {
      x: out * gap,
      y: -torso,
      z: GARMENT_STAND.bodice[face],
    },
    turn: { y: face === "front" ? 0 : 180 },
  });
  const arm = (face: Face, pivot: IAutoMovieGarmentDeclaration.Point) => ({
    pivot,
    translation: { x: out * s.shoulder, y: 0, z: GARMENT_STAND.sleeve[face] },
    turn: { y: face === "front" ? 0 : 180, z: out * (90 - (s.lowered ?? 0)) },
  });
  const curve = { segments, allowance: seam };
  const front = shirtNeck(params, s.shoulder, "front");
  return [
    {
      id: `${side}.placket`,
      grain: UP,
      mirror: side === "right",
      placement: trunk("front", GARMENT_STAND.middle),
      points: front.points,
      // `simon/src/buttonplacket.mjs` 50-55.
      runs: [
        { id: "hem", from: { x: 0, y: 0 }, allowance: hem, opening: "hem" },
        { id: "join", from: { x: placket, y: 0 }, allowance: seam },
        {
          id: "neck",
          from: "facing",
          along: front.curve,
          segments,
          allowance: neck,
          opening: "neck",
        },
        {
          id: "front",
          from: "neckline",
          through: [...params.stations].reverse().map((y) => ({ x: 0, y })),
          allowance: seam,
          opening: `${side}.placket`,
        },
      ],
    },
    ...FACES.flatMap((face): IAutoMovieGarmentDeclaration.IPiece[] => {
      const id: string = `${side}.${face}`;
      const isFront: boolean = face === "front";
      const mirror: boolean = isFront !== (side === "left");
      const centre: number = isFront ? placket : 0;
      const collar = isFront ? front : shirtNeck(params, s.shoulder, face);
      const cap = shirtCap(girth, `${side}.cap`, face);
      const underarm: number = torso - depth;
      return [
        {
          id,
          grain: UP,
          mirror,
          // The facing stands between the front and the middle.
          placement: trunk(face, (isFront ? 2 : 1) * GARMENT_STAND.middle),
          points: [
            ...collar.points,
            ...shirtArmhole({
              torso,
              depth,
              shoulder: s.shoulder,
              chest: chest[face],
              deeper: isFront
                ? GARMENT_QUARTERS.reduce(
                    (sum, name) => sum + params.chest[name],
                    0,
                  ) * BRIAN_BLOCK.deeper
                : 0,
            }),
          ],
          runs: [
            {
              id: "hem",
              from: { x: centre, y: 0 },
              allowance: hem,
              opening: "hem",
            },
            // `simon/src/front.mjs` 52-75. The back's side seam is the same.
            ...(waist === undefined
              ? [
                  {
                    id: "side",
                    from: { x: hips[face], y: 0 },
                    allowance: seam,
                  },
                ]
              : [
                  {
                    id: "side",
                    from: { x: hips[face], y: 0 },
                    bend: [
                      { x: hips[face], y: waist.height / 4 },
                      { x: waist[face], y: waist.height / 2 },
                    ] as const,
                    ...curve,
                  },
                  {
                    id: "side.chest",
                    from: { x: waist[face], y: waist.height },
                    bend: [
                      { x: waist[face], y: (waist.height + underarm) / 2 },
                      "underarm",
                    ] as const,
                    ...curve,
                  },
                ]),
            // `simon/src/front.mjs` 76-80 and `brian/src/front.mjs` 70-73.
            {
              id: ARMHOLE[0],
              from: "underarm",
              bend: ["underarmHandle", "hollowBefore"],
              ...curve,
            },
            {
              id: ARMHOLE[1],
              from: "hollow",
              bend: ["hollowAfter", "pitchBefore"],
              // One mark apiece tells the two armholes apart.
              notches: [{ id: `${id}.balance`, at: 1 }],
              ...curve,
            },
            {
              id: ARMHOLE[2],
              from: "pitch",
              bend: ["pitchAfter", "tipHandle"],
              ...curve,
            },
            { id: "shoulder", from: "tip", allowance: seam },
            {
              id: "neck",
              from: "neck",
              along: collar.curve,
              segments,
              allowance: neck,
              opening: "neck",
            },
            {
              id: "centre",
              from: isFront ? "facing" : "neckline",
              allowance: seam,
            },
          ],
        },
        {
          id: `${id}.sleeve`,
          grain: UP,
          mirror: !mirror,
          placement: arm(face, "crown"),
          points: [
            ...cap.points,
            // `brian/src/sleeve.mjs` 33-49. The cuff takes the rest of the length.
            { type: "point", id: "wrist", x: 0, y: wrist(s.length - band) },
            {
              type: "point",
              id: "wristInner",
              x: s.cuff / 2,
              y: wrist(s.length - band),
            },
          ],
          runs: [
            { id: "band", from: "wrist", segments, allowance: seam },
            { id: "inner", from: "wristInner", allowance: seam },
            ...cap.runs.map((run) => ({ ...run, ...curve })),
            { id: "outer", from: "crown", allowance: seam },
          ],
        },
        {
          id: `${id}.cuff`,
          grain: UP,
          mirror: !mirror,
          placement: arm(face, { x: 0, y: s.length + GARMENT_STAND.cuff }),
          runs: [
            {
              id: "rim",
              from: { x: 0, y: 0 },
              segments,
              allowance: rim,
              opening: `${side}.cuff`,
            },
            { id: "inner", from: { x: s.cuff / 2, y: 0 }, allowance: seam },
            {
              id: "band",
              from: { x: s.cuff / 2, y: band },
              segments,
              allowance: seam,
            },
            { id: "outer", from: { x: 0, y: band }, allowance: seam },
          ],
        },
      ];
    }),
  ];
}

/** A level of the sleeve's chart, as far below the crown as stated. */
function wrist(below: number): IAutoMovieGarmentDeclaration.Coordinate {
  return {
    at: -below,
    of: [{ measure: "y", from: { x: 0, y: 0 }, to: "crown", times: 1 }],
  };
}

function limits(params: Shirt.IParams): IAutoMovieGarmentLimit[] {
  const { torso, depth, halfNeck, placket, stations } = params;
  const arcs = { above: 0, reason: "a skin arc is positive" };
  const eases = { reason: "an ease is a finite length" };
  const cuts = { minimum: 0, reason: "a cut line lies outside its stitch line" };
  return [
    ...garmentLimits("", params, ["torso", "halfNeck", "band", "density"], {
      above: 0,
      reason: "a measure is positive",
    }),
    ...(params.spacing === undefined
      ? []
      : [
          {
            path: "spacing",
            value: params.spacing,
            above: 0,
            reason: "a measure is positive",
          },
        ]),
    {
      path: "slope",
      value: params.slope ?? 0,
      minimum: 0,
      below: 90,
      reason: "a shoulder falls from the neck",
    },
    {
      path: "depth",
      value: depth,
      above: 0,
      below: torso,
      reason: "the armhole ends above the hem",
    },
    ...garmentLimits("", params, ["frontDrop", "backDrop"], {
      above: 0,
      below: depth,
      reason: "the neck ends above the armhole",
    }),
    {
      path: "placket",
      value: placket,
      above: 0,
      below: halfNeck,
      reason: "the facing is narrower than half the neck",
    },
    ...garmentLimits("allowance", params.allowance, ["seam", "neck", "hem", "cuff"], cuts),
    ...garmentLimits("chest", params.chest, GARMENT_QUARTERS, arcs),
    ...garmentLimits("chestEase", params.chestEase, GARMENT_QUARTERS, eases),
    ...garmentLimits("hip", params.hip, GARMENT_QUARTERS, arcs),
    ...garmentLimits("hipEase", params.hipEase, GARMENT_QUARTERS, eases),
    ...params.levels.flatMap((level, i) => [
      {
        path: `levels[${i}].drop`,
        value: level.drop,
        above: params.levels[i - 1]?.drop ?? 0,
        below: torso - depth,
        reason: "each level lies below the last, between the armhole and the hem",
      },
      ...garmentLimits(`levels[${i}].arcs`, level.arcs, GARMENT_QUARTERS, arcs),
      ...garmentLimits(`levels[${i}].ease`, level.ease, GARMENT_QUARTERS, eases),
    ]),
    ...stations.map((y, i) => ({
      path: `stations[${i}]`,
      value: y,
      above: stations[i - 1] ?? 0,
      below: torso - params.frontDrop,
      reason: "each button lies above the last, inside the facing",
    })),
    ...SIDES.flatMap((side) => {
      const s: Shirt.ISide = params[side] ?? params.left;
      const { chest, hem, waist } = shirtWidths(params, side);
      return [
        // `simon/src/shared.mjs` 9-10.
        ...(waist === undefined
          ? []
          : [
              {
                path: "levels",
                value: waist.out,
                maximum: 0,
                reason: "the pattern fits no waist wider than the chest",
              },
            ]),
        ...garmentLimits(side, s, ["arm", "length", "passage", "cuff"], {
          above: 0,
          reason: "a measure is positive",
        }),
        {
          path: `${side}.ease`,
          value: s.ease,
          minimum: 0,
          reason: "a sleeve is no tighter than its arm",
        },
        {
          path: `${side}.length`,
          value: s.length,
          above: params.band,
          reason: "the sleeve is longer than its cuff",
        },
        {
          path: `${side}.shoulder`,
          value: s.shoulder * BRIAN_BLOCK.pitch,
          above: halfNeck,
          reason: "the shoulder ends outside the neck",
        },
        ...FACES.flatMap((face) => [
          {
            path: `${side}.shoulder`,
            value: s.shoulder * BRIAN_BLOCK.pitch,
            below: chest[face],
            reason: "the armhole runs out from its pitch to the underarm",
          },
          ...[hem, ...(waist ? [waist] : [])].map((level) => ({
            path: `${side}.${face}`,
            value: level[face],
            above: face === "front" ? placket : 0,
            reason: "a quarter is left once both side seams are equal",
          })),
        ]),
      ];
    }),
  ];
}
