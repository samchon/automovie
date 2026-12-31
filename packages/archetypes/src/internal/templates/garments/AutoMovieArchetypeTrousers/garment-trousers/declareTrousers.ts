import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { pocketOpening } from "../garment-pattern/pocketOpening";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { pocketMouths } from "../garment-pattern/pocketMouths";
import { sectionLimits } from "../garment-pattern/sectionLimits";
import { segmentsLimit } from "../garment-pattern/segmentsLimit";
import { teethLimits } from "../garment-pattern/teethLimits";
import { trouserBlock } from "./trouserBlock";
import { trouserFigures } from "./trouserFigures";
import { trouserPanels } from "./trouserPanels";
import { trouserPocket } from "./trouserPocket";
import { trouserPockets } from "./trouserPockets";
import { trouserPoints } from "./trouserPoints";
import { trouserSites } from "./trouserSites";

type Face = "front" | "back";
type Side = "left" | "right";

const FACES: readonly Face[] = ["front", "back"];
const SIDES: readonly Side[] = ["left", "right"];

/** The side and face of each quarter, as its figures are named. */
const QUARTER: Readonly<Record<(typeof GARMENT_QUARTERS)[number], string>> = {
  frontLeft: "left.front",
  frontRight: "right.front",
  backLeft: "left.back",
  backRight: "right.back",
};

/** Each face as the second word of a piece's name. */
const FACE = { front: "Front", back: "Back" } as const;

/**
 * Trousers of four quarters with a cut-on waistband, the fork along `Y = 0` and
 * each quarter measured outward from its centre line.
 *
 * The forks go round the wearer's thigh, the waist turns until the centre seam is as
 * long as the wearer's, and the front leg then meets the back's.
 *
 * The waist stays the top of the cloth, without a separate waistband, so the band
 * only states how deep the wearer's waist holds it. For a dart, a straight waist is
 * cut wider toward the side by the intake, and the dart opens it at its distance
 * from the centre seam.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): each quarter of its
 *   trouser block, and the waist without a waistband
 */
