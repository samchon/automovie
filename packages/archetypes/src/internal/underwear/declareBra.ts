import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../garment/AutoMovieArchetypeUnderwear";
import { FREESEWING_BODY } from "../garment-pattern/FREESEWING_BODY";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { BIBI_BLOCK } from "./BIBI_BLOCK";
import { share } from "./share";

type Face = "front" | "back";
type Side = "left" | "right";

const FACES: readonly Face[] = ["front", "back"];
const SIDES: readonly Side[] = ["left", "right"];
const UP = { x: 0, y: 1 };
const ORIGIN = { x: 0, y: 0 };

/**
 * A sports bra: a front and a back that end on the underbust line, and the band
 * below it. Each quarter is measured outward from its centre line and down from
 * the high point of the shoulder.
 *
 * It follows FreeSewing's knitted top `designs/bibi` (Jonathan Haas) on the block
 * `designs/brian`, of freesewing/freesewing `8a8de5a271` (MIT), without sleeves,
 * cut to its `underbust` length and with its ribbed band. The steps name the lines
 * of `bibi/src/shared.mjs` unless they say otherwise. The underbust line is where a
 * bra's band sits (https://freesewing.eu/docs/measurements/underbust), the level
 * of the under bust girth of ISO 8559-1:2017, 5.3.8. The band hangs from it
 * because the source lets no hem end higher (500-503).
 *
 * Front and back share their levels, the source's `lengthAdjustment` at 0, and it
 * has no dart.
 */
export function declareBra(params: Underwear.IParams): IAutoMovieGarmentDeclaration {
  const { chest, hpsToBust, hpsToWaistBack } = params.measures;
  const { underarm, underbust, band } = levels(params.measures);
  const shoulder: number = params.measures.shoulderToShoulder / 2;
  return {
    name: "bra",
    density: params.support.fabric.density,
    spacing: params.spacing,
    pieces: SIDES.flatMap((side) =>
      FACES.flatMap((face) => pieces(params, side, face)),
    ),
    seams: [
      ...["", ".band"].flatMap((part) => [
        sewRuns(
          `front.centre${part}`,
          `left.front${part}`,
          `right.front${part}`,
          ["centre"],
        ),
        sewRuns(`back.centre${part}`, `right.back${part}`, `left.back${part}`, [
          "centre",
        ]),
      ]),
      ...SIDES.flatMap((side) => {
        // The piece named first is the one its chart does not mirror.
        const [a, b]: readonly Face[] =
          side === "left" ? FACES : [...FACES].reverse();
        return [
          sewRuns(`${side}.side`, `${side}.${a}`, `${side}.${b}`, [
            "side",
            "side.chest",
          ]),
          sewRuns(`${side}.side.band`, `${side}.${a}.band`, `${side}.${b}.band`, [
            "side",
          ]),
          sewRuns(`${side}.shoulder`, `${side}.${a}`, `${side}.${b}`, [
            "shoulder",
          ]),
          // The band is sewn stretched, `waistband.mjs` 137.
          ...FACES.map((face) => ({
            ...sewRuns(
              `${side}.${face}.hem`,
              `${side}.${face}`,
              `${side}.${face}.band`,
              ["hem"],
              ["join"],
            ),
            ease: "spread" as const,
          })),
        ];
      }),
    ],
    limits: [
      ...garmentLimits(
        "measures",
        params.measures,
        [
          "chest",
          "waist",
          "neck",
          "shoulderToShoulder",
          "hpsToBust",
          "hpsToWaistBack",
          "waistToArmpit",
          "waistToHips",
        ],
        { above: 0, reason: "a measure is positive" },
      ),
      {
        path: "measures.shoulderSlope",
        value: params.measures.shoulderSlope ?? FREESEWING_BODY.shoulderSlope,
        minimum: 0,
        below: 90,
        reason: "a shoulder falls from the neck",
      },
      {
        path: "measures.waistToArmpit",
        value: underarm,
        above: 0,
        below: hpsToBust,
        reason: "the underarm lies between the shoulder and the bust line",
      },
      {
        path: "measures.waistToUnderbust",
        value: underbust,
        above: Math.max(hpsToBust, underarm * BIBI_BLOCK.hem),
        below: hpsToWaistBack,
        reason: "the band lies between the bust line and the waist",
      },
      {
        path: "measures.neck",
        value: params.measures.neck / BIBI_BLOCK.collar,
        below: shoulder,
        reason: "the shoulder ends outside the neck",
      },
      {
        path: "measures.shoulderToShoulder",
        value: shoulder * BIBI_BLOCK.pitch,
        below: (chest * BIBI_BLOCK.girth.chest) / 4,
        reason: "the armhole runs out from its pitch to the underarm",
      },
      {
        path: "allowance",
        value: params.allowance,
        minimum: 0,
        reason: "a cut line lies outside its stitch line",
      },
      { path: "band", value: band, above: 0, reason: "a band has a height" },
    ],
  };
}

