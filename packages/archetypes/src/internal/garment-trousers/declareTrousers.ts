import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { TITAN_BLOCK } from "./TITAN_BLOCK";
import { trouserPoints } from "./trouserPoints";
import { trouserSeat } from "./trouserSeat";

type Face = "front" | "back";
type Side = "left" | "right";

const FACES: readonly Face[] = ["front", "back"];
const SIDES: readonly Side[] = ["left", "right"];

/** Each face as the second word of a piece's name. */
const FACE = { front: "Front", back: "Back" } as const;

/**
 * Trousers of four quarters with a cut-on waistband, the fork along `Y = 0` and
 * each quarter measured outward from its centre line.
 *
 * Each quarter follows FreeSewing's trouser block, `designs/titan` of
 * freesewing/freesewing `8a8de5a271` (MIT, Joost De Cock), whose lines the steps
 * name. The fork moves and the waist turns until the centre seam is as long as
 * the wearer's, and the front leg then meets the back's.
 *
 * The waist stays the top of the cloth, as the block draws it without a separate
 * waistband (`back.mjs` 237-240), so the band only states how deep the wearer's
 * waist holds it.
 *
 * A dart follows `PantPanel` in `assets/garment_programs/pants.py` of
 * maria-korosteleva/GarmentCode `d449629979` (MIT, Maria Korosteleva): a straight
 * waist is cut wider toward the side by the intake (69-72), and the dart opens it
 * at its distance from the centre seam (124-129 and 157-174).
 */