export function declareTrousers(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  options?: AutoMovieArchetypeTrousers.IBlockOptions,
): AutoMovieArchetypeGarmentPiece.IBlock {
  const attached: boolean = options?.attachedWaist ?? false;
  const waistY: IAutoMovieGarmentDeclaration.Formula | undefined = attached
    ? options?.waistY
    : undefined;
  const { rise, depth, band, pockets } = params;
  const { clear, front, back } = pocketMouths(params.mouths);
  const plies: AutoMovieArchetypeTrousers.IPlies = { waist: 2, fly: 2, hem: 3, ...params.plies };
  const { button = AutoMovieArchetypeGarmentClosure.FASTENERS.trouserButton, slider } = params;
  // The fly's places on the left lip, each with the way down it.
  const lip = (
    id: string,
    from: string,
    to: string,
  ): IAutoMovieGarmentSite.ILedge => ({
    type: "ledge",
    id,
    at: { type: "line", piece: "leftFront", points: [from, to] },
  });
  const marks = (params.fly ?? []).map((_, i) => ({
    point: `fly.${i}`,
    toward: "start.fit",
  }));
  const waist = params.fly && !attached
    ? AutoMovieArchetypeGarmentClosure.hardware({
        site: lip("waistButton", "waistIn.fit", "fly.band"),
        body: button,
      })
    : undefined;
  const teeth = params.fly === undefined
    ? undefined
    : slider === null
      ? AutoMovieArchetypeGarmentClosure.placket({
          prefix: "flyButton",
          piece: "leftFront",
          marks,
          body: button,
        })
      : AutoMovieArchetypeGarmentClosure.pull({
          id: "zipPull",
          piece: "leftFront",
          closure: "fly",
          rest: {
            point: {
              x: { at: 0, of: [
                { measure: "x", from: { x: 0, y: 0 }, to: "fly.0", times: 1 / 2 },
                { measure: "x", from: { x: 0, y: 0 }, to: "start.fit", times: 1 / 2 },
              ] },
              y: { at: 0, of: [
                { measure: "y", from: { x: 0, y: 0 }, to: "fly.0", times: 1 / 2 },
                { measure: "y", from: { x: 0, y: 0 }, to: "start.fit", times: 1 / 2 },
              ] },
            },
            toward: "start.fit",
          },
          marks,
          ...(slider === undefined ? {} : { body: slider }),
        });
  const fastened: readonly IAutoMovieGarmentSite[] = [
    ...(waist?.sites ?? []),
    ...(teeth?.sites ?? []),
  ];
  const solids = [
    ...(waist?.solids ?? []),
    ...(teeth?.solids ?? []),
  ];
  const centre = ["rise", "crotch"];
  type Panel = IAutoMovieGarmentDeclaration.IPiece;
  const panels: Panel[] = SIDES.flatMap((side: Side): Panel[] =>
    FACES.map((face: Face): Panel =>
      piece(params, side, face, attached, waistY !== undefined),
    ),
  );
  const bags = SIDES.flatMap((side) => FACES.map((face) => trouserPocket(params, side, face)))
    .flatMap((pocket, i) => (pocket ? [AutoMovieArchetypeGarmentPiece.pocket({ panel: panels[i]!, pocket })] : []));
  const cut: AutoMovieArchetypeGarmentPiece.IBlock = {
    ports: trouserPanels(panels),
    figures: [
      ...trouserFigures(params),
      ...(bags.length ? [{
        id: "pocket.clear", value: { type: "most" as const, values: [params.allowance.seam, clear] },
      }] : []),
      ...(pockets.front === false ? [] : [{
        id: "pocket.top", value: { type: "most" as const, values: [band, clear] },
      }]),
      ...(pockets.front === false ? [] : [{
        id: "pocket.reach", value: {
          type: "product" as const, values: [garmentDifference(1, front.side), front.bag],
        },
      }]),
      ...(pockets.back === false ? [] : [{
        id: "pocket.half", value: { type: "product" as const, values: [back.width, 0.5] },
      }]),
      ...(pockets.front === true ? [{
        id: "pocket.frontDepth", value: { type: "sum" as const, values: [
          rise, { type: "product" as const, values: [-0.5, { type: "sum" as const, values: [band, depth] }] },
        ] },
      }] : []),
      ...(pockets.back === true ? [{
        id: "pocket.backDepth", value: garmentDifference(depth, band),
      }] : []),
      ...(waistY === undefined ? [] : [{ id: "waistLevel", value: waistY }]),
    ],
    pieces: [...panels, ...bags.flatMap(({ pieces }) => pieces)],
    unknowns: SIDES.flatMap((side) => [
      // The waist tilts by less than a right angle.
      ...FACES.map((face) => ({ id: `${side}.${face}.turn`, above: -90, below: 90 })),
      // FreeSewing's skirt bounds the waist's iteration by no length; the corner only stays
      // within the quarter's own waist of where the straight one ends.
      ...FACES.map((face) => ({
        id: `${side}.${face}.waist`,
        above: `${side}.${face}.belowReach`,
        below: `${side}.${face}.reach`,
      })),
      ...(params.side === undefined ? [] : [{ id: `${side}.corner`, from: "corner", above: "belowCorner", below: params.side }]),
      // The knee, or the hem above it, stays below the fork.
      {
        id: `${side}.raise`,
        above: `${side}.belowKnee`,
        below: `${side}.knee`,
      },
      { id: `${side}.out`, above: -90, below: 90 },
      { id: `${side}.in`, above: -90, below: 90 },
    ]),
    solve: SIDES.flatMap((side): IAutoMovieGarmentDeclaration.IFitting[] => {
      const names = (runs: typeof outseam, face: Face) =>
        runs(side, face).map((one) => ({
          piece: `${side}${FACE[face]}`,
          ...one,
        }));
      const lengths = [inseam, outseam].map((runs) => ({
        runs: names(runs, "front"),
        equals: { runs: names(runs, "back") },
      }));
      return [
        // FreeSewing's skirt iterates its waist until the curve, less its darts, is as long
        // as the eased quarter waist, so the waist is solved with its turn.
        ...FACES.flatMap((face) => corners(params, side, face).map((
          { when, lengths: corner },
        ) => ({
          ...(when && { when }),
          // The front's centre seam does not depend on its outer waist corner, and
          // its waist is fitted last.
          unknowns:
            face === "front"
              ? [`${side}.${face}.turn`]
              : [`${side}.${face}.turn`, `${side}.${face}.waist`, ...(corner.length ? [`${side}.corner`] : [])],
          lengths: [
            {
              runs: centre.map((run) => ({ piece: `${side}${FACE[face]}`, run })),
              equals: `crotch.${face}`,
            },
            ...(face === "front"
              ? []
              : [
                  {
                    runs: waistRuns(params, side, face).map((one) => ({
                      piece: `${side}${FACE[face]}`,
                      ...one,
                    })),
                    // A run counts without the mouths of its darts.
                    equals: `${side}.${face}.waistArc`,
                  },
                  ...corner,
                ]),
          ],
        }))),
        // The lengths of a quarter are found one step after another in this order.
        { unknowns: [`${side}.raise`], lengths, first: true },
        // The front's turns bend its waist again, so its waist is fitted last.
        {
          unknowns: [`${side}.out`, `${side}.in`, `${side}.front.waist`],
          lengths: [
            ...lengths,
            {
              runs: waistRuns(params, side, "front").map((one) => ({
                piece: `${side}${FACE.front}`,
                ...one,
              })),
              equals: `${side}.front.waistArc`,
            },
          ],
        },
      ];
    }),
    seams: [
      // The piece named first is the one its chart does not mirror.
      ...SIDES.flatMap((side) => {
        const [a, b]: readonly Face[] =
          side === "left" ? FACES : [...FACES].reverse();
        return (
          [
            ["inseam", inseam],
            ["outseam", outseam],
          ] as readonly (readonly [string, typeof outseam])[]
        ).map(([id, runs]) => {
          const first = runs(side, a!);
          const second = runs(side, b!);
          // Each span is sewn while its run is drawn.
          return AutoMovieArchetypeGarmentSeam.sew({
            id: `${side}.${id}`,
            a: `${side}${FACE[a!]}`,
            b: `${side}${FACE[b!]}`,
            runs: first,
            others: second,
          }).seams!;
        }).flat();
      }),
      // It walks from the waist to the fork.
      ...AutoMovieArchetypeGarmentSeam.sew({
        id: "FrontRise",
        a: "leftFront",
        b: "rightFront",
        runs: params.fly ? ["crotch"] : centre,
      }).seams!,
      ...AutoMovieArchetypeGarmentSeam.sew({
        id: "BackRise",
        a: "rightBack",
        b: "leftBack",
        runs: centre,
      }).seams!,
      ...bags.flatMap(({ seams }) => seams),
    ],
    overlays: bags.flatMap(({ overlays }) => overlays),
    ...(params.fly && {
      closures: [...params.fly.map((_, i) => `fly.${i}`), ...(attached ? [] : ["fly.waist"])].map((
        id,
      ) => {
        const point: string = id === "fly.waist" ? "waistIn.fit" : id;
        return { id, left: { panel: "leftFront", point }, right: { panel: "rightFront", point } };
      }),
    }),
    // As FreeSewing sews its chinos: a fly with a facing, a waistband folded over and hems
    // turned twice.
    finishes: [
      ...(attached ? [] : [{ opening: "waist", plies: plies.waist }]),
      ...(params.fly ? [{ opening: "fly", plies: plies.fly }] : []),
      ...SIDES.map((side) => ({ opening: `${side}.cuff`, plies: plies.hem })),
      ...bags.flatMap(({ finishes }) => finishes),
    ],
    holds: attached ? [] : [{ opening: "waist", depth: band }],
    passages: SIDES.map((side) => ({
      opening: `${side}.cuff`,
      girth: params[side].passage,
      ...(params[side].passageFit && { fit: params[side].passageFit }),
    })),
    sites: [
      ...(attached
        ? trouserSites(undefined)
        : waistRuns(params, "left", "front").some((one) => one.run === "waistband.in" && one.when)
          ? [
              {
                type: "ledge" as const,
                id: "frontWaistband",
                when: { figure: "left.front.intake", positive: false },
                at: { type: "run" as const, piece: "leftFront", run: "waistband", from: 1 / 2 },
              },
              {
                type: "ledge" as const,
                id: "frontWaistband",
                when: { figure: "left.front.intake", positive: true },
                at: { type: "run" as const, piece: "leftFront", run: "waistband.in", from: 1 / 2 },
              },
              ...trouserSites(undefined),
            ]
          : trouserSites(waistRuns(params, "left", "front").at(-1)!.run)),
      ...bags.flatMap(({ sites }) => sites),
      ...fastened,
    ],
    solids,
    limits: [
      ...limits(params),
      ...SIDES.flatMap((side): IAutoMovieGarmentLimit[] => {
        const width = (
          point: (face: Face) => IAutoMovieGarmentDeclaration.Point,
        ) => ({
          across: FACES.map((face) => ({
            piece: `${side}${FACE[face]}`,
            point: point(face),
          })),
        });
        return [
          {
            path: `${side}.thigh`,
            value: { at: 0, plus: { [`${side}.fork`]: 1 } },
            above: 0,
            reason: "the thigh is wider than the seat's half, so that a fork is left between the legs",
          },
          ...params.levels.map((_, i) => ({
            path: `levels[${i}]`,
            value: width(() => ({
              x: 0,
              y: { at: 0, plus: { [`levels.${i}.height`]: 1 } },
            })),
            minimum: `levels.${i}.${side}`,
            reason: "both quarters admit the eased arcs at each level",
          })),
        ];
      }),
      {
        path: "depth",
        value: depth,
        above: band,
        below: rise,
        reason: "the full seat lies between the waistband and the fork",
      },
    ],
  };
  return options?.id === undefined ? cut : AutoMovieArchetypeGarmentPiece.block({ id: options.id, part: cut });
}

