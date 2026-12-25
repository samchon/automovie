import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFold,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sectionLimits } from "../garment-pattern/sectionLimits";
import { segmentsLimit } from "../garment-pattern/segmentsLimit";
import { sewRuns } from "../garment-pattern/sewRuns";
import type { IShirtStyle } from "./IShirtStyle";
import { hemBandDepth } from "./hemBandDepth";
import { shirtArmhole } from "./shirtArmhole";
import { shirtBlock } from "./shirtBlock";
import { shirtBlockLimits } from "./shirtBlockLimits";
import { shirtCap } from "./shirtCap";
import { shirtNeck } from "./shirtNeck";
import { shirtPocket } from "./shirtPocket";
import { shirtStyle } from "./shirtStyle";
import { shirtWidths } from "./shirtWidths";
import { sideLevels } from "./sideLevels";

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
 * @param style What the garment has besides, that of a shirt by default.
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the pieces of its
 *   shirt on its body block. Its sleeve lies here in two halves along its centre line
 */
export function declareShirt(
  location: IAutoMovieCompilerLocation | undefined,
  params: Shirt.IDraft,
  style: IShirtStyle = shirtStyle(params),
): IAutoMovieGarmentDeclaration {
  const { name, neck, closed, sleeveless, attachedWaist, plies } = style;
  const hemDepth: number = attachedWaist ? 0 : hemBandDepth(params);
  const stations: readonly number[] = closed ? [] : (params.stations ?? []);
  const parts: readonly IGarmentPart[] = [
    ...(neck ? [neck] : []),
    ...(style.parts ?? []),
  ];
  return {
    type: "garment",
    location,
    id: name,
    name,
    density: params.density,
    fabric: params.fabric,
    spacing: params.spacing,
    figures: [...figures(params, sleeveless), ...parts.flatMap((part) => part.figures ?? [])],
    pieces: [
      ...SIDES.flatMap((side) => pieces(params, side, style)),
      ...parts.flatMap((part) => part.pieces),
    ],
    unknowns: [
      ...(typeof params.frontDrop === "number" ? []
        // The block starts as deep as half the neckline is wide.
        : [{ id: "front.neck", from: "front.neckStart", above: "underarm", below: "neckSide" }]),
      // The height of each cap, which starts at the block's share of the girth
      // and keeps the underarm above the cuff.
      ...(sleeveless
        ? []
        : SIDES.map((side) => ({
            id: `${side}.cap`,
            from: `${side}.capStart`,
            below: `${side}.sleeveLength`,
          }))),
      ...parts.flatMap((part) => part.unknowns ?? []),
    ],
    solve: [
      // The front is cut as deep as makes the neckline fit.
      ...(typeof params.frontDrop === "number" ? [] : [{
        unknowns: ["front.neck"],
        lengths: [{
          runs: SIDES.flatMap((side) => [
            { piece: `${side}.placket`, run: "neck" },
            ...(style.lapel?.gorge === undefined ? [] : [{ piece: `${side}.front`, run: "neck.lapel" }]),
            ...FACES.map((face) => ({ piece: `${side}.${face}`, run: "neck" })),
          ]),
          equals: params.frontDrop.neckline,
        }],
      }]),
      // The cap grows until it is as long as its armhole.
      ...(sleeveless
        ? []
        : SIDES.map((side) => ({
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
          }))),
      ...parts.flatMap((part) => part.solve ?? []),
    ],
    seams: [
      ...(closed
        ? [
            sewRuns("front", "left.placket", "right.placket", ["front"]),
            ...(hemDepth > 0
              ? [sewRuns("front.hem", "left.placket.hem", "right.placket.hem", ["front"])]
              : []),
          ]
        : []),
      ...parts.flatMap((part) => part.seams ?? []),
      sewRuns("back", "left.back", "right.back", ["centre"]),
      ...(hemDepth > 0
        ? [sewRuns("back.hem", "left.back.hem", "right.back.hem", ["centre"])]
        : []),
      ...SIDES.flatMap((side) => {
        const [a, b]: readonly Face[] = side === "left" ? FACES : [...FACES].reverse();
        return [
          sewRuns(
            `${side}.placket`,
            `${side}.placket`,
            `${side}.front`,
            ["join"],
            ["centre"],
          ),
          ...(hemDepth > 0
            ? [
                ...(closed
                  ? [
                      sewRuns(
                        `${side}.placket.hem`,
                        `${side}.placket.hem`,
                        `${side}.front.hem`,
                        ["join"],
                        ["centre"],
                      ),
                      sewRuns(
                        `${side}.placket.hem.band`,
                        `${side}.placket`,
                        `${side}.placket.hem`,
                        ["band"],
                      ),
                    ]
                  : [
                      sewRuns(
                        `${side}.placket.hem`,
                        `${side}.placket`,
                        `${side}.front.hem`,
                        ["join.hem"],
                        ["centre"],
                      ),
                    ]),
                sewRuns(`${side}.hem.side`, `${side}.${a}.hem`, `${side}.${b}.hem`, ["side"]),
                ...FACES.map((face) =>
                  sewRuns(`${side}.${face}.hem.band`, `${side}.${face}`, `${side}.${face}.hem`, ["band"]),
                ),
              ]
            : []),
          sewSide(params, side),
          sewRuns(`${side}.shoulder`, `${side}.front`, `${side}.back`, ["shoulder"]),
          ...(sleeveless
            ? []
            : [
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
        ];
      }),
    ],
    overlays: parts.flatMap((part) => part.overlays ?? []),
    folds: [
      ...(sleeveless ? [] : SIDES.flatMap((side) => rolled(params as Shirt.IParams, side))),
      ...parts.flatMap((part) => part.folds ?? []),
    ],
    closures: [
      ...stations.map((y, i) => ({
        id: `placket.${i}`,
        left: { panel: "left.placket", point: { x: 0, y } },
        right: { panel: "right.placket", point: { x: 0, y } },
      })),
      ...parts.flatMap((part) => part.closures ?? []),
    ],
    finishes: [
      ...(hemDepth > 0 || attachedWaist ? [] : [{ opening: "hem", plies: plies.hem }]),
      ...(sleeveless ? SIDES.map((side) => ({ opening: `${side}.armhole`, plies: plies.cuff })) : []),
      ...parts.flatMap((part) => part.finishes ?? []),
    ],
    sites: [...style.sites, ...parts.flatMap((part) => part.sites ?? [])],
    solids: [...(style.solids ?? []), ...parts.flatMap((part) => part.solids ?? [])],
    passages: sleeveless
      ? []
      : SIDES.map((side) => ({
          opening: `${side}.cuff`,
          girth: ((params as Shirt.IParams)[side] ?? (params as Shirt.IParams).left).passage,
        })),
    limits: [
      ...limits(params, style),
      ...parts.flatMap((part) => part.limits ?? []),
      ...(style.limits ?? []),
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
  params: Shirt.IDraft,
  sleeveless?: true,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { torso, depth, frontDrop, backDrop } = params;
  const block: Shirt.IBlock = shirtBlock(params);
  const below = (
    length: IAutoMovieGarmentDeclaration.Amount,
    share: number,
    part: number,
  ): IAutoMovieGarmentDeclaration.Formula => ({
    type: "sum",
    values: [length, { type: "product", values: [-share, part] }],
  });
  return [
    { id: "hemLevel", value: { type: "product", values: [-1, torso] } },
    { id: "underarm", value: below(torso, 1, depth) },
    { id: "sideDrop", value: below("underarm", 1, hemBandDepth(params)) },
    { id: "pitchLevel", value: below(torso, 1 / 2, depth) },
    { id: "upperLevel", value: below(torso, 1 / 4, depth) },
    // A fifth of half the armhole's depth.
    { id: "tipLength", value: { type: "product", values: [depth, 1 / 2 / 5] } },
    // How far the neck lies above the shoulders' tips. The two sides meet at the lower one.
    { id: "shoulderRise", value: {
      type: "product", values: [
        { type: "tan", degrees: params.slope },
        { type: "least", values: SIDES.map((side) => below((params[side] ?? params.left).shoulder, 1, params.halfNeck)) },
      ],
    } },
    // Both down from the height of the neck's sides.
    { id: "neckSide", value: { type: "sum", values: [torso, "shoulderRise"] } },
    typeof frontDrop === "number"
      ? { id: "front.neck", value: below("neckSide", 1, frontDrop) }
      : { id: "front.neckStart", value: below("neckSide", 1, params.halfNeck) },
    { id: "back.neck", value: { type: "sum", values: [torso, "shoulderRise", { type: "product", values: [-1, backDrop] }] } },
    {
      id: "slopeTurn",
      value: below(180, 1, params.slope),
    },
    {
      id: "deeper",
      value: {
        type: "product", values: [
          { type: "sum", values: GARMENT_QUARTERS.map((name) => sectionArc(params.chest, name)) },
          block.deeper,
        ],
      },
    },
    ...SIDES.flatMap((side): IAutoMovieGarmentDeclaration.IFigure[] => {
      const shoulder: number = (params[side] ?? params.left).shoulder;
      const base: IAutoMovieGarmentDeclaration.IFigure[] = [
        ...shirtWidths(params, side),
        { id: `${side}.pitch`, value: { type: "product", values: [shoulder, block.pitch] } },
      ];
      if (sleeveless) return base;
      const s: Shirt.ISide = (params as Shirt.IParams)[side] ?? (params as Shirt.IParams).left;
      const band: number = (params as Shirt.IParams).band;
      return [
        ...base,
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
              below(90, 1, s.lowered),
            ],
          },
        },
        { id: `${side}.girth`, value: { type: "sum", values: [s.arm, s.ease] } },
        {
          id: `${side}.capStart`,
          value: { type: "product", values: [`${side}.girth`, block.cap.height] },
        },
        // The cuff takes the rest of the sleeve's length.
        { id: `${side}.sleeveLength`, value: below(s.length, 1, band) },
        { id: `${side}.cuffHalf`, value: { type: "product", values: [s.cuff, 1 / 2] } },
      ];
    }),
  ];
}

/**
 * The fold of a sleeve turned up over itself, across both of its halves: on the
 * cuff up to its seam, and on the sleeve beyond it.
 */
function rolled(params: Shirt.IParams, side: Side): IAutoMovieGarmentFold[] {
  const length: number | undefined = (params[side] ?? params.left).rolled;
  if (length === undefined) return [];
  return FACES.map((face) => ({
    id: `${side}.${face}.roll`,
    degrees: 180,
    ...(length > params.band
      ? { piece: `${side}.${face}.sleeve`, points: ["rollOuter", "rollInner"] }
      : {
          piece: `${side}.${face}.cuff`,
          points: [
            { x: 0, y: length },
            { x: figure(`${side}.cuffHalf`), y: length },
          ],
        }),
  }));
}

/** The face whose chart is not mirrored walks the side up. */
function sewSide(params: Shirt.IDraft, side: Side): IAutoMovieGarmentSeam {
  const [a, b]: readonly Face[] = side === "left"
    ? FACES
    : [...FACES].reverse();
  return sewRuns(
    `${side}.side`,
    `${side}.${a}`,
    `${side}.${b}`,
    ["side", ...sideLevels(params).map(({ run }) => run).reverse()],
  );
}

/**
 * Both armholes in one round from the underarm over the shoulder, against both halves of
 * the sleeve. The pitch of each face marks the cap.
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
  params: Shirt.IDraft,
  side: Side,
  style: IShirtStyle,
): IAutoMovieGarmentDeclaration.IPiece[] {
  const { depth, placket, segments } = params;
  const sleeveless: boolean = style.sleeveless === true;
  const attachedWaist: boolean = style.attachedWaist === true;
  const stations: readonly number[] = style.closed ? [] : (params.stations ?? []);
  // The neck and the front edges are open unless something is sewn to them.
  const neckline = style.neck === undefined ? { opening: "neck" } : {};
  const edge = style.closed ? {} : { opening: `${side}.placket` };
  const lap: number = style.lapped ? placket : 0;
  const { seam, neck, hem } = params.allowance;
  const rim: number = params.allowance.cuff ?? seam;
  const shoulder: number = (params[side] ?? params.left).shoulder;
  const s: Shirt.ISide | undefined = sleeveless
    ? undefined
    : ((params as Shirt.IParams)[side] ?? (params as Shirt.IParams).left);
  const band: number = params.band ?? 0;
  const out: number = side === "left" ? 1 : -1;
  const trunk = (face: Face, gap: number) => ({
    translation: {
      x: out * gap,
      y: figure("hemLevel"),
      z: GARMENT_STAND.bodice[face],
    },
    turn: { y: face === "front" ? 0 : 180 },
    around: "trunk" as const,
  });
  const arm = (face: Face, pivot: IAutoMovieGarmentDeclaration.Point) => ({
    pivot,
    translation: {
      x: figure(`${side}.sleeveX`),
      y: 0,
      z: GARMENT_STAND.sleeve[face],
    },
    turn: {
      x: -(s?.forward ?? 0),
      y: face === "front" ? 0 : 180,
      z: figure(`${side}.roll`),
    },
    around: `${side}Arm` as const,
  });
  // What a bent arm does not take of the sleeve's length starts above the shoulder.
  const slack: number = s === undefined || s.reach === undefined ? 0 : s.length - s.reach;
  const curve = { segments, allowance: seam };
  const front = shirtNeck(
    params,
    shoulder,
    "front",
    style.lapped === "lapel" ? lap : 0,
    !!style.lapel,
  );
  const gorge: number | undefined = style.lapel?.gorge;
  const half: IAutoMovieGarmentDeclaration.Coordinate = figure(
    `${side}.cuffHalf`,
  );
  // A level of the sleeve's chart, the cuff's share of the length below the
  // crown.
  const above = (rise: number): IAutoMovieGarmentDeclaration.Coordinate => ({
    at: rise,
    plus: { [`${side}.sleeveLength`]: -1 },
    of: [{ measure: "y", from: { x: 0, y: 0 }, to: "crown", times: 1 }],
  });
  const wrist: IAutoMovieGarmentDeclaration.Coordinate = above(0);
  // A roll within the cuff folds the cuff and leaves the sleeve whole.
  const past: number | undefined = s?.rolled !== undefined && s.rolled > band
    ? s.rolled - band
    : undefined;
  const levels = sideLevels(params);
  const hemDepth: number = attachedWaist ? 0 : hemBandDepth(params);
  const armholeOpening = sleeveless ? { opening: `${side}.armhole` } : {};
  return [
    {
      id: `${side}.placket`,
      grain: UP,
      plies: style.plies.placket,
      mirror: side === "right",
      placement: trunk("front", GARMENT_STAND.middle),
      points: front.points,
      // Both buttons and holes lie on the centre front, half the width of the stand from
      // its edge.
      runs: [
        ...(attachedWaist
          ? [
              { id: "waist", from: { x: -lap, y: 0 }, allowance: seam },
              { id: "join", from: { x: placket, y: 0 }, allowance: seam },
            ]
          : hemDepth > 0 && style.closed
            ? [
                { id: "band", from: { x: -lap, y: hemDepth }, allowance: seam },
                { id: "join", from: { x: placket, y: hemDepth }, allowance: seam },
              ]
            : [
                { id: "hem", from: { x: -lap, y: 0 }, allowance: hem, opening: "hem" },
                ...(hemDepth > 0
                  ? [
                      { id: "join.hem", from: { x: placket, y: 0 }, allowance: seam },
                      { id: "join", from: { x: placket, y: hemDepth }, allowance: seam },
                    ]
                  : [{ id: "join", from: { x: placket, y: 0 }, allowance: seam }]),
              ]),
        {
          id: "neck",
          from: "facing",
          along: front.curve,
          segments,
          allowance: neck,
          ...neckline,
        },
        ...(style.lapped === "stand" ? [{ id: "lap", from: "neckline", allowance: neck, ...neckline }] : []),
        {
          id: "front",
          ...(lap
            ? { from: style.lapped === "stand" ? { x: -lap, y: figure("front.neck") } : "neckline" }
            : { from: "neckline", through: [...stations].reverse().map((
              y,
            ) => ({ x: 0, y })) }),
          allowance: seam,
          ...edge,
        },
      ],
    },
    ...(hemDepth > 0 && style.closed
      ? [
          {
            id: `${side}.placket.hem`,
            grain: UP,
            plies: style.plies.hem,
            ...(params.hemFabric && { fabric: params.hemFabric }),
            mirror: side === "right",
            placement: trunk("front", GARMENT_STAND.middle),
            runs: [
              { id: "hem", from: { x: 0, y: 0 }, allowance: hem, opening: "hem" },
              { id: "join", from: { x: placket, y: 0 }, allowance: seam },
              { id: "band", from: { x: placket, y: hemDepth }, allowance: seam },
              { id: "front", from: { x: 0, y: hemDepth }, allowance: seam },
            ],
          },
        ]
      : []),
    ...FACES.flatMap((face): IAutoMovieGarmentDeclaration.IPiece[] => {
      const id: string = `${side}.${face}`;
      const isFront: boolean = face === "front";
      const mirror: boolean = isFront !== (side === "left");
      const centre: number = isFront ? placket : 0;
      const collar = isFront ? front : shirtNeck(params, shoulder, face);
      const cap = sleeveless ? undefined : shirtCap(shirtBlock(params).cap, `${side}.girth`, `${side}.cap`, face);
      const hips = figure(`${side}.hem.${face}`);
      // A place on the slope of a level, a height above it.
      const on = (level: string, up: number): IAutoMovieGarmentDeclaration.IPoint => ({
        x: { at: 0, plus: { [`${side}.${level}.${face}`]: 1, [`${side}.${level}.lean`]: -up } },
        y: { at: up, plus: { [`${side}.${level}.height`]: 1 } },
      });
      return [
        {
          id,
          grain: UP,
          mirror,
          // The two sides of the front stay apart until they are closed.
          placement: trunk(face, isFront ? GARMENT_STAND.middle : 0),
          points: [
            ...collar.points,
            ...(isFront && gorge !== undefined ? [{
              type: "cross" as const, id: "gorge", curve: collar.curve, y: { at: params.torso - gorge, plus: { shoulderRise: 1 } },
            }] : []),
            ...shirtArmhole({ side, face, depth }),
            ...(params.breastPocket && id === "left.front"
              ? shirtPocket(params)
              : []),
          ],
          ...(isFront && style.openings && { openings: style.openings[side] }),
          runs: [
            attachedWaist
              ? { id: "waist", from: { x: centre, y: 0 }, allowance: seam }
              : hemDepth > 0
                ? { id: "band", from: { x: centre, y: hemDepth }, allowance: seam }
                : {
                    id: "hem",
                    from: { x: centre, y: 0 },
                    allowance: hem,
                    opening: "hem",
                  },
            // The side seam runs through each level in place of the shirt's one. The back's
            // is the same.
            {
              id: "side",
              from: { x: hips, y: hemDepth },
              ...levels.slice(-1).map(({ id: level, below }) => ({
                bend: [{ x: hips, y: hemDepth + below / 4 }, on(level, -below / 2)] as const,
                segments,
              }))[0],
              allowance: seam,
            },
            ...levels.map(({ id: level, run, above }, i) => ({
              id: run,
              from: on(level, 0),
              bend: [
                on(level, above / 2),
                i === 0 ? "underarm" : on(levels[i - 1]!.id, -above / 2),
              ] as const,
              ...curve,
            })).reverse(),
            {
              id: ARMHOLE[0],
              from: "underarm",
              bend: ["underarmHandle", "hollowBefore"],
              ...curve,
              ...armholeOpening,
            },
            {
              id: ARMHOLE[1],
              from: "hollow",
              bend: ["hollowAfter", "pitchBefore"],
              // One mark apiece tells the two armholes apart.
              notches: [{ id: `${id}.balance`, at: 1 }],
              ...curve,
              ...armholeOpening,
            },
            {
              id: ARMHOLE[2],
              from: "pitch",
              bend: ["pitchAfter", "tipHandle"],
              ...curve,
              ...armholeOpening,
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
            ...(isFront && gorge !== undefined ? [{
              id: "neck.lapel", from: "gorge", along: collar.curve, segments, allowance: neck, ...neckline,
            }] : []),
            {
              id: "centre",
              from: isFront ? "facing" : "neckline",
              allowance: seam,
            },
          ],
        },
        ...(hemDepth > 0
          ? [
              {
                id: `${id}.hem`,
                grain: UP,
                plies: style.plies.hem,
                ...(params.hemFabric && { fabric: params.hemFabric }),
                mirror,
                placement: trunk(face, isFront ? GARMENT_STAND.middle : 0),
                runs: [
                  { id: "hem", from: { x: centre, y: 0 }, allowance: hem, opening: "hem" },
                  { id: "side", from: { x: hips, y: 0 }, allowance: seam },
                  { id: "band", from: { x: hips, y: hemDepth }, allowance: seam },
                  { id: "centre", from: { x: centre, y: hemDepth }, allowance: seam },
                ],
              },
            ]
          : []),
        ...(s && cap
          ? [
              {
                id: `${id}.sleeve`,
                grain: UP,
                mirror: !mirror,
                placement: arm(face, { x: 0, y: {
                  at: -slack, of: [{ measure: "y", from: { x: 0, y: 0 }, to: "crown", times: 1 }],
                } }),
                points: [
                  ...cap.points,
                  // The cuff takes the rest of the length.
                  { type: "point" as const, id: "wrist", x: 0, y: wrist },
                  { type: "point" as const, id: "wristInner", x: half, y: wrist },
                  // Where a sleeve that is rolled past its cuff folds.
                  ...(past !== undefined
                    ? ([
                        { type: "point" as const, id: "rollOuter", x: 0, y: above(past) },
                        {
                          type: "meet" as const,
                          id: "rollInner",
                          a: ["wristInner", `${face}.underarm`],
                          b: ["rollOuter", { x: half, y: above(past) }],
                        },
                      ] as const)
                    : []),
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
                plies: style.plies.cuff,
                fabric: params.cuffFabric,
                mirror: !mirror,
                placement: arm(face, { x: 0, y: s.length - slack }),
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
            ]
          : []),
      ];
    }),
  ];
}

function limits(params: Shirt.IDraft, style: IShirtStyle): IAutoMovieGarmentLimit[] {
  const { torso, depth, halfNeck, placket, frontDrop, backDrop } = params;
  const sleeveless: boolean = style.sleeveless === true;
  const stations: readonly number[] = style.closed ? [] : (params.stations ?? []);
  const hemDepth: number = style.attachedWaist ? 0 : hemBandDepth(params);
  const necklines = (
    drops: Readonly<Record<string, number>>,
  ): IAutoMovieGarmentLimit[] => Object.entries(drops).flatMap(
    ([path, drop]) => [
      {
        path,
        value: drop,
        above: 0,
        reason: "a neckline lies below the sides of the neck",
      },
      {
        path,
        value: { at: drop, plus: { shoulderRise: -1 } },
        below: depth,
        reason: "the neck ends above the armhole",
      },
    ],
  );
  const eases = { reason: "an ease is a finite length" };
  const cuts = {
    minimum: 0,
    reason: "a cut line lies outside its stitch line",
  };
  return [
    ...shirtBlockLimits(shirtBlock(params)),
    ...garmentLimits("", params, ["torso", "halfNeck", "density"], {
      above: 0,
      reason: "a measure is positive",
    }),
    ...(!sleeveless || params.band !== undefined
      ? [
          {
            path: "band",
            value: params.band ?? 0,
            above: 0,
            reason: "a measure is positive",
          },
        ]
      : []),
    ...(params.hemBand !== undefined
      ? [
          {
            path: "hemBand",
            value: params.hemBand,
            above: 0,
            below: "underarm",
            reason: "the hem band lies below the armhole",
          },
        ]
      : params.hemFabric !== undefined && !style.attachedWaist
        ? [
            {
              path: "band",
              value: params.band ?? 0,
              above: 0,
              below: "underarm",
              reason: "the hem band lies below the armhole",
            },
          ]
        : []),
    segmentsLimit(params.segments),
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
      value: params.slope,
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
    ...(typeof frontDrop === "number"
      ? necklines({ frontDrop, backDrop })
      : [
          ...necklines({ backDrop }),
          ...garmentLimits("frontDrop", frontDrop, ["neckline"], { above: 0, reason: "a measure is positive" }),
        ]),
    {
      path: "placket",
      value: placket,
      above: 0,
      below: halfNeck,
      reason: "the facing is narrower than half the neck",
    },
    ...garmentLimits("allowance", params.allowance, ["seam", "neck", "hem"], cuts),
    ...(params.allowance.cuff === undefined
      ? []
      : [{ path: "allowance.cuff", value: params.allowance.cuff, ...cuts }]),
    ...sectionLimits("chest", params.chest),
    ...garmentLimits("chestEase", params.chestEase, GARMENT_QUARTERS, eases),
    ...sectionLimits("hip", params.hip),
    ...garmentLimits("hipEase", params.hipEase, GARMENT_QUARTERS, eases),
    ...params.levels.flatMap((level, i) => [
      {
        path: `levels[${i}].drop`,
        value: level.drop,
        above: params.levels[i - 1]?.drop ?? 0,
        below: hemDepth > 0 ? "sideDrop" : "underarm",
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
      const s: Shirt.ISide | undefined = sleeveless
        ? undefined
        : ((params as Shirt.IParams)[side] ?? (params as Shirt.IParams).left);
      const band: number = params.band ?? 0;
      return [
        ...(s
          ? [
              ...garmentLimits(side, s, ["arm", "length", "passage", "cuff"], {
                above: 0,
                reason: "a measure is positive",
              }),
              ...garmentLimits(side, s, ["lowered", "forward"], {
                reason: "an arm is held at a finite angle",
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
                above: band,
                reason: "the sleeve is longer than its cuff",
              },
              ...(s.reach === undefined
                ? []
                : [{
                    path: `${side}.reach`,
                    value: s.reach,
                    above: band,
                    maximum: s.length,
                    reason: "an arm takes no more of a sleeve than its length",
                  }]),
              ...(s.rolled === undefined
                ? []
                : [
                    {
                      path: `${side}.rolled`,
                      value: s.rolled,
                      above: 0,
                      reason: "a sleeve is rolled up by a length",
                    },
                    {
                      path: `${side}.rolled`,
                      value: { at: s.rolled - band, plus: { [`${side}.cap`]: 1 } },
                      below: `${side}.sleeveLength`,
                      reason: "a rolled sleeve folds below the underarm",
                    },
                  ]),
            ]
          : []),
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
          ...["hem", ...sideLevels(params).map(({ id }) => id)].map((level) => ({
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
