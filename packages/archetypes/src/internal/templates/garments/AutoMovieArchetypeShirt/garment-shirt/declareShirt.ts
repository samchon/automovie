import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentDraft } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFold,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sectionLimits } from "../garment-pattern/sectionLimits";
import { segmentsLimit } from "../garment-pattern/segmentsLimit";
import { hemBandDepth } from "./hemBandDepth";
import { shirtArmhole } from "./shirtArmhole";
import { shirtBlock } from "./shirtBlock";
import { shirtBlockLimits } from "./shirtBlockLimits";
import { shirtCap } from "./shirtCap";
import { shirtNeck } from "./shirtNeck";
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
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  style: AutoMovieArchetypeShirt.IStyle = shirtStyle(params),
): IAutoMovieGarmentDeclaration {
  const { name, neck, closed, attachedWaist, plies } = style;
  const neckline = typeof params.frontDrop === "object" && "neckline" in params.frontDrop
    ? params.frontDrop.neckline
    : undefined;
  const sleeveless = params.sleeveless === true;
  const hemBand: number | undefined = attachedWaist ? undefined : hemBandDepth(params);
  const hemDepth: number = hemBand ?? 0;
  const stations: readonly IAutoMovieGarmentDeclaration.Formula[] = closed ? [] : (params.stations ?? []);
  const parts: readonly AutoMovieArchetypeShirt.IAddition[] = [
    ...(neck ? [neck] : []),
    ...(style.parts ?? []),
  ];
  const torso: AutoMovieArchetypeGarmentPiece.IPart = {
    figures: [
      ...figures(params, sleeveless, hemDepth),
      ...(neckline === undefined || typeof neckline === "number"
        ? []
        : [{ id: "frontDrop.neckline", value: neckline }]),
      ...stations.flatMap((y, i) => typeof y === "number" ? [] : [{ id: `station.${i}`, value: y }]),
      ...params.levels.flatMap((level, i) => typeof level.drop === "number" ? [] : [{ id: `levels.${i}.drop`, value: level.drop }]),
      ...(style.lapped ? [{ id: "front.lap", value: params.placket }] : []),
      ...(style.lapel?.gorge === undefined ? [] : [{ id: "front.gorge", value: style.lapel.gorge }]),
    ],
    unknowns: [
      ...(neckline === undefined ? []
        // The block starts as deep as half the neckline is wide.
        : [{ id: "front.neck", from: "front.neckStart", above: "underarm", below: "front.neckSide" }]),
      // The height of each cap, which starts at the block's share of the girth
      // and keeps the underarm above the cuff.
      ...(sleeveless
        ? []
        : SIDES.map((side) => ({
            id: `${side}.cap`,
            from: `${side}.capStart`,
            below: `${side}.sleeveLength`,
          }))),
    ],
    solve: [
      // The front is cut as deep as makes the neckline fit.
      ...(neckline === undefined ? [] : [{
        unknowns: ["front.neck"],
        lengths: [{
          runs: SIDES.flatMap((side) => [
            { piece: `${side}.placket`, run: "neck" },
            ...(style.lapel?.gorge === undefined ? [] : [{ piece: `${side}.front`, run: "neck.lapel" }]),
            ...FACES.map((face) => ({ piece: `${side}.${face}`, run: "neck" })),
          ]),
          equals: valueAmount(neckline, "frontDrop.neckline"),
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
    ],
    seams: [
      ...(closed
        ? [
            ...AutoMovieArchetypeGarmentSeam.sew({ id: "front", a: "left.placket", b: "right.placket", runs: ["front"] }).seams!,
            ...(hemBand !== undefined
              ? AutoMovieArchetypeGarmentSeam.sew({ id: "front.hem", a: "left.placket.hem", b: "right.placket.hem", runs: ["front"] }).seams!
              : []),
          ]
        : []),
      ...parts.flatMap((part) => part.seams ?? []),
      ...AutoMovieArchetypeGarmentSeam.sew({ id: "back", a: "left.back", b: "right.back", runs: ["centre"] }).seams!,
      ...(hemBand !== undefined
        ? AutoMovieArchetypeGarmentSeam.sew({ id: "back.hem", a: "left.back.hem", b: "right.back.hem", runs: ["centre"] }).seams!
        : []),
      ...SIDES.flatMap((side) => {
        const [a, b]: readonly Face[] = side === "left" ? FACES : [...FACES].reverse();
        return [
          ...AutoMovieArchetypeGarmentSeam.sew({
            id: `${side}.placket`,
            a: `${side}.placket`,
            b: `${side}.front`,
            runs: ["join"],
            others: ["centre"],
          }).seams!,
          ...(hemBand !== undefined
            ? [
                ...(closed
                  ? [
                      ...AutoMovieArchetypeGarmentSeam.sew({
                        id: `${side}.placket.hem`,
                        a: `${side}.placket.hem`,
                        b: `${side}.front.hem`,
                        runs: ["join"],
                        others: ["centre"],
                      }).seams!,
                      ...AutoMovieArchetypeGarmentSeam.sew({
                        id: `${side}.placket.hem.band`,
                        a: `${side}.placket`,
                        b: `${side}.placket.hem`,
                        runs: ["band"],
                      }).seams!,
                    ]
                  : [
                      ...AutoMovieArchetypeGarmentSeam.sew({
                        id: `${side}.placket.hem`,
                        a: `${side}.placket`,
                        b: `${side}.front.hem`,
                        runs: ["join.hem"],
                        others: ["centre"],
                      }).seams!,
                    ]),
                ...AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.hem.side`, a: `${side}.${a}.hem`, b: `${side}.${b}.hem`, runs: ["side"] }).seams!,
                ...FACES.flatMap((face) =>
                  AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.${face}.hem.band`, a: `${side}.${face}`, b: `${side}.${face}.hem`, runs: ["band"] }).seams!,
                ),
              ]
            : []),
          ...AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.side`, a: `${side}.${a}`, b: `${side}.${b}`, runs: ["side"] }).seams!,
          // The two faces have their own slopes, and the longer one is eased into the other.
          ...AutoMovieArchetypeGarmentSeam.sew({ id: `${side}.shoulder`, a: `${side}.front`, b: `${side}.back`, runs: ["shoulder"], ease: "spread" }).seams!,
          ...(sleeveless
            ? []
            : [
                sewArmhole(side),
                ...["sleeve", "cuff"].flatMap((part) =>
                  ["inner", "outer"].flatMap((run) =>
                    AutoMovieArchetypeGarmentSeam.sew({
                      id: `${side}.${part}.${run}`,
                      a: `${side}.front.${part}`,
                      b: `${side}.back.${part}`,
                      runs: [run],
                    }).seams!,
                  ),
                ),
                ...FACES.map((face) => `${side}.${face}`).flatMap((id) =>
                  AutoMovieArchetypeGarmentSeam.sew({ id: `${id}.band`, a: `${id}.sleeve`, b: `${id}.cuff`, runs: ["band"] }).seams!,
                ),
              ]),
        ];
      }),
    ],
    folds: [
      ...(sleeveless ? [] : SIDES.flatMap((side) => rolled(params as AutoMovieArchetypeShirt.IParams, side))),
    ],
    closures: [
      ...stations.map((y, i) => ({
        id: `placket.${i}`,
        left: { panel: "left.placket", point: { x: 0, y: valueCoord(y, `station.${i}`) } },
        right: { panel: "right.placket", point: { x: 0, y: valueCoord(y, `station.${i}`) } },
      })),
    ],
    finishes: [
      ...(hemBand !== undefined || attachedWaist ? [] : [{ opening: "hem", plies: plies.hem }]),
      ...(sleeveless ? SIDES.map((side) => ({ opening: `${side}.armhole`, plies: plies.cuff })) : []),
      // A neck to which nothing is sewn is bound as the armholes are.
      ...(neck ? [] : [{ opening: "neck", plies: plies.cuff }]),
    ],
    sites: style.sites,
    solids: style.solids,
    passages: params.sleeveless ? [] : SIDES.map((side) => {
      const arm: AutoMovieArchetypeShirt.ISide<IAutoMovieGarmentDeclaration.Formula> = params[side] ?? params.left;
      return {
        opening: `${side}.cuff`,
        girth: arm.passage,
        ...(arm.passageFit && { fit: arm.passageFit }),
      };
    }),
    limits: limits(params, style),
  };
  const shift = params.anchorDrop === undefined ? undefined : (
    part: AutoMovieArchetypeGarmentPiece.IPart,
  ): AutoMovieArchetypeGarmentPiece.IPart => ({
    ...part,
    pieces: part.pieces?.map((piece) =>
      piece.placement === undefined
        ? piece
        : {
            ...piece,
            placement: {
              ...piece.placement,
              translation: {
                ...piece.placement.translation,
                y: typeof piece.placement.translation.y === "number"
                  ? { at: piece.placement.translation.y, plus: { "anchor.drop": -1 } }
                  : {
                      ...piece.placement.translation.y,
                      plus: {
                        ...piece.placement.translation.y.plus,
                        "anchor.drop": -1,
                      },
                    },
              },
            },
          }),
  });
  const body = shift ? shift(torso) : torso;
  const sidePanels = SIDES.flatMap((side) => pieces(params, side, style)).map((piece) =>
    AutoMovieArchetypeGarmentPiece.panel(shift ? shift({ pieces: [piece] }).pieces![0]! : piece));
  const extraParts = parts.map(({ seams: _seams, ...part }) => shift ? shift(part) : part);
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id: name,
    density: params.density,
    fabric: params.fabric,
    spacing: params.spacing,
    parts: [
      body,
      ...sidePanels,
      // The front, trim seams and body seams keep their sewing order above.
      ...extraParts,
    ],
    passages: params.passages,
    limits: style.limits,
  });
}

/** One figure as a coordinate. */
function figure(name: string): IAutoMovieGarmentDeclaration.Coordinate {
  return { at: 0, plus: { [name]: 1 } };
}

/** Preserve numeric literals and reference a named figure for symbolic formulas. */
function valueCoord(
  value: IAutoMovieGarmentDeclaration.Formula,
  id: string,
): IAutoMovieGarmentDeclaration.Coordinate {
  return typeof value === "number" ? value : figure(id);
}

/** Preserve numeric literals and reference a named figure for symbolic amounts. */
function valueAmount(
  value: IAutoMovieGarmentDeclaration.Formula,
  id: string,
): IAutoMovieGarmentDeclaration.Amount {
  return typeof value === "number" ? value : id;
}

/**
 * The levels of the torso, and each side's widths and sleeve sizes, by the lines
 * of the block that the pieces name.
 */
function figures(
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  sleeveless: boolean,
  hemDepth: number,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { torso, depth, frontDrop, backDrop } = params;
  const block: AutoMovieArchetypeShirt.IBlock = shirtBlock(params);
  const below = (
    length: IAutoMovieGarmentDeclaration.Formula,
    share: number,
    part: IAutoMovieGarmentDeclaration.Formula,
  ): IAutoMovieGarmentDeclaration.Formula => ({
    type: "sum",
    values: [length, { type: "product", values: [-1, share, part] }],
  });
  return [
    ...(typeof torso === "number" ? [] : [{ id: "torso", value: torso }]),
    ...(typeof depth === "number" ? [] : [{ id: "depth", value: depth }]),
    ...(typeof params.halfNeck === "number" ? [] : [{ id: "halfNeck", value: params.halfNeck }]),
    ...(params.anchorDrop === undefined ? [] : [{ id: "anchor.drop", value: params.anchorDrop }]),
    ...(sleeveless ? [] : [
      { id: "cap.fixed", value: { type: "product" as const, values: [0.5, block.cap.width] } },
      { id: "cap.adjusted", value: {
        type: "quotient" as const,
        numerator: { type: "sum" as const, values: [0.5, { type: "product" as const, values: [-0.5, block.cap.width] }] },
        denominator: block.cap.height,
      } },
    ]),
    { id: "hemLevel", value: { type: "product", values: [-1, torso] } },
    { id: "underarm", value: below(torso, 1, depth) },
    { id: "sideDrop", value: below("underarm", 1, hemDepth) },
    { id: "pitchLevel", value: below(torso, 1 / 2, depth) },
    { id: "upperLevel", value: below(torso, 1 / 4, depth) },
    // A fifth of half the armhole's depth.
    { id: "tipLength", value: { type: "product", values: [depth, 1 / 2 / 5] } },
    // How far the neck lies above the shoulders' tips, on each face by its own slope. The two sides meet at the lower one.
    ...FACES.flatMap((face): IAutoMovieGarmentDeclaration.IFigure[] => [
      { id: `${face}.shoulderRise`, value: {
        type: "product", values: [
          { type: "tan", degrees: params.slope[face] },
          { type: "least", values: SIDES.map((side) => below((params[side] ?? params.left).shoulder, 1, params.halfNeck)) },
        ],
      } },
      { id: `${face}.slopeTurn`, value: below(180, 1, params.slope[face]) },
      // The height of the neck's side, from which its depth goes down.
      { id: `${face}.neckSide`, value: { type: "sum", values: [torso, `${face}.shoulderRise`] } },
    ]),
    ...(typeof frontDrop === "object" && frontDrop !== null && "neckline" in frontDrop
      ? [{ id: "front.neckStart", value: below("front.neckSide", 1, params.halfNeck) }]
      : [
          ...(typeof frontDrop === "number" ? [] : [{ id: "frontDrop", value: frontDrop }]),
          { id: "front.neck", value: below("front.neckSide", 1, frontDrop) },
        ]),
    { id: "back.neck", value: below("back.neckSide", 1, backDrop) },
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
      const shoulder: IAutoMovieGarmentDeclaration.Formula = (params[side] ?? params.left).shoulder;
      const base: IAutoMovieGarmentDeclaration.IFigure[] = [
        ...(typeof shoulder === "number" ? [] : [{ id: `${side}.shoulder`, value: shoulder }]),
        ...shirtWidths(params, side),
        { id: `${side}.pitch`, value: { type: "product", values: [shoulder, block.pitch] } },
      ];
      if (sleeveless) return base;
      const s: AutoMovieArchetypeShirt.ISide<IAutoMovieGarmentDeclaration.Formula> =
        (params as AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>)[side] ??
        (params as AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>).left;
      const band: number = (params as AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>).band;
      return [
        ...base,
        ...(typeof s.length === "number" ? [] : [{ id: `${side}.length`, value: s.length }]),
        ...(typeof s.cuff === "number" ? [] : [{ id: `${side}.cuff`, value: s.cuff }]),
        ...(s.reach === undefined || typeof s.reach === "number" ? [] : [{ id: `${side}.reach`, value: s.reach }]),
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
        { id: `${side}.forward`, value: s.forward ?? 0 },
        { id: `${side}.girth`, value: { type: "sum", values: [s.arm, s.ease] } },
        {
          id: `${side}.capStart`,
          value: { type: "product", values: [`${side}.girth`, block.cap.height] },
        },
        // The cuff takes the rest of the sleeve's length.
        { id: `${side}.sleeveLength`, value: below(s.length, 1, band) },
        { id: `${side}.slack`, value: below(s.length, 1, s.reach ?? s.length) },
        ...(s.rolled === undefined ? [] : [
          { id: `${side}.past`, value: below(s.rolled, 1, band) },
        ]),
        { id: `${side}.cuffHalf`, value: { type: "product", values: [s.cuff, 1 / 2] } },
      ];
    }),
  ];
}

/**
 * The fold of a sleeve turned up over itself, across both of its halves: on the
 * cuff up to its seam, and on the sleeve beyond it.
 */
function rolled(
  params: AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>,
  side: Side,
): IAutoMovieGarmentFold[] {
  const length: number | undefined = (params[side] ?? params.left).rolled;
  if (length === undefined) return [];
  const figureId: string = `${side}.past`;
  return FACES.flatMap((face): IAutoMovieGarmentFold[] => [
    {
      id: `${side}.${face}.roll`,
      degrees: 180,
      when: { figure: figureId, positive: true },
      piece: `${side}.${face}.sleeve`,
      points: ["rollOuter", "rollInner"],
    },
    {
      id: `${side}.${face}.roll`,
      degrees: 180,
      when: { figure: figureId, positive: false },
      piece: `${side}.${face}.cuff`,
      points: [
        { x: 0, y: length },
        { x: figure(`${side}.cuffHalf`), y: length },
      ],
    },
  ]);
}

/**
 * Both armholes in one round from the underarm over the shoulder, against both halves of
 * the sleeve. The pitch of each face marks the cap.
 */
function sewArmhole(side: Side): IAutoMovieGarmentSeam {
  const sequence = (suffix: string, runs: readonly string[]) =>
    (side === "left" ? FACES : [...FACES].reverse()).flatMap((face, i) =>
      (i === 0 ? runs : [...runs].reverse()).map((edge) => ({
        panel: `${side}.${face}${suffix}`,
        edge,
      })),
    );
  const a = sequence("", ARMHOLE);
  const b = sequence(".sleeve", CAP);
  return AutoMovieArchetypeGarmentSeam.join({
    id: `${side}.armhole`,
    a: {
      spans: a.map(({ panel, edge }) => ({ panel, edge, from: 0, to: 1 })),
      runs: a.map(({ panel, edge }) => ({ piece: panel, run: edge })),
    },
    b: {
      spans: [...b].reverse().map(({ panel, edge }) => ({ panel, edge, from: 0, to: 1 })),
      runs: [...b].reverse().map(({ panel, edge }) => ({ piece: panel, run: edge })),
    },
    mark: true,
  }).seams![0]!;
}

/**
 * One side's pieces. They stand about the point midway between the shoulder
 * tips, the sleeves along the arm with their outer seam on top.
 */
function pieces(
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  side: Side,
  style: AutoMovieArchetypeShirt.IStyle,
): IAutoMovieGarmentDeclaration.IPiece[] {
  const { depth, placket, segments } = params;
  const sleeveless: boolean = params.sleeveless === true;
  const attachedWaist: boolean = style.attachedWaist === true;
  const stations: readonly IAutoMovieGarmentDeclaration.Formula[] = style.closed
    ? []
    : (params.stations ?? []);
  // The neck and the front edges are open unless something is sewn to them.
  const neckline = style.neck === undefined ? { opening: "neck" } : {};
  const edge = style.closed ? {} : { opening: `${side}.placket` };
  const lap = style.lapped ? { at: 0, plus: { "front.lap": -1 } } : 0;
  const { seam, neck, hem } = params.allowance;
  const rim: number = params.allowance.cuff ?? seam;
  const shoulder: IAutoMovieGarmentDeclaration.Formula = (params[side] ?? params.left).shoulder;
  const s: AutoMovieArchetypeShirt.ISide<IAutoMovieGarmentDeclaration.Formula> | undefined = sleeveless
    ? undefined
    : ((params as AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>)[side] ??
      (params as AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>).left);
  const band: number = params.band ?? 0;
  const frontOffset = side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle;
  const trunk = (face: Face) => ({
    translation: {
      x: face === "front" ? frontOffset : 0,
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
      x: { at: 0, plus: { [`${side}.forward`]: -1 } },
      y: face === "front" ? 0 : 180,
      z: figure(`${side}.roll`),
    },
    around: `${side}Arm` as const,
  });
  const curve = { segments, allowance: seam };
  const front = shirtNeck(
    params,
    shoulder,
    "front",
    style.lapped === "lapel" ? lap : 0,
    !!style.lapel,
    side,
  );
  const gorge: number | undefined = style.lapel?.gorge;
  const half: IAutoMovieGarmentDeclaration.Coordinate = figure(
    `${side}.cuffHalf`,
  );
  // A level of the sleeve's chart, the cuff's share of the length below the
  // crown.
  const above = (rolled: boolean): IAutoMovieGarmentDeclaration.Coordinate => ({
    at: 0,
    plus: { [`${side}.sleeveLength`]: -1, ...(rolled && { [`${side}.past`]: 1 }) },
    of: [{ measure: "y", from: { x: 0, y: 0 }, to: "crown", times: 1 }],
  });
  const wrist: IAutoMovieGarmentDeclaration.Coordinate = above(false);
  // A roll within the cuff folds the cuff and leaves the sleeve whole.
  const past = { figure: `${side}.past`, positive: true };
  const hemBand: number | undefined = attachedWaist ? undefined : hemBandDepth(params);
  const hemDepth: number = hemBand ?? 0;
  const armholeOpening = sleeveless ? { opening: `${side}.armhole` } : {};
  return [
    {
      id: `${side}.placket`,
      grain: UP,
      plies: style.plies.placket,
      mirror: side === "right",
      placement: {
        ...trunk("front"),
        // The button side lies over the opposite facing before the pair closes.
        ...(style.lapped && side === "left" && { layer: 1 }),
      },
      points: front.points,
      // Both buttons and holes lie on the centre front, half the width of the stand from
      // its edge.
      runs: [
        ...(attachedWaist
          ? [
              { id: "waist", from: { x: lap, y: 0 }, allowance: seam },
              { id: "join", from: { x: placket, y: 0 }, allowance: seam },
            ]
          : hemBand !== undefined && style.closed
            ? [
                { id: "band", from: { x: lap, y: hemDepth }, allowance: seam },
                { id: "join", from: { x: placket, y: hemDepth }, allowance: seam },
              ]
            : [
                { id: "hem", from: { x: lap, y: 0 }, allowance: hem, opening: "hem" },
                ...(hemBand !== undefined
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
            ? { from: style.lapped === "stand" ? { x: lap, y: figure("front.neck") } : "neckline" }
            : { from: "neckline", through: [...stations].reverse().map((
              y, i,
            ) => ({ x: 0, y: valueCoord(y, `station.${stations.length - 1 - i}`) })) }),
          allowance: seam,
          ...edge,
        },
      ],
    },
    ...(hemBand !== undefined && style.closed
      ? [
          {
            id: `${side}.placket.hem`,
            grain: UP,
            plies: style.plies.hem,
            ...(params.hemFabric && { fabric: params.hemFabric }),
            mirror: side === "right",
            placement: trunk("front"),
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
      const collar = isFront ? front : shirtNeck(params, shoulder, face, 0, false, side);
      const cap = sleeveless ? undefined : shirtCap(shirtBlock(params).cap, `${side}.girth`, `${side}.cap`, face);
      const hips = figure(`${side}.hem.${face}`);
      return [
        {
          id,
          grain: UP,
          mirror,
          // The two sides of the front stay apart until they are closed.
          placement: trunk(face),
          points: [
            ...collar.points,
            ...(isFront && gorge !== undefined ? [{
              type: "cross" as const, id: "gorge", curve: collar.curve, y: { at: 0, plus: { "front.neckSide": 1, "front.gorge": -1 } },
            }] : []),
            ...shirtArmhole({ side, face, depth }),
            ...(isFront ? style.frontPoints?.[side] ?? [] : []),
          ],
          ...(isFront && style.openings && { openings: style.openings[side] }),
          runs: [
            attachedWaist
              ? { id: "waist", from: { x: centre, y: 0 }, allowance: seam }
              : hemBand !== undefined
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
              ...(params.levels.length ? {
                through: params.levels.map((_, i) => ({
                  x: figure(`${side}.level${i}.${face}`), y: figure(`${side}.level${i}.height`),
                })).reverse(),
                segments,
              } : {}),
              allowance: seam,
            },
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
        ...(hemBand !== undefined
          ? [
              {
                id: `${id}.hem`,
                grain: UP,
                plies: style.plies.hem,
                ...(params.hemFabric && { fabric: params.hemFabric }),
                mirror,
                placement: trunk(face),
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
                  at: 0, plus: { [`${side}.slack`]: -1 },
                  of: [{ measure: "y", from: { x: 0, y: 0 }, to: "crown", times: 1 }],
                } }),
                points: [
                  ...cap.points,
                  // The cuff takes the rest of the length.
                  { type: "point" as const, id: "wrist", x: 0, y: wrist },
                  { type: "point" as const, id: "wristInner", x: half, y: wrist },
                  // Where a sleeve that is rolled past its cuff folds.
                  ...(s.rolled !== undefined
                    ? ([
                        { type: "point" as const, id: "rollOuter", when: past, x: 0, y: above(true) },
                        {
                          type: "meet" as const,
                          id: "rollInner",
                          when: past,
                          a: ["wristInner", `${face}.underarm`],
                          b: ["rollOuter", { x: half, y: above(true) }],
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
                placement: arm(face, { x: 0, y: valueCoord(s.reach ?? s.length, `${side}.${s.reach === undefined ? "length" : "reach"}`) }),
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

function limits(
  params: AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
  style: AutoMovieArchetypeShirt.IStyle,
): IAutoMovieGarmentLimit[] {
  const { torso, depth, halfNeck, placket, frontDrop, backDrop } = params;
  const sleeveless: boolean = params.sleeveless === true;
  const stations: readonly IAutoMovieGarmentDeclaration.Formula[] = style.closed
    ? []
    : (params.stations ?? []);
  const hemBand: number | undefined = style.attachedWaist ? undefined : hemBandDepth(params);
  const eased = (level: string, path: string): IAutoMovieGarmentLimit[] =>
    GARMENT_QUARTERS.map((quarter) => ({
      path: `${path}.${quarter}`,
      value: figure(`${level}.eased.${quarter}`),
      above: 0,
      reason: "each eased quarter stays positive before balancing the side seams",
    }));
  const necklines = (
    drops: Readonly<Record<string, IAutoMovieGarmentDeclaration.Formula>>,
  ): IAutoMovieGarmentLimit[] => Object.entries(drops).flatMap(
    ([path, drop]) => [
      {
        path,
        value: valueCoord(drop, path),
        above: 0,
        reason: "a neckline lies below the sides of the neck",
      },
      {
        path,
        value: typeof drop === "number"
          ? {
              at: drop,
              plus: {
                [path === "backDrop" ? "back.shoulderRise" : "front.shoulderRise"]: -1,
              },
            }
          : {
              at: 0,
              plus: {
                [path]: 1,
                [path === "backDrop" ? "back.shoulderRise" : "front.shoulderRise"]: -1,
              },
            },
        below: valueAmount(depth, "depth"),
        reason: "the neck ends above the armhole",
      },
    ],
  );
  const cuts = {
    minimum: 0,
    reason: "a cut line lies outside its stitch line",
  };
  return [
    ...shirtBlockLimits(shirtBlock(params), sleeveless),
    ...garmentLimits("", params, ["torso", "halfNeck", "density"], {
      above: 0,
      reason: "a measure is positive",
    }),
    ...(!sleeveless
      ? [
          {
            path: "band",
            value: params.band ?? 0,
            above: 0,
            reason: "a measure is positive",
          },
        ]
      : []),
    ...(!style.attachedWaist && params.hemBand !== undefined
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
    ...garmentLimits("slope", params.slope, FACES, { minimum: 0, below: 90, reason: "a shoulder falls from the neck" }),
    {
      path: "depth",
      value: valueCoord(depth, "depth"),
      above: 0,
      below: valueAmount(torso, "torso"),
      reason: "the armhole ends above the hem",
    },
    ...(typeof frontDrop === "object" && frontDrop !== null && "neckline" in frontDrop
      ? [
          ...necklines({ backDrop }),
          ...garmentLimits("frontDrop", frontDrop, ["neckline"], { above: 0, reason: "a measure is positive" }),
        ]
      : necklines({ frontDrop, backDrop })),
    {
      path: "placket",
      value: placket,
      above: 0,
      below: valueAmount(halfNeck, "halfNeck"),
      reason: "the facing is narrower than half the neck",
    },
    ...garmentLimits("allowance", params.allowance, style.attachedWaist ? ["seam", "neck"] : ["seam", "neck", "hem"], cuts),
    ...(sleeveless || params.allowance.cuff === undefined
      ? []
      : [{ path: "allowance.cuff", value: params.allowance.cuff, ...cuts }]),
    ...sectionLimits("chest", params.chest),
    ...eased("chest", "chestEase"),
    ...sectionLimits("hip", params.hip),
    ...eased("hip", "hipEase"),
    ...params.levels.flatMap((level, i) => [
      {
        path: `levels[${i}].drop`,
        value: valueCoord(level.drop, `levels.${i}.drop`),
        above: i === 0 ? 0 : valueAmount(params.levels[i - 1]!.drop, `levels.${i - 1}.drop`),
        below: hemBand !== undefined ? "sideDrop" : "underarm",
        reason: "each level lies below the last, between the armhole and the hem",
      },
      ...sectionLimits(`levels[${i}].arcs`, level.arcs),
      ...eased(`level${i}`, `levels[${i}].ease`),
    ]),
    ...stations.map((y, i) => ({
      path: `stations[${i}]`,
      value: valueCoord(y, `station.${i}`),
      above: i === 0 ? 0 : valueAmount(stations[i - 1]!, `station.${i - 1}`),
      below: "front.neck",
      reason: "each button lies above the last, inside the facing",
    })),
    ...SIDES.flatMap((side): IAutoMovieGarmentLimit[] => {
      const s: AutoMovieArchetypeShirt.ISide<IAutoMovieGarmentDeclaration.Formula> | undefined = sleeveless
        ? undefined
        : ((params as AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>)[side] ??
          (params as AutoMovieArchetypeShirt.IParams<IAutoMovieGarmentDeclaration.Formula>).left);
      const band: number = params.band ?? 0;
      return [
        ...(s
          ? [
              ...garmentLimits(side, s, ["arm", "length", "passage", "cuff"], {
                above: 0,
                reason: "a measure is positive",
              }),
              {
                path: `${side}.ease`,
                value: figure(`${side}.girth`),
                above: 0,
                reason: "the finished sleeve girth stays positive",
              },
              {
                path: `${side}.length`,
                value: valueCoord(s.length, `${side}.length`),
                above: band,
                reason: "the sleeve is longer than its cuff",
              },
              ...(s.reach === undefined
                ? []
                : [{
                    path: `${side}.reach`,
                    value: valueCoord(s.reach, `${side}.reach`),
                    above: band,
                    maximum: valueAmount(s.length, `${side}.length`),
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
                      value: { at: 0, plus: { [`${side}.past`]: 1, [`${side}.cap`]: 1 } },
                      below: `${side}.sleeveLength`,
                      reason: "a rolled sleeve folds below the underarm",
                    },
                  ]),
            ]
          : []),
        {
          path: `${side}.shoulder`,
          value: figure(`${side}.pitch`),
          above: valueAmount(halfNeck, "halfNeck"),
          reason: "the shoulder ends outside the neck",
        },
        ...FACES.flatMap((face): IAutoMovieGarmentLimit[] => [
          {
            path: `${side}.shoulder`,
            value: figure(`${side}.pitch`),
            below: `${side}.chest.${face}`,
            reason: "the armhole runs out from its pitch to the underarm",
          },
          ...sideLevels(params).map((level) => ({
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