function piece(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  side: Side,
  face: Face,
  attached: boolean,
  positioned: boolean,
): IAutoMovieGarmentDeclaration.IPiece {
  const { segments } = params;
  const { seam, waist, hem } = params.allowance;
  const band = attached
    ? { allowance: waist }
    : { allowance: waist, opening: "waist" };
  const shin = { figure: `${side}.shin`, positive: true };
  const short = { ...shin, positive: false };
  const quarter = quarters(side)[FACES.indexOf(face)];
  const dart: AutoMovieArchetypeTrousers.IDart<IAutoMovieGarmentDeclaration.Formula> | undefined =
    params.darts.find((one) => one.quarter === quarter);
  const optional = dart?.optional === true;
  const darted = (positive: boolean): IAutoMovieGarmentDeclaration.IPresence => ({
    figure: `${side}.${face}.intake`,
    positive,
  });
  // The front's top as it lies once its leg meets the back's.
  const top = (id: string): string => (face === "front" ? `${id}.fit` : id);
  const hip: string = face === "front" ? "side.out" : "side";
  const curve = { segments, allowance: seam };
  const fly: readonly number[] | undefined = face === "front"
    ? params.fly
    : undefined;
  const pocket = trouserPocket(params, side, face);
  // Equal runs do not tell one leg from the other.
  const notches = [{ id: `${side}.innerHem`, at: 1 }];
  return {
    id: `${side}${FACE[face]}`,
    grain: { x: 0, y: 1 },
    mirror: (side === "left") !== (face === "front"),
    // The fork's point keeps beside the middle, so that the legs stand apart.
    placement: {
      pivot: top("fork"),
      translation: {
        x: side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle,
        y: { at: 0, plus: { rise: -1, ...(positioned && { waistLevel: 1 }) } },
        z: GARMENT_STAND.bottoms[face],
      },
      turn: { y: face === "front" ? 0 : 180 },
      around: `${side}Leg`,
    },
    points: [
      ...trouserPoints(params, side, face),
      ...(pocket ? trouserPockets(params, side, face, pocket.depth) : []),
      ...(fly ?? []).map((fraction, i) => ({
        type: "toward" as const, id: `fly.${i}`, from: top("start"), to: top("waistIn"), fraction,
      })),
      // Where the band ends on the fly.
      ...(fly ? [
        { type: "toward" as const, id: "fly.band", from: top("waistIn"), to: top("start"), length: params.band },
      ] : []),
    ],
    ...(pocket && { openings: [pocketOpening(pocket)] }),
    runs: [
      // The handles of the waist stand square to both seams. A dart splits the waist as
      // FreeSewing's chinos draw it: two curves that leave the dart's mouth square to its
      // legs, with the cut line straight across the mouth, which the dart takes whole.
      ...(dart === undefined
        ? [
            {
              id: "waistband",
              from: top("waistOut"),
              bend: [top("waistOutHandle"), top("waistInHandle")] as const,
              segments,
              ...band,
            },
          ]
        : [
            ...(optional
              ? [
                  {
                    id: "waistband",
                    when: darted(false),
                    from: top("waistOut"),
                    bend: [top("waistOutHandle"), top("waistInHandle")] as const,
                    segments,
                    ...band,
                  },
                ]
              : []),
            {
              id: "waistband.out",
              ...(optional && { when: darted(true) }),
              from: top("waistOut"),
              bend: [top("waistOutHandle"), top("dartMouthOutCp")] as const,
              segments,
              ...band,
            },
            {
              id: "mouth",
              ...(optional && { when: darted(true) }),
              from: top("dartMouthOut"),
              allowance: waist,
              opening: attached ? "dart" : "waist",
            },
            {
              id: "waistband.in",
              ...(optional && { when: darted(true) }),
              from: top("dartMouthIn"),
              bend: [top("dartMouthInCp"), top("waistInHandle")] as const,
              segments,
              ...band,
            },
          ]),
      {
        id: "rise",
        from: top("waistIn"),
        allowance: seam,
        // `sewPanels` marks each fly closure as a vertex on both lips without
        // splitting the straight run before `fitPanels` solves `turn`.
        ...(fly && { opening: "fly" }),
      },
      {
        id: "crotch",
        from: top("start"),
        bend: [top("startHandle"), top("forkHandle")],
        ...curve,
      },
      ...[shin, short].map((when) => ({
        id: "inseam",
        from: top("fork"),
        bend: ["inseamHandle", "kneeInHandle"] as const,
        when,
        ...(when.positive ? {} : { notches }),
        ...curve,
      })),
      {
        id: "inseam.shin",
        from: "kneeIn",
        allowance: seam,
        notches: [{ id: `${side}.kneeIn`, at: 0 }, ...notches],
        when: shin,
      },
      ...[shin, short].map((when) => ({
        id: "hem",
        from: when.positive ? "floorIn" : "kneeIn",
        when,
        segments,
        allowance: hem,
        opening: `${side}.cuff`,
      })),
      {
        id: "outseam.shin",
        from: "floorOut",
        allowance: seam,
        notches: [{ id: `${side}.kneeOut`, at: 1 }],
        when: shin,
      },
      // One curve that ends in the hip where the waist is wide, else two.
      {
        id: "outseam",
        when: wideWaist(side, face, true),
        from: "kneeOut",
        bend: ["kneeOutHandle", hip] as const,
        ...curve,
      },
      {
        id: "outseam",
        when: wideWaist(side, face, false),
        from: "kneeOut",
        bend: ["kneeOutHandle", "sideBelow"] as const,
        ...curve,
      },
      {
        id: "outseam.hip",
        when: wideWaist(side, face, false),
        from: hip,
        bend: ["sideAbove", top("waistOut")] as const,
        ...curve,
      },
    ],
    darts:
      dart === undefined
        ? []
        : [
            // The stated intake is measured along the waist curve, and the fold
            // closes the chord between the two mouth points, `constructDart`'s
            // `startDartAlpha` and `endDartAlpha`. That chord is a little shorter
            // than the stated intake, and the fitting keeps the waist at its
            // length, so the dart takes the whole mouth run by its measure.
            {
              run: "mouth",
              ...(optional && { when: darted(true) }),
              at: mouthWidth(top, 1 / 2),
              from: "start",
              intake: mouthWidth(top, 1),
              depth: typeof dart.depth === "number"
                ? dart.depth
                : { at: 0, plus: { [`${side}.${face}.dartDepth`]: 1 } },
            },
          ],
  };
}

