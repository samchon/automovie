import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { FREESEWING_BODY } from "../garment-pattern/FREESEWING_BODY";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sectionLimits } from "../garment-pattern/sectionLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { BRIAN_BLOCK } from "./BRIAN_BLOCK";
import type { IShirtStyle } from "./IShirtStyle";
import { shirtArmhole } from "./shirtArmhole";
import { shirtCap } from "./shirtCap";
import { shirtNeck } from "./shirtNeck";
import { shirtPocket } from "./shirtPocket";
import { shirtStyle } from "./shirtStyle";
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
 *
 * @param style What the garment has besides, that of a shirt by default.
 */
export function declareShirt(
  location: IAutoMovieCompilerLocation,
  params: Shirt.IParams,
  style: IShirtStyle = shirtStyle(params),
): IAutoMovieGarmentDeclaration {
  const { name, neck, closed } = style;
  return {
    type: "garment",
    location,
    id: name,
    name,
    density: params.density,
    spacing: params.spacing,
    figures: [...figures(params), ...(neck?.figures ?? [])],
    pieces: [
      ...SIDES.flatMap((side) => pieces(params, side, style)),
      ...(neck?.pieces ?? []),
    ],
    unknowns: [
      // The height of each cap, which starts at the block's share of the girth
      // and keeps the underarm above the cuff.
      ...SIDES.map((side) => ({
        id: `${side}.cap`,
        from: `${side}.capStart`,
        below: `${side}.sleeveLength`,
      })),
      ...(neck?.unknowns ?? []),
    ],
    solve: [
      // The cap grows until it is as long as its armhole, `brian/src/sleevecap.mjs`
      // 10-23 and 135-141.
      ...SIDES.map((side) => ({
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
      ...(neck?.solve ?? []),
    ],
    seams: [
      ...(closed
        ? [sewRuns("front", "left.placket", "right.placket", ["front"])]
        : []),
      ...(neck?.seams ?? []),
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
    closures: [
      ...params.stations.map((y, i) => ({
        id: `placket.${i}`,
        left: { panel: "left.placket", point: { x: 0, y } },
        right: { panel: "right.placket", point: { x: 0, y } },
      })),
      ...(neck?.closures ?? []),
    ],
    sites: [...style.sites, ...(neck?.sites ?? [])],
    passages: SIDES.map((side) => ({
      opening: `${side}.cuff`,
      girth: (params[side] ?? params.left).passage,
    })),
    limits: [
      ...limits(params),
      ...(neck?.limits ?? []),
      ...(style.limits ?? []),
      // The side seam is drawn through the narrowest level alone.
      ...SIDES.flatMap((side) =>
        params.levels.map((_, i): IAutoMovieGarmentLimit => {
          const level: string = `${side}.level${i}`;
          return {
            path: `levels[${i}]`,
            when: { figure: `${level}.apart`, positive: true },
            value: {
              across: ["placket", ...FACES].map((id) => ({
                piece: `${side}.${id}`,
                point: { x: 0, y: figure(`${level}.height`) },
              })),
            },
            minimum: `${level}.width`,
            reason: "both quarters admit the eased arcs at each level",
          };
        }),
      ),
    ],
  };
}

/** One figure as a coordinate. */
function figure(name: string): IAutoMovieGarmentDeclaration.Coordinate {
  return { at: 0, plus: { [name]: 1 } };
}

/**
 * The levels of the torso, and each side's widths and sleeve sizes, by the lines
 * of the block that the pieces name.
 */
function figures(
  params: Shirt.IParams,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { torso, depth, frontDrop, backDrop, band } = params;
  const below = (length: number, share: number, part: number): IAutoMovieGarmentDeclaration.Formula => ({
    type: "sum", values: [length, { type: "product", values: [-share, part] }],
  });
  return [
    { id: "hemLevel", value: { type: "product", values: [-1, torso] } },
    { id: "underarm", value: below(torso, 1, depth) },
    { id: "pitchLevel", value: below(torso, 1 / 2, depth) },
    { id: "upperLevel", value: below(torso, 1 / 4, depth) },
    // `base.mjs` 181-183, a fifth of half the armhole's depth.
    { id: "tipLength", value: { type: "product", values: [depth, 1 / 2 / 5] } },
    { id: "front.neck", value: below(torso, 1, frontDrop) },
    { id: "back.neck", value: below(torso, 1, backDrop) },
    {
      id: "slopeTurn",
      value: below(180, 1, params.slope ?? FREESEWING_BODY.shoulderSlope),
    },
    {
      id: "deeper",
      value: {
        type: "product", values: [
          { type: "sum", values: GARMENT_QUARTERS.map((name) => sectionArc(params.chest, name)) },
          BRIAN_BLOCK.deeper,
        ],
      },
    },
    ...SIDES.flatMap((side): IAutoMovieGarmentDeclaration.IFigure[] => {
      const s: Shirt.ISide = params[side] ?? params.left;
      return [
        ...shirtWidths(params, side),
        {
          id: `${side}.sleeveX`,
          value: { type: "product", values: [side === "left" ? 1 : -1, s.shoulder] },
        },
        // The roll of the sleeve's pieces, along the arm from hanging down.
        {
          id: `${side}.roll`,
          value: {
            type: "product", values: [
              side === "left" ? 1 : -1,
              below(90, 1, s.lowered ?? 0),
            ],
          },
        },
        { id: `${side}.pitch`, value: { type: "product", values: [s.shoulder, BRIAN_BLOCK.pitch] } },
        { id: `${side}.girth`, value: { type: "sum", values: [s.arm, s.ease] } },
        {
          id: `${side}.capStart`,
          value: { type: "product", values: [`${side}.girth`, BRIAN_BLOCK.cap.height] },
        },
        // The cuff takes the rest of the sleeve's length.
        { id: `${side}.sleeveLength`, value: below(s.length, 1, band) },
        { id: `${side}.cuffHalf`, value: { type: "product", values: [s.cuff, 1 / 2] } },
        {
          id: `${side}.cuffTop`,
          value: { type: "sum", values: [s.length, GARMENT_STAND.cuff] },
        },
      ];
    }),
  ];
}

/** The face whose chart is not mirrored walks the side up. */
function sewSide(params: Shirt.IParams, side: Side): IAutoMovieGarmentSeam {
  const [a, b]: readonly Face[] = side === "left" ? FACES : [...FACES].reverse();
  return sewRuns(
    `${side}.side`,
    `${side}.${a}`,
    `${side}.${b}`,
    params.levels.length ? ["side", "side.chest"] : ["side"],
  );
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
  style: IShirtStyle,
): IAutoMovieGarmentDeclaration.IPiece[] {
  const { depth, placket, band, segments } = params;
  // The neck and the front edges are open unless something is sewn to them.
  const neckline = style.neck === undefined ? { opening: "neck" } : {};
  const edge = style.closed ? {} : { opening: `${side}.placket` };
  const { seam, neck, hem, cuff: rim } = params.allowance;
  const s: Shirt.ISide = params[side] ?? params.left;
  const out: number = side === "left" ? 1 : -1;
  const trunk = (face: Face, gap: number) => ({
    translation: {
      x: out * gap,
      y: figure("hemLevel"),
      z: GARMENT_STAND.bodice[face],
    },
    turn: { y: face === "front" ? 0 : 180 },
  });
  const arm = (face: Face, pivot: IAutoMovieGarmentDeclaration.Point) => ({
    pivot,
    translation: {
      x: figure(`${side}.sleeveX`),
      y: 0,
      z: GARMENT_STAND.sleeve[face],
    },
    turn: { y: face === "front" ? 0 : 180, z: figure(`${side}.roll`) },
  });
  const curve = { segments, allowance: seam };
  const front = shirtNeck(params, s.shoulder, "front");
  const half: IAutoMovieGarmentDeclaration.Coordinate = figure(
    `${side}.cuffHalf`,
  );
  // A level of the sleeve's chart, the cuff's share of the length below the
  // crown.
  const wrist: IAutoMovieGarmentDeclaration.Coordinate = {
    at: 0,
    plus: { [`${side}.sleeveLength`]: -1 },
    of: [{ measure: "y", from: { x: 0, y: 0 }, to: "crown", times: 1 }],
  };
  // A height on the side seam, shares of the narrowest level's and the
  // underarm's.
  const height = (
    waist: number,
    underarm: number = 0,
  ): IAutoMovieGarmentDeclaration.Coordinate => ({
    at: 0,
    plus: { [`${side}.waist.height`]: waist, underarm },
  });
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
          ...neckline,
        },
        {
          id: "front",
          from: "neckline",
          through: [...params.stations].reverse().map((y) => ({ x: 0, y })),
          allowance: seam,
          ...edge,
        },
      ],
    },
    ...FACES.flatMap((face): IAutoMovieGarmentDeclaration.IPiece[] => {
      const id: string = `${side}.${face}`;
      const isFront: boolean = face === "front";
      const mirror: boolean = isFront !== (side === "left");
      const centre: number = isFront ? placket : 0;
      const collar = isFront ? front : shirtNeck(params, s.shoulder, face);
      const cap = shirtCap(`${side}.girth`, `${side}.cap`, face);
      const hips = figure(`${side}.hem.${face}`);
      const waist = figure(`${side}.waist.${face}`);
      return [
        {
          id,
          grain: UP,
          mirror,
          // The facing stands between the front and the middle.
          placement: trunk(
            face,
            (isFront ? 2 : 1) * GARMENT_STAND.middle,
          ),
          points: [
            ...collar.points,
            ...shirtArmhole({ side, face, depth }),
            ...(params.breastPocket && id === "left.front"
              ? shirtPocket()
              : []),
          ],
          runs: [
            {
              id: "hem",
              from: { x: centre, y: 0 },
              allowance: hem,
              opening: "hem",
            },
            // `simon/src/front.mjs` 52-75. The back's side seam is the same.
            ...(params.levels.length === 0
              ? [
                  {
                    id: "side",
                    from: { x: hips, y: 0 },
                    allowance: seam,
                  },
                ]
              : [
                  {
                    id: "side",
                    from: { x: hips, y: 0 },
                    bend: [
                      { x: hips, y: height(1 / 4) },
                      { x: waist, y: height(1 / 2) },
                    ] as const,
                    ...curve,
                  },
                  {
                    id: "side.chest",
                    from: { x: waist, y: height(1) },
                    bend: [
                      { x: waist, y: height(1 / 2, 1 / 2) },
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
              ...neckline,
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
            { type: "point", id: "wrist", x: 0, y: wrist },
            { type: "point", id: "wristInner", x: half, y: wrist },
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
          placement: arm(face, { x: 0, y: figure(`${side}.cuffTop`) }),
          runs: [
            {
              id: "rim",
              from: { x: 0, y: 0 },
              segments,
              allowance: rim,
              opening: `${side}.cuff`,
            },
            { id: "inner", from: { x: half, y: 0 }, allowance: seam },
            {
              id: "band",
              from: { x: half, y: band },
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

function limits(params: Shirt.IParams): IAutoMovieGarmentLimit[] {
  const { torso, depth, halfNeck, placket, stations } = params;
  const eases = { reason: "an ease is a finite length" };
  const cuts = { minimum: 0, reason: "a cut line lies outside its stitch line" };
  return [
    ...garmentLimits("", params, ["torso", "halfNeck", "band", "density"], {
      above: 0,
      reason: "a measure is positive",
    }),
    {
      path: "segments",
      value: params.segments,
      minimum: 2,
      maximum: 4096,
      reason: "straight pieces are a whole number from 2 to 4096",
    },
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
    ...sectionLimits("chest", params.chest),
    ...garmentLimits("chestEase", params.chestEase, GARMENT_QUARTERS, eases),
    ...sectionLimits("hip", params.hip),
    ...garmentLimits("hipEase", params.hipEase, GARMENT_QUARTERS, eases),
    ...params.levels.flatMap((level, i) => [
      {
        path: `levels[${i}].drop`,
        value: level.drop,
        above: params.levels[i - 1]?.drop ?? 0,
        below: "underarm",
        reason: "each level lies below the last, between the armhole and the hem",
      },
      ...sectionLimits(`levels[${i}].arcs`, level.arcs),
      ...garmentLimits(`levels[${i}].ease`, level.ease, GARMENT_QUARTERS, eases),
    ]),
    ...stations.map((y, i) => ({
      path: `stations[${i}]`,
      value: y,
      above: stations[i - 1] ?? 0,
      below: "front.neck",
      reason: "each button lies above the last, inside the facing",
    })),
    ...SIDES.flatMap((side): IAutoMovieGarmentLimit[] => {
      const s: Shirt.ISide = params[side] ?? params.left;
      const waisted: boolean = params.levels.length > 0;
      return [
        // `simon/src/shared.mjs` 9-10.
        ...(waisted
          ? [
              {
                path: "levels",
                value: figure(`${side}.waist.out`),
                maximum: 0,
                reason: "the pattern fits no waist wider than the chest",
              },
            ]
          : []),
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
          value: figure(`${side}.pitch`),
          above: halfNeck,
          reason: "the shoulder ends outside the neck",
        },
        ...FACES.flatMap((face): IAutoMovieGarmentLimit[] => [
          {
            path: `${side}.shoulder`,
            value: figure(`${side}.pitch`),
            below: `${side}.chest.${face}`,
            reason: "the armhole runs out from its pitch to the underarm",
          },
          ...(waisted ? ["hem", "waist"] : ["hem"]).map((level) => ({
            path: `${side}.${face}`,
            value: figure(`${side}.${level}.${face}`),
            above: face === "front" ? placket : 0,
            reason: "a quarter is left once both side seams are equal",
          })),
        ]),
      ];
    }),
  ];
}
