import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import { GARMENT_FASTENERS } from "../garment-pattern/GARMENT_FASTENERS";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { pocketMouth } from "../garment-pattern/pocketMouth";
import { pocketMouths } from "../garment-pattern/pocketMouths";
import { pocketPart } from "../garment-pattern/pocketPart";
import { segmentsLimit } from "../garment-pattern/segmentsLimit";
import { sewRuns } from "../garment-pattern/sewRuns";
import { solidAt } from "../garment-pattern/solidAt";
import { teethLimits } from "../garment-pattern/teethLimits";
import type { ISkirtDraft } from "./ISkirtDraft";
import { skirtBlock } from "./skirtBlock";
import { skirtPocket } from "./skirtPocket";
import { skirtPockets } from "./skirtPockets";
import { skirtPoints } from "./skirtPoints";
import { skirtSites } from "./skirtSites";
import { skirtTop } from "./skirtTop";
import { skirtZip } from "./skirtZip";

type Face = "front" | "back";
type Side = "left" | "right";

const FACES: readonly Face[] = ["front", "back"];

const SIDES: readonly Side[] = ["left", "right"];

/** The face and side of each quarter, as its figures are named. */
const QUARTER: Readonly<Record<(typeof GARMENT_QUARTERS)[number], string>> = {
  frontLeft: "front.left",
  frontRight: "front.right",
  backLeft: "back.left",
  backRight: "back.right",
};

/**
 * A skirt of a front and a back, the centre of the waist at the origin and the
 * hem below it, each panel with one dart per quarter.
 *
 * What a quarter's hip has over its waist goes to the side seam by the hip's
 * inclination and to the dart for the rest. Where the waist is the wider one, the side seam
 * runs out to it and no dart is left. The back is longer over the hip, and
 * its side seams are eased into the front's there.
 *
 * @param limits What the measures behind the draft must keep besides.
 * @param figures What those limits read, stated after the hip's drop.
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): both panels
 *   of its fitted skirt, with the dart's share and the longer back
 */