/** A multiple of the straight run across the dart's mouth. */
function mouthWidth(
  top: (id: string) => string,
  times: number,
): IAutoMovieGarmentDeclaration.Coordinate {
  return {
    at: 0,
    of: [
      {
        measure: "distance",
        from: top("dartMouthOut"),
        to: top("dartMouthIn"),
        times,
      },
    ],
  };
}

/** The runs that make up the waist of a piece: one, or two beside a dart. */
function waistRuns(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  side: Side,
  face: Face,
): readonly ISeamRun[] {
  const quarter = quarters(side)[FACES.indexOf(face)]!;
  const dart = params.darts.find((one) => one.quarter === quarter);
  if (dart === undefined) return [{ run: "waistband" }];
  if (dart.optional !== true)
    return [{ run: "waistband.out" }, { run: "mouth" }, { run: "waistband.in" }];
  const hasDart: IAutoMovieGarmentDeclaration.IPresence = { figure: `${side}.${face}.intake`, positive: true };
  return [
    { run: "waistband", when: { figure: `${side}.${face}.intake`, positive: false } },
    { run: "waistband.out", when: hasDart },
    { run: "mouth", when: hasDart },
    { run: "waistband.in", when: hasDart },
  ];
}

/** The front and the back quarter of one side. */
function quarters(
  side: Side,
): readonly [keyof AutoMovieArchetypeTrousers.IQuarters, keyof AutoMovieArchetypeTrousers.IQuarters] {
  return side === "left"
    ? ["frontLeft", "backLeft"]
    : ["frontRight", "backRight"];
}