export function declareTrousers(
  params: Trousers.IParams,
): IAutoMovieGarmentDeclaration {
  const { rise, depth, band } = params;
  const centre = ["rise", "crotch"];
  return {
    name: "trousers",
    density: params.density ?? 1,
    spacing: params.spacing,
    pieces: SIDES.flatMap((side) => FACES.map((face) => piece(params, side, face))),
    unknowns: SIDES.flatMap((side) => {
      const { knee, inseam: length } = params[side];
      const leg: number = Math.min(knee, length);
      return [
        // The fork stays outside the centre line, within the seat's own width.
        ...FACES.map((face, i) => {
          const seat: number = trouserSeat(params, quarters(side)[i]!);
          return {
            id: `${side}.${face}.fork`,
            above: -seat,
            below: seat * TITAN_BLOCK.fork,
          };
        }),
        // The knee, or the hem above it, stays below the fork.
        { id: `${side}.raise`, above: -leg, below: leg },
        { id: `${side}.out`, above: -90, below: 90 },
        { id: `${side}.in`, above: -90, below: 90 },
      ];
    }),
    solve: SIDES.flatMap((side): IAutoMovieGarmentDeclaration.IFitting[] => {
      const names = (runs: typeof outseam, face: Face) =>
        runs(params, side, face).map((run) => ({
          piece: `${side}${FACE[face]}`,
          run,
        }));
      const lengths = [inseam, outseam].map((runs) => ({
        runs: names(runs, "front"),
        equals: { runs: names(runs, "back") },
      }));
      return [
        // `back.mjs` 173-211 and `front.mjs` 237-275.
        ...FACES.map((face) => ({
          unknowns: [`${side}.${face}.fork`],
          lengths: [
            {
              runs: centre.map((run) => ({ piece: `${side}${FACE[face]}`, run })),
              equals: params.crotch[face] + params.crotchEase[face],
            },
          ],
        })),
        // `front.mjs` 285-295.
        { unknowns: [`${side}.raise`], lengths, first: true },
        { unknowns: [`${side}.out`, `${side}.in`], lengths },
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
        ).map(([id, runs]) =>
          sewRuns(
            `${side}.${id}`,
            `${side}${FACE[a!]}`,
            `${side}${FACE[b!]}`,
            runs(params, side, a!),
            runs(params, side, b!),
          ),
        );
      }),
      // It walks from the waist to the fork.
      sewRuns("FrontRise", "leftFront", "rightFront", centre),
      sewRuns("BackRise", "rightBack", "leftBack", centre),
    ],
    holds: [{ opening: "waist", depth: band }],
    passages: SIDES.map((side) => ({
      opening: `${side}.cuff`,
      girth: params[side].passage,
    })),
    limits: [
      ...limits(params),
      ...SIDES.flatMap((side): IAutoMovieGarmentLimit[] => {
        const width = (point: (face: Face) => IAutoMovieGarmentDeclaration.Point) => ({
          across: FACES.map((face) => ({
            piece: `${side}${FACE[face]}`,
            point: point(face),
          })),
        });
        const [front, back] = quarters(side);
        return [
          {
            path: `${side}.thigh`,
            value: width((face) => (face === "front" ? "fork.fit" : "fork")),
            minimum: params[side].thigh + params[side].ease,
            reason: "the seat and the fork give the thigh its ease",
          },
          ...params.levels.map(({ drop, arcs, ease }, i) => ({
            path: `levels[${i}]`,
            value: width(() => ({ x: 0, y: rise - drop })),
            minimum: arcs[front] + ease[front] + arcs[back] + ease[back],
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
}

function piece(
  params: Trousers.IParams,
  side: Side,
  face: Face,
): IAutoMovieGarmentDeclaration.IPiece {
  const { segments } = params;
  const { seam, waist, hem } = params.allowance;
  const leg: Trousers.ILeg = params[side];
  const covered: boolean = leg.knee < leg.inseam;
  const dart: Trousers.IDart | undefined = params.darts.find(
    (one) => one.quarter === quarters(side)[FACES.indexOf(face)],
  );
  // The front's top as it lies once its leg meets the back's.
  const top = (id: string): string => (face === "front" ? `${id}.fit` : id);
  const hip: string = face === "front" ? "side.out" : "side";
  const curve = { segments, allowance: seam };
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
        x: (side === "left" ? 1 : -1) * GARMENT_STAND.middle,
        y: -params.rise,
        z: GARMENT_STAND.bottoms[face],
      },
      turn: { y: face === "front" ? 0 : 180 },
    },
    points: trouserPoints(params, side, face),
    runs: [
      {
        id: "waistband",
        from: top("waistOut"),
        allowance: waist,
        opening: "waist",
      },
      // `back.mjs` 68-70, `front.mjs` 69-70.
      { id: "rise", from: top("waistIn"), allowance: seam },
      {
        id: "crotch",
        from: top("start"),
        bend: [top("startHandle"), top("forkHandle")],
        ...curve,
      },
      // `back.mjs` 26-32, `front.mjs` 25-31.
      {
        id: "inseam",
        from: top("fork"),
        bend: ["inseamHandle", "kneeInHandle"],
        ...(covered ? {} : { notches }),
        ...curve,
      },
      ...(covered
        ? [{ id: "inseam.shin", from: "kneeIn", allowance: seam, notches }]
        : []),
      {
        id: "hem",
        from: covered ? "floorIn" : "kneeIn",
        segments,
        allowance: hem,
        opening: `${side}.cuff`,
      },
      // `back.mjs` 36-58, `front.mjs` 35-57.
      ...(covered
        ? [{ id: "outseam.shin", from: "floorOut", allowance: seam }]
        : []),
      ...(wide(params, side, face)
        ? [
            {
              id: "outseam",
              from: "kneeOut",
              bend: ["kneeOutHandle", hip] as const,
              ...curve,
            },
          ]
        : [
            {
              id: "outseam",
              from: "kneeOut",
              bend: ["kneeOutHandle", "sideBelow"] as const,
              ...curve,
            },
            {
              id: "outseam.hip",
              from: hip,
              bend: ["sideAbove", top("waistOut")] as const,
              ...curve,
            },
          ]),
    ],
    darts:
      dart === undefined
        ? []
        : [
            {
              run: "waistband",
              at: dart.centre,
              from: "end",
              intake: dart.intake,
              depth: dart.depth,
            },
          ],
  };
}

/** The front and the back quarter of one side. */
function quarters(
  side: Side,
): readonly [keyof Trousers.IQuarters, keyof Trousers.IQuarters] {
  return side === "left"
    ? ["frontLeft", "backLeft"]
    : ["frontRight", "backRight"];
}

/** Whether the waist reaches farther out than the seat does. */
function wide(params: Trousers.IParams, side: Side, face: Face): boolean {
  const quarter = quarters(side)[FACES.indexOf(face)]!;
  const intake: number =
    params.darts.find((one) => one.quarter === quarter)?.intake ?? 0;
  return (
    params.centre[face] +
      params.waist[quarter] +
      params.waistEase[quarter] +
      intake >
    trouserSeat(params, quarter)
  );
}

/** The inseam's runs from the fork down. */
function inseam(params: Trousers.IParams, side: Side): readonly string[] {
  return params[side].knee < params[side].inseam
    ? ["inseam", "inseam.shin"]
    : ["inseam"];
}

/** The outseam's runs from the hem up. */
function outseam(
  params: Trousers.IParams,
  side: Side,
  face: Face,
): readonly string[] {
  return [
    ...(params[side].knee < params[side].inseam ? ["outseam.shin"] : []),
    "outseam",
    ...(wide(params, side, face) ? [] : ["outseam.hip"]),
  ];
}

function limits(params: Trousers.IParams): IAutoMovieGarmentLimit[] {
  const positive = { above: 0, reason: "a measure is positive" };
  const eases = { reason: "an ease is a finite length" };
  return [
    ...garmentLimits("", params, ["rise", "band"], positive),
    { path: "density", value: params.density ?? 1, ...positive },
    ...(params.spacing === undefined
      ? []
      : [{ path: "spacing", value: params.spacing, ...positive }]),
    ...garmentLimits("waist", params.waist, GARMENT_QUARTERS, positive),
    ...garmentLimits("waistEase", params.waistEase, GARMENT_QUARTERS, eases),
    ...garmentLimits("seat", params.seat, GARMENT_QUARTERS, positive),
    ...garmentLimits("seatEase", params.seatEase, GARMENT_QUARTERS, eases),
    ...GARMENT_QUARTERS.flatMap((name) => [
      {
        path: `waistEase.${name}`,
        value: params.waist[name] + params.waistEase[name],
        above: 0,
        reason: "the eased arc stays positive",
      },
      {
        path: `seatEase.${name}`,
        value: params.seat[name] + params.seatEase[name],
        above: 0,
        reason: "the eased arc stays positive",
      },
    ]),
    ...garmentLimits("crotch", params.crotch, FACES, positive),
    ...garmentLimits("crotchEase", params.crotchEase, FACES, eases),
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
      ...garmentLimits(`levels[${i}].arcs`, level.arcs, GARMENT_QUARTERS, positive),
      ...garmentLimits(`levels[${i}].ease`, level.ease, GARMENT_QUARTERS, eases),
    ]),
    ...params.darts.flatMap((dart, i) => [
      { path: `darts[${i}].intake`, value: dart.intake, ...positive },
      {
        path: `darts[${i}].depth`,
        value: dart.depth,
        above: 0,
        below: params.depth,
        reason: "a dart ends above the full seat",
      },
      {
        path: `darts[${i}].centre`,
        value: dart.centre,
        above: dart.intake / 2,
        reason: "the inner leg of a dart stays outside the centre seam",
      },
      {
        path: `darts[${i}].quarter`,
        value: params.darts.filter((one) => one.quarter === dart.quarter).length,
        maximum: 1,
        reason: "a quarter has at most one dart",
      },
    ]),
    ...SIDES.flatMap((side) =>
      garmentLimits(
        side,
        params[side],
        ["thigh", "ease", "knee", "kneeGirth", "hem", "passage", "inseam"],
        positive,
      ),
    ),
  ];
}