export function declareSkirt(
  location: IAutoMovieCompilerLocation | undefined,
  draft: ISkirtDraft,
  limits: readonly IAutoMovieGarmentLimit[] = [],
  figures: readonly IAutoMovieGarmentDeclaration.IFigure[] = [],
  attached?: {
    readonly waistY: IAutoMovieGarmentDeclaration.Coordinate;
    readonly fabric?: IAutoMovieGarmentFabric;
  },
): IAutoMovieGarmentDeclaration {
  // A stated number is checked before the figures are read, a formula after.
  const stated = (
    value: IAutoMovieGarmentDeclaration.Formula,
    figure: string,
  ): IAutoMovieGarmentDeclaration.Coordinate =>
    typeof value === "number" ? value : { at: 0, plus: { [figure]: 1 } };
  const { length, hipDrop, density, fabric, segments = 8, spacing } = draft;
  const { seam, hem, waist } = draft.allowances;
  const block = skirtBlock(draft);
  const mouths = pocketMouths(draft.mouths);
  const quarters = {
    front: { left: draft.frontLeft, right: draft.frontRight },
    back: { left: draft.backLeft, right: draft.backRight },
  };
  // A dart stands only while the side seam leaves cloth for it.
  const darted = (
    face: Face,
    side: Side,
    positive: boolean,
  ): IAutoMovieGarmentDeclaration.IPresence => ({
    figure: `${face}.${side}.intake`,
    positive,
  });
  // How far below the waist the bags of a face begin: a front's halfway down to the hip, and
  // a back's at its mouth, or below the tip of the dart where that lies lower.
  const bagDrops = (face: Face): readonly {
    when?: IAutoMovieGarmentDeclaration.IPresence;
    below: { plus: Readonly<Record<string, number>> };
  }[] =>
    face === "front"
      ? [{ below: { plus: { hipDrop: 1 / 2 } } }]
      : SIDES.flatMap((side) => [
          { below: { plus: { [`back.${side}.waistArc`]: mouths.back.below } } },
          { when: darted(face, side, true), below: { plus: { [`back.${side}.depth`]: 1 } } },
        ]);
  const pockets = (face: Face): readonly ReturnType<typeof skirtPocket>[] => {
    const depth: number | undefined = draft.pockets?.[face];
    return depth === undefined
      ? []
      : SIDES.map((side) => skirtPocket(depth, seam, mouths, face, side));
  };
  const panels = FACES.map((face): IAutoMovieGarmentDeclaration.IPiece => {
    const [plus, minus]: readonly [Side, Side] =
      face === "front" ? ["left", "right"] : ["right", "left"];
    const curve = { segments, allowance: seam };
    const band = attached ? { allowance: waist } : { allowance: waist, opening: "waist" };
    const mouth = attached ? { allowance: waist, opening: "dart" } : band;
    // The outline runs up its first side and down its second.
    const zip = (side: Side) =>
      skirtZip(side, side === plus, curve, side === "left" ? draft.zip : undefined);
    return {
      id: face,
      grain: { x: 0, y: -1 },
      ...(attached?.fabric && { fabric: attached.fabric }),
      // 230.
      placement: attached
        ? {
            pivot: "centre",
            translation: { x: 0, y: attached.waistY, z: GARMENT_STAND.bodice[face] },
            turn: { y: face === "front" ? 0 : 180 },
            around: "trunk",
          }
        : {
            pivot: "centre",
            translation: { x: 0, y: 0, z: GARMENT_STAND.bottoms[face] },
            turn: { y: face === "front" ? 0 : 180 },
          },
      points: [
        {
          type: "point",
          id: "centre",
          x: 0,
          y: { at: 0, plus: { [`${face}.rise`]: 1 } },
        },
        ...skirtPoints(block.side, length, face, plus, 1),
        ...skirtPoints(block.side, length, face, minus, -1),
        ...pockets(face).flatMap(({ depth }, i) =>
          skirtPockets(draft, mouths, depth, face, SIDES[i]!),
        ),
        ...zip("left").points,
      ],
      openings: pockets(face).map(pocketMouth),
      runs: [
        // The waist, which a dart splits as FreeSewing's chinos draw it.
        {
          id: `waist.${plus}.out`,
          when: darted(face, plus, true),
          from: `${plus}.waist`,
          bend: [`${plus}.waistOutHandle`, `${plus}.dartMouthOutCp`] as const,
          segments,
          ...band,
        },
        {
          id: `mouth.${plus}`,
          when: darted(face, plus, true),
          from: `${plus}.dartMouthOut`,
          ...mouth,
        },
        {
          id: `waist.${plus}.in`,
          when: darted(face, plus, true),
          from: `${plus}.dartMouthIn`,
          bend: [`${plus}.dartMouthInCp`, `${plus}.waistInHandle`] as const,
          segments,
          ...band,
        },
        {
          id: `waist.${plus}`,
          when: darted(face, plus, false),
          from: `${plus}.waist`,
          bend: [`${plus}.waistOutHandle`, `${plus}.waistInHandle`] as const,
          segments,
          ...band,
        },
        {
          id: `waist.${minus}.in`,
          when: darted(face, minus, true),
          from: "centre",
          bend: [`${minus}.waistInHandle`, `${minus}.dartMouthInCp`] as const,
          segments,
          ...band,
        },
        {
          id: `mouth.${minus}`,
          when: darted(face, minus, true),
          from: `${minus}.dartMouthIn`,
          ...mouth,
        },
        {
          id: `waist.${minus}.out`,
          when: darted(face, minus, true),
          from: `${minus}.dartMouthOut`,
          bend: [`${minus}.dartMouthOutCp`, `${minus}.waistOutHandle`] as const,
          segments,
          ...band,
        },
        {
          id: `waist.${minus}`,
          when: darted(face, minus, false),
          from: "centre",
          bend: [`${minus}.waistInHandle`, `${minus}.waistOutHandle`] as const,
          segments,
          ...band,
        },
        // The sides, 146-159 and 165-184.
        ...zip(minus).runs,
        {
          id: minus,
          from: `${minus}.seat`,
          bend: `${minus}.below`,
          notches: [{ id: `${minus}-hip`, at: 0 }],
          ...curve,
        },
        // 187-188.
        { id: "hem", from: `${minus}.hem`, allowance: hem, opening: "hem" },
        {
          id: plus,
          from: `${plus}.hem`,
          bend: `${plus}.below`,
          notches: [{ id: `${plus}-hip`, at: 1 }],
          ...curve,
        },
        ...zip(plus).runs,
      ],
      // The dart takes the whole straight run across its mouth, 280-289. The
      // stated intake is measured along the waist curve and the fold closes the
      // chord between the two mouth points, a little shorter than the stated
      // intake; the fitting keeps the waist at its length, so the dart takes
      // that run by its measure.
      darts: SIDES.map((side) => {
        const mouth = (times: number) => ({
          at: 0,
          of: [
            {
              measure: "distance" as const,
              from: `${side}.dartMouthOut`,
              to: `${side}.dartMouthIn`,
              times,
            },
          ],
        });
        return {
          run: `mouth.${side}`,
          when: darted(face, side, true),
          at: mouth(1 / 2),
          from: "start" as const,
          intake: mouth(1),
          depth: { at: 0, plus: { [`${face}.${side}.depth`]: 1 } },
        };
      }),
    };
  });
  const bags = FACES.flatMap((face, i) =>
    pockets(face).map((pocket) => pocketPart(panels[i]!, pocket)),
  );
  return {
    type: "garment",
    location,
    id: "skirt",
    name: "skirt",
    density,
    fabric,
    spacing,
    figures: [
      { id: "hipDrop", value: hipDrop },
      ...figures,
      ...FACES.flatMap((face) =>
        SIDES.flatMap((side): IAutoMovieGarmentDeclaration.IFigure[] => {
          const id: string = `${face}.${side}`;
          return [
            { id: `${id}.hipArc`, value: quarters[face][side].hip },
            { id: `${id}.waistArc`, value: quarters[face][side].waist },
            {
              id: `${id}.belowWaist`,
              value: { type: "product", values: [-1, `${id}.waistArc`] },
            },
          ];
        }),
      ),
      // 120, the body's girth shared among the four quarters.
      {
        id: "girth",
        value: {
          type: "sum", values: FACES.flatMap((face) =>
            SIDES.map((side) => `${face}.${side}.hipArc`),
          ),
        },
      },
      { id: "raise", value: { type: "product", values: ["hipDrop", block.raise] } },
      // Height of each face's waist over the front's.
      ...FACES.map((face): IAutoMovieGarmentDeclaration.IFigure => ({
        id: `${face}.rise`,
        value: { type: "product", values: ["hipDrop", { type: "sum", values: [face === "front" ? 1 : block.back, -1] }] },
      })),
      ...FACES.flatMap((face) =>
        SIDES.flatMap((side) =>
          skirtTop(draft, quarters[face][side], face, side),
        ),
      ),
    ],
    pieces: [...panels, ...bags.flatMap(({ pieces }) => pieces)],
    // FreeSewing's skirt moves the side's corner until the waist curve, less its darts, is
    // as long as the eased quarter waist, which a run measures without the mouth of a dart.
    // It bounds the iteration by no length; the corner only stays within the quarter's
    // waist.
    unknowns: FACES.flatMap((face) =>
      SIDES.map((side) => ({
        id: `${face}.${side}.waist`,
        above: `${face}.${side}.belowWaist`,
        below: `${face}.${side}.waistArc`,
      })),
    ),
    solve: FACES.flatMap((face) =>
      SIDES.map((side) => ({
        unknowns: [`${face}.${side}.waist`],
        lengths: [
          {
            runs: [
              ...[`waist.${side}.in`, `mouth.${side}`, `waist.${side}.out`].map(
                (run) => ({ piece: face, run, when: darted(face, side, true) }),
              ),
              {
                piece: face,
                run: `waist.${side}`,
                when: darted(face, side, false),
              },
            ],
            equals: `${face}.${side}.waistArc`,
          },
        ],
      })),
    ),
    // The notch at the hip keeps the ease above it.
    seams: [
      {
        ...sewRuns("left", "front", "back", draft.zip ? ["left"] : ["left", "left.hip"]),
        ease: "spread",
      },
      {
        ...sewRuns("right", "front", "back", ["right.hip", "right"]),
        ease: "spread",
      },
      ...bags.flatMap(({ seams }) => seams),
    ],
    overlays: bags.flatMap(({ overlays }) => overlays),
    // Each lip of the zip is turned once behind its teeth.
    finishes: [
      ...(draft.zip ? [{ opening: "zip", plies: 2 }] : []),
      ...bags.flatMap(({ finishes }) => finishes),
    ],
    ...(draft.zip && {
      closures: [
        ...draft.zip.map((_, i) => `zip.${i}`),
        ...(attached ? [] : ["zip.waist"]),
      ].map((id) => {
        const point: string = id === "zip.waist" ? "left.waist" : id;
        return { id, left: { panel: "front", point }, right: { panel: "back", point } };
      }),
    }),
    holds: attached ? [] : [{ opening: "waist" }],
    sites: [
      ...skirtSites(!!attached),
      ...bags.flatMap(({ sites }) => sites),
      ...(draft.zip
        ? [
            {
              type: "ledge" as const,
              id: "zipPull",
              at: { type: "run" as const, piece: "front", run: "left.hip" },
              stops: [
                ...draft.zip.map((_, i) => ({
                  closure: `zip.${i}`,
                  at: {
                    type: "run" as const,
                    piece: "front",
                    run: i === 0 ? "left.hip" : `left.hip.${i}`,
                    from: 0.99,
                    to: 1,
                  },
                })),
                ...(attached
                  ? []
                  : [
                      {
                        closure: "zip.waist",
                        at: {
                          type: "run" as const,
                          piece: "front",
                          run: `left.hip.${draft.zip.length}`,
                          from: 0.99,
                          to: 1,
                        },
                      },
                    ]),
              ],
            },
          ]
        : []),
    ],
    ...(draft.zip && { solids: [solidAt("zipPull", draft.slider ?? GARMENT_FASTENERS.slider)] }),
    limits: [
      ...limits,
      ...(draft.pockets === undefined ? [] : mouths.limits),
      ...garmentLimits("block", block, ["back"], { above: 0, reason: "the back has a length over the hip" }),
      ...garmentLimits("block", block, ["raise"], { reason: "a share is a finite number" }),
      ...garmentLimits("block.side", block.side, ["above", "below"], {
        above: 0,
        below: 1,
        reason: "a side bows between its ends",
      }),
      ...teethLimits("zip", draft.zip, "the hip and the waist"),
      ...FACES.flatMap((face): IAutoMovieGarmentLimit[] => {
        const pocket: number | undefined = draft.pockets?.[face];
        return pocket === undefined
          ? []
          : [
              {
                path: `pockets.${face}`,
                value: pocket,
                above: 0,
                reason: "a pocket goes in",
              },
              ...bagDrops(face).map(({ when, below }): IAutoMovieGarmentLimit => ({
                path: `pockets.${face}`,
                ...(when && { when }),
                value: { at: pocket, ...below },
                below: length,
                severity: "warning",
                reason: "a bag that would hang below the hem is sewn up above it",
              })),
            ];
      }),
      ...garmentLimits("", draft, ["length", "flare", "density"], {
        above: 0,
        reason: "a measure is positive",
      }),
      ...(spacing === undefined
        ? []
        : [{ path: "spacing", value: spacing, above: 0, reason: "a measure is positive" }]),
      segmentsLimit(segments),
      ...garmentLimits("", draft, ["inclination", "lowAngle"], {
        above: -90,
        below: 90,
        reason: "a lean from the plumb line stays under a right angle",
      }),
      {
        path: "hipDrop",
        value: stated(hipDrop, "hipDrop"),
        above: 0,
        below: length,
        reason: "the hip lies between the waist and the hem",
      },
      ...garmentLimits("allowances", { seam, hem, waist }, ["seam", "hem", "waist"], {
        minimum: 0,
        reason: "a cut line lies outside its stitch line",
      }),
      ...GARMENT_QUARTERS.flatMap((name): IAutoMovieGarmentLimit[] => {
        const { waist: arc, hip, depth } = draft[name];
        const id: string = QUARTER[name];
        const positive = { above: 0, reason: "a measure is positive" };
        return [
          { path: `${name}.waist`, value: stated(arc, `${id}.waistArc`), ...positive },
          { path: `${name}.hip`, value: stated(hip, `${id}.hipArc`), ...positive },
          ...garmentLimits(name, draft[name], ["centre"], positive),
          { path: `${name}.depth`, value: depth, ...positive },
          {
            path: `${name}.depth`,
            value: depth,
            below: "hipDrop",
            reason: "a dart ends above the hip",
          },
        ];
      }),
    ],
  };
}