/** A run of a seam, drawn while its condition holds. */
interface ISeamRun {
  readonly run: string;
  readonly when?: IAutoMovieGarmentDeclaration.IPresence;
}

/** While a quarter's waist reaches, or does not, farther out than its seat. */
function wideWaist(
  side: Side,
  face: Face,
  positive: boolean,
): IAutoMovieGarmentDeclaration.IPresence {
  return { figure: `${side}.${face}.wide`, positive };
}

/**
 * How the back's side corner is found, by whether the outseam has a run of its own above the
 * seat. One curve over the whole hip has no length to state there, and keeps the average corner.
 */
function corners(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  side: Side,
  face: Face,
): readonly { when?: IAutoMovieGarmentDeclaration.IPresence; lengths: readonly IAutoMovieGarmentDeclaration.ILength[] }[] {
  if (face === "front" || params.side === undefined) return [{ lengths: [] }];
  return [
    {
      when: wideWaist(side, face, false),
      lengths: [
        {
          runs: [{ piece: `${side}${FACE[face]}`, run: "outseam.hip" }],
          equals: params.side,
        },
      ],
    },
    { when: wideWaist(side, face, true), lengths: [] },
  ];
}

/** A run's condition, when it has one. */
/** The inseam's runs from the fork down. */
function inseam(side: Side): readonly ISeamRun[] {
  return [
    { run: "inseam" },
    { run: "inseam.shin", when: { figure: `${side}.shin`, positive: true } },
  ];
}