/** Levels below the high point of the shoulder, and the band's height. */
function levels(measures: Underwear.IMeasures) {
  const { hpsToWaistBack, waistToArmpit, waistToUnderbust, waistToHips } =
    measures;
  return {
    // `brian/src/base.mjs` 111-115.
    underarm: hpsToWaistBack - waistToArmpit * BIBI_BLOCK.underarm,
    // 64 and 98.
    underbust:
      hpsToWaistBack -
      (waistToUnderbust ?? hpsToWaistBack * BIBI_BLOCK.underbust),
    // `waistband.mjs` 103-106.
    band: (hpsToWaistBack + waistToHips) * BIBI_BLOCK.band.height,
  };
}

/** One quarter and the quarter of the band below it. */
function pieces(
  params: Underwear.IParams,
  side: Side,
  face: Face,
): IAutoMovieGarmentDeclaration.IPiece[] {
  const { measures, segments, allowance } = params;
  const { underbust, band } = levels(measures);
  const id: string = `${side}.${face}`;
  const mirror: boolean = (side === "left") !== (face === "front");
  const placement = (drop: number) => ({
    translation: {
      x: (side === "left" ? 1 : -1) * GARMENT_STAND.middle,
      y: measures.hpsToWaistBack - drop,
      z: GARMENT_STAND.bodice[face],
    },
    turn: { y: face === "front" ? 0 : 180 },
  });
  const curve = { segments, allowance };
  const seam = sidePoints(measures);
  const width = share("x", ORIGIN, "hem", BIBI_BLOCK.band.length);
  return [
    {
      id,
      grain: UP,
      mirror,
      placement: placement(0),
      points: [...seam, ...topPoints(measures, face)],
      runs: [
        // 504-512. The side ends square to it, so the source's curve is straight.
        { id: "hem", from: { x: 0, y: -underbust }, ...curve },
        // 368-383.
        {
          id: "side",
          from: "hem",
          bend: ["hemHandle", "bustHandle"],
          ...curve,
        },
        { id: "side.chest", from: "bust", allowance },
        // 639-643.
        {
          id: "armhole",
          from: "underarm",
          bend: ["underarmHandle", "strapHandle"],
          opening: `${side}.armhole`,
          ...curve,
        },
        { id: "shoulder", from: "strap", allowance },
        // `front.mjs` 137-140, `back.mjs` 82-85.
        {
          id: "neck",
          from: "neck",
          bend: ["neckHandle", "centreHandle"],
          opening: "neck",
          ...curve,
        },
        { id: "centre", from: "centre", allowance },
      ],
    },
    // 712-716, one layer of it, and `waistband.mjs` 122-137.
    {
      id: `${id}.band`,
      grain: UP,
      mirror,
      placement: placement(GARMENT_STAND.cuff),
      points: seam,
      runs: [
        {
          id: "rim",
          from: { x: 0, y: -underbust - band },
          opening: "band",
          ...curve,
        },
        { id: "side", from: { x: width, y: -underbust - band }, allowance },
        { id: "join", from: { x: width, y: -underbust }, ...curve },
        { id: "centre", from: { x: 0, y: -underbust }, allowance },
      ],
    },
  ];
}