/** The outseam's runs from the hem up. */
function outseam(side: Side, face: Face): readonly ISeamRun[] {
  return [
    { run: "outseam.shin", when: { figure: `${side}.shin`, positive: true } },
    { run: "outseam" },
    { run: "outseam.hip", when: wideWaist(side, face, false) },
  ];
}

function limits(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IAutoMovieGarmentLimit[] {
  const positive = { above: 0, reason: "a measure is positive" };
  return [
    ...garmentLimits("block", trouserBlock(params), ["leg"], { above: 0, below: 1, reason: "both faces share the leg" }),
    ...pocketMouths(params.mouths, {
      front: params.pockets.front !== false,
      back: params.pockets.back !== false,
    }).limits,
    ...FACES.flatMap((face): IAutoMovieGarmentLimit[] => {
      const own: boolean | number = params.pockets[face];
      return typeof own === "number"
        ? [{ path: `pockets.${face}`, value: own, above: 0, reason: "a pocket goes in" }]
        : [];
    }),
    ...garmentLimits("", params, ["rise", "band"], positive),
    ...(params.side === undefined ? [] : [{
      path: "side", value: params.side, minimum: params.depth, reason: "the way down the side is no shorter than its height",
    }]),
    ...teethLimits("fly", params.fly, "the crotch's bend and the waist"),
    segmentsLimit(params.segments),
    { path: "density", value: params.density, ...positive },
    ...(params.spacing === undefined
      ? []
      : [{ path: "spacing", value: params.spacing, ...positive }]),
    ...sectionLimits("waist", params.waist),
    ...sectionLimits("seat", params.seat),
    ...GARMENT_QUARTERS.flatMap((name) => {
      const id: string = QUARTER[name];
      return [
        {
          path: `waistEase.${name}`,
          value: { at: 0, plus: { [`${id}.waistArc`]: 1 } },
          above: 0,
          reason: "the eased arc stays positive",
        },
        {
          path: `seatEase.${name}`,
          value: { at: 0, plus: { [`${id}.seatArc`]: 1 } },
          above: 0,
          reason: "the eased arc stays positive",
        },
      ];
    }),
    ...garmentLimits("crotch", params.crotch, FACES, positive),
    ...garmentLimits("centre", params.centre, FACES, {
      minimum: 0,
      reason: "a centre seam takes up no negative width",
    }),
    ...garmentLimits("allowance", params.allowance, ["seam", "waist", "hem"], {
      minimum: 0,
      reason: "a cut line lies outside its stitch line",
    }),
    ...params.levels.flatMap((level, i) => [
      {
        path: `levels[${i}].drop`,
        value: level.drop,
        above: params.levels[i - 1]?.drop ?? 0,
        below: params.depth,
        reason: "each level lies below the last and above the full seat",
      },
      ...sectionLimits(`levels[${i}].arcs`, level.arcs),
      ...GARMENT_QUARTERS.map((quarter): IAutoMovieGarmentLimit => ({
        path: `levels[${i}].ease.${quarter}`,
        value: { at: 0, plus: { [`levels.${i}.${quarter}`]: 1 } },
        above: 0,
        reason: "the eased arc stays positive before selecting the widest quarter",
      })),
    ]),
    ...params.darts.flatMap((dart, i) => {
      const id = QUARTER[dart.quarter];
      const when = dart.optional === true ? { when: { figure: `${id}.intake`, positive: true } } : {};
      const coord = (value: IAutoMovieGarmentDeclaration.Formula, fig: string): IAutoMovieGarmentDeclaration.Coordinate =>
        typeof value === "number" ? value : { at: 0, plus: { [fig]: 1 } };
      return [
        { path: `darts[${i}].intake`, value: coord(dart.intake, `${id}.intake`), ...when, ...positive },
        {
          path: `darts[${i}].depth`,
          value: coord(dart.depth, `${id}.dartDepth`),
          ...when,
          above: 0,
          below: params.depth,
          reason: "a dart ends above the full seat",
        },
        {
          path: `darts[${i}].centre`,
          value: coord(dart.centre, `${id}.dartCentre`),
          ...when,
          above: `darts.${i}.half`,
          reason: "the inner leg of a dart stays outside the centre seam",
        },
        {
          path: `darts[${i}].quarter`,
          value: params.darts.filter((one) => one.quarter === dart.quarter).length,
          maximum: 1,
          reason: "a quarter has at most one dart",
        },
      ];
    }),
    ...SIDES.flatMap((side) => [
      ...garmentLimits(
        side,
        params[side],
        ["thigh", "kneeGirth", "hem", "passage"],
        positive,
      ),
      {
        path: `${side}.knee`,
        value: typeof params[side].knee === "number"
          ? params[side].knee
          : { at: 0, plus: { [`${side}.legKnee`]: 1 } },
        ...positive,
      },
      {
        path: `${side}.inseam`,
        value: typeof params[side].inseam === "number"
          ? params[side].inseam
          : { at: 0, plus: { [`${side}.legInseam`]: 1 } },
        ...positive,
      },
      {
        path: `${side}.ease`,
        value: { at: 0, plus: { [`${side}.thigh`]: 1 } },
        above: 0,
        reason: "the finished leg girth stays positive",
      },
    ]),
  ];
}