/** The side from the bust line down to the hem. */
function sidePoints(
  measures: Underwear.IMeasures,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { hpsToBust, hpsToWaistBack } = measures;
  const { underarm, underbust } = levels(measures);
  // 42-53 and 88-95.
  const chest: number = (measures.chest * BIBI_BLOCK.girth.chest) / 4;
  const waist: number = Math.max(
    (measures.waist * BIBI_BLOCK.girth.waist) / 4,
    chest * BIBI_BLOCK.waist,
  );
  return [
    { type: "point", id: "bust", x: chest, y: -hpsToBust },
    // 180-187.
    {
      type: "point",
      id: "bustHandle",
      x: chest,
      y:
        -hpsToBust -
        (underarm > hpsToBust * 0.8 ? hpsToBust * 0.2 : hpsToBust - underarm),
    },
    { type: "point", id: "waist", x: waist, y: -hpsToWaistBack },
    // 452.
    {
      type: "point",
      id: "waistHandle",
      x: waist,
      y: -hpsToWaistBack + (hpsToWaistBack - underarm) * 0.2,
    },
    // 352-367.
    {
      type: "cross",
      id: "hem",
      curve: { from: "bust", bend: ["bustHandle", "waistHandle"], to: "waist" },
      y: -underbust,
    },
    // 206-209, with `curvatureAdjustment` at one half.
    {
      type: "point",
      id: "hemHandle",
      x: share("x", ORIGIN, "hem", 1),
      y: -underbust + (underbust - hpsToBust) / 2,
    },
  ];
}

/** The armhole, the strap and the neckline. */
function topPoints(
  measures: Underwear.IMeasures,
  face: Face,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { hpsToBust, shoulderToShoulder } = measures;
  const shoulder: number = shoulderToShoulder / 2;
  const level: number = -levels(measures).underarm;
  const chest: number = (measures.chest * BIBI_BLOCK.girth.chest) / 4;
  const depth: number = BIBI_BLOCK.neck[face];
  const { curve, drop } = BIBI_BLOCK.armhole[face];
  return [
    // `brian/src/base.mjs` 82-93.
    { type: "point", id: "high", x: measures.neck / BIBI_BLOCK.collar, y: 0 },
    {
      type: "shift",
      id: "slope",
      from: "high",
      degrees: -(measures.shoulderSlope ?? FREESEWING_BODY.shoulderSlope),
      length: shoulder,
    },
    {
      type: "meet",
      id: "tip",
      a: ["high", "slope"],
      b: [
        { x: shoulder, y: 0 },
        { x: shoulder, y: -1 },
      ],
    },
    // `front.mjs` 122-135 and `back.mjs` 67-80.
    {
      type: "toward",
      id: "neck",
      from: "high",
      to: "tip",
      fraction: BIBI_BLOCK.strap.inner,
    },
    {
      type: "point",
      id: "centre",
      x: 0,
      y: share("y", ORIGIN, "neck", 1 - depth, -hpsToBust * depth),
    },
    {
      type: "point",
      id: "centreHandle",
      x: share("x", ORIGIN, "neck", BIBI_BLOCK.bend),
      y: share("y", ORIGIN, "centre", 1),
    },
    {
      type: "toward",
      id: "neckAim",
      from: "neck",
      to: "tip",
      length: share("y", "centre", "neck", 0.2 + BIBI_BLOCK.bend),
    },
    {
      type: "rotate",
      id: "neckHandle",
      point: "neckAim",
      about: "neck",
      degrees: -90,
    },
    // 608-614.
    {
      type: "toward",
      id: "strap",
      from: "high",
      to: "tip",
      fraction: BIBI_BLOCK.strap.outer,
    },
    { type: "point", id: "underarm", x: chest, y: level },
    {
      type: "toward",
      id: "strapAim",
      from: "strap",
      to: "high",
      length: share("y", "underarm", "strap", 0.2),
    },
    {
      type: "rotate",
      id: "strapDown",
      point: "strapAim",
      about: "strap",
      degrees: 90,
    },
    // 616-637, from the handle of `brian/src/base.mjs` 160.
    {
      type: "point",
      id: "underarmIn",
      x: chest - ((chest - shoulder * BIBI_BLOCK.pitch) * 3) / 4,
      y: level,
    },
    {
      type: "meet",
      id: "corner",
      a: ["strap", "strapDown"],
      b: ["underarm", "underarmIn"],
    },
    {
      type: "toward",
      id: "cornerDrop",
      from: "strap",
      to: "corner",
      fraction: 1 + drop,
    },
    {
      type: "toward",
      id: "underarmHandle",
      from: "underarmIn",
      to: "corner",
      fraction: curve,
    },
    {
      type: "toward",
      id: "strapHandle",
      from: "strapDown",
      to: "cornerDrop",
      fraction: curve,
    },
  ];
}
