import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionGirth } from "../garment-pattern/sectionGirth";
import { sewRuns } from "../garment-pattern/sewRuns";
import { share } from "./share";
import { underwearBlock } from "./underwearBlock";
import { underwearCut } from "./underwearCut";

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
 * The underbust line is where a bra's band sits, the level of the under bust girth
 * of ISO 8559-1:2017, 5.3.8. The band hangs from it. Front and back share their
 * levels, and there is no dart.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/bibi` by Jonathan
 *   Haas on `designs/brian`: a knitted top without sleeves, cut to its `underbust`
 *   length with its ribbed band and its `lengthAdjustment` at 0. The steps name the
 *   lines of `bibi/src/shared.mjs` unless they say otherwise; 500-503 let no hem
 *   end above the underbust line.
 */
export function declareBra(
  location: IAutoMovieCompilerLocation | undefined,
  params: Underwear.IParams,
): IAutoMovieGarmentDeclaration {
  const { hpsToWaistBack } = params.measures;
  const cut: Underwear.IBraCut = underwearCut(params, "bra");
  const block: Underwear.IBraBlock = underwearBlock(params, "bra");
  return {
    type: "garment",
    location,
    id: "bra",
    name: "bra",
    density: params.support.fabric.density,
    spacing: params.spacing,
    figures: figures(params.measures, cut, block),
    pieces: SIDES.flatMap((side) =>
      FACES.flatMap((face) => pieces(params, cut, side, face)),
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
      ...garmentLimits("block.bra", block, ["collar", "pitch"], { above: 0, reason: "a piece has a width" }),
      ...garmentLimits("block.bra", block, ["underbust", "hem", "bend"], { reason: "a share is a finite number" }),
      ...garmentLimits(
        "block.bra.handles",
        block.handles,
        ["bust", "taper", "waist", "hem", "underarm", "strap", "neck"],
        { reason: "a share is a finite number" },
      ),
      ...FACES.flatMap((face) =>
        garmentLimits(`block.bra.armhole.${face}`, block.armhole[face], ["curve", "drop"], { reason: "a share is a finite number" }),
      ),
      ...garmentLimits(
        "cut.bra",
        cut,
        ["chest", "waist", "leastWaist", "shoulder", "underarm", "bandHeight", "bandLength", "strapWidth"],
        { above: 0, reason: "a piece has a width and a height" },
      ),
      ...garmentLimits("cut.bra", cut, ["strapFrom", "neckFront", "neckBack"], {
        minimum: 0,
        reason: "the neckline lies on or below the neck and the strap outside it",
      }),
      {
        path: "cut.bra.strapWidth",
        value: cut.strapFrom + cut.strapWidth,
        maximum: 1,
        reason: "the strap ends on the shoulder",
      },
      ...(cut.taper === "block" ? [] : [{
        path: "cut.bra.taper",
        value: cut.taper,
        minimum: 0,
        maximum: 1,
        reason: "the hem's width lies between the waist's and the chest's",
      }]),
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
        value: params.measures.shoulderSlope,
        minimum: 0,
        below: 90,
        reason: "a shoulder falls from the neck",
      },
      {
        path: "measures.waistToArmpit",
        value: of({ underarm: 1 }),
        above: 0,
        below: "bustLevel",
        reason: "the underarm lies between the shoulder and the bust line",
      },
      {
        path: "measures.waistToUnderbust",
        value: of({ underbust: 1 }),
        above: "bandTop",
        below: hpsToWaistBack,
        reason: "the band lies between the bust line and the waist",
      },
      {
        path: "measures.neck",
        value: of({ high: 1 }),
        below: "shoulder",
        reason: "the shoulder ends outside the neck",
      },
      {
        path: "measures.shoulderToShoulder",
        value: of({ pitch: 1 }),
        below: "chestWidth",
        reason: "the armhole runs out from its pitch to the underarm",
      },
      {
        path: "allowance",
        value: params.allowance,
        minimum: 0,
        reason: "a cut line lies outside its stitch line",
      },
      {
        path: "band",
        value: of({ band: 1 }),
        above: 0,
        reason: "a band has a height",
      },
    ],
  };
}

/** A sum of shares of declared figures, on a fixed part. */
function of(
  plus: Readonly<Record<string, number>>,
  at: number = 0,
): IAutoMovieGarmentDeclaration.Coordinate {
  return { at, plus };
}

/**
 * The levels below the high point of the shoulder and the widths of a quarter,
 * by the lines each step names.
 */
function figures(
  measures: Underwear.IMeasures,
  cut: Underwear.IBraCut,
  block: Underwear.IBraBlock,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { hpsToBust, hpsToWaistBack, waistToArmpit, waistToHips } = measures;
  return [
    { id: "measures.chest", value: sectionGirth(measures.chest) },
    { id: "measures.waist", value: sectionGirth(measures.waist) },
    { id: "measures.neck", value: measures.neck },
    { id: "slopeAngle", value: measures.shoulderSlope },
    // The pieces are placed by it: the high point of the shoulder above the waist.
    { id: "waistBack", value: hpsToWaistBack },
    { id: "bustLevel", value: hpsToBust },
    // `brian/src/base.mjs` 111-115.
    {
      id: "underarm",
      value: {
        type: "sum", values: [
          hpsToWaistBack,
          { type: "product", values: [-1, waistToArmpit, cut.underarm] },
        ],
      },
    },
    // The band's line lies below both the bust line and the block's hem.
    {
      id: "bandTop",
      value: {
        type: "most", values: ["bustLevel", { type: "product", values: ["underarm", block.hem] }],
      },
    },
    // 64 and 98.
    {
      id: "underbust",
      value: {
        type: "sum", values: [
          hpsToWaistBack,
          {
            type: "product", values: [
              -1,
              measures.waistToUnderbust === "block"
                ? { type: "product", values: [hpsToWaistBack, block.underbust] }
                : measures.waistToUnderbust,
            ],
          },
        ],
      },
    },
    // `waistband.mjs` 103-106.
    {
      id: "band",
      value: {
        type: "product", values: [
          { type: "sum", values: [hpsToWaistBack, waistToHips] },
          cut.bandHeight,
        ],
      },
    },
    // `brian/src/base.mjs` 82-93.
    {
      id: "shoulder",
      value: { type: "product", values: [measures.shoulderToShoulder, 0.5, cut.shoulder] },
    },
    { id: "high", value: { type: "product", values: ["measures.neck", 1 / block.collar] } },
    { id: "pitch", value: { type: "product", values: ["shoulder", block.pitch] } },
    // 42-53 and 88-95.
    {
      id: "chestWidth",
      value: { type: "product", values: ["measures.chest", cut.chest, 0.25] },
    },
    {
      id: "waistWidth",
      value: {
        type: "most", values: [
          { type: "product", values: ["measures.waist", cut.waist, 0.25] },
          { type: "product", values: ["chestWidth", cut.leastWaist] },
        ],
      },
    },
    ...(cut.taper !== "block"
      ? [{
          id: "hemWidth",
          value: {
            type: "sum" as const,
            values: [
              { type: "product" as const, values: ["chestWidth", cut.taper] },
              { type: "product" as const, values: ["waistWidth", 1 - cut.taper] },
            ],
          },
        }]
      : []),
    // 180-187: a share of the bust level, or the whole way to the underarm where that is
    // longer. A side that tapers to the hem ends there, so its handle is a share of
    // the way to it.
    {
      id: "bustDrop",
      value: cut.taper !== "block"
        ? {
            type: "product",
            values: [
              { type: "sum", values: ["underbust", { type: "product", values: [-1, hpsToBust] }] },
              block.handles.taper,
            ],
          }
        : {
            type: "most", values: [
              { type: "product", values: [hpsToBust, block.handles.bust] },
              { type: "sum", values: [hpsToBust, { type: "product", values: [-1, "underarm"] }] },
            ],
          },
    },
    // 452.
    {
      id: "waistRise",
      value: {
        type: "product", values: [
          { type: "sum", values: [hpsToWaistBack, { type: "product", values: [-1, "underarm"] }] },
          block.handles.waist,
        ],
      },
    },
    // 206-209.
    {
      id: "hemHandle",
      value: {
        type: "sum", values: [
          { type: "product", values: [-1, "underbust"] },
          {
            type: "product", values: [
              { type: "sum", values: ["underbust", { type: "product", values: [-1, hpsToBust] }] },
              block.handles.hem,
            ],
          },
        ],
      },
    },
    // 616-637: in from the underarm to the pitch.
    {
      id: "underarmIn",
      value: {
        type: "sum", values: [
          "chestWidth",
          {
            type: "product", values: [
              -1,
              { type: "sum", values: ["chestWidth", { type: "product", values: [-1, "pitch"] }] },
              block.handles.underarm,
            ],
          },
        ],
      },
    },
  ];
}

/** One quarter and the quarter of the band below it. */
function pieces(
  params: Underwear.IParams,
  cut: Underwear.IBraCut,
  side: Side,
  face: Face,
): IAutoMovieGarmentDeclaration.IPiece[] {
  const { segments, allowance } = params;
  const hemY: IAutoMovieGarmentDeclaration.Coordinate = of({ underbust: -1 });
  const rimY: IAutoMovieGarmentDeclaration.Coordinate = of({
    underbust: -1,
    band: -1,
  });
  const id: string = `${side}.${face}`;
  const mirror: boolean = (side === "left") !== (face === "front");
  const placement = (drop: number) => ({
    translation: {
      x: (side === "left" ? 1 : -1) * GARMENT_STAND.middle,
      y: of({ waistBack: 1 }, -drop),
      // An armhole cut above the armpit starts both oblique quarters at the larger of
      // the two bodice clearances.
      z: cut.underarm > 1 && face === "back"
        ? -GARMENT_STAND.bodice.front : GARMENT_STAND.bodice[face],
    },
    // Each quarter faces the bisector between centre and side. Drawing
    // its lateral seam straight in from a frontal plane can trap an arm
    // between the front and back panels before the armhole is sewn.
    turn: { y: (face === "front" ? 0 : 180) + (mirror ? -45 : 45) },
  });
  const curve = { segments, allowance };
  const seam = sidePoints(cut.taper);
  const width = share("x", ORIGIN, "hem", cut.bandLength);
  return [
    {
      id,
      grain: UP,
      mirror,
      placement: placement(0),
      points: [...seam, ...topPoints(face, cut, underwearBlock(params, "bra"))],
      runs: [
        // 504-512. The side ends square to it, so the source's curve is straight.
        { id: "hem", from: { x: 0, y: hemY }, ...curve },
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
          from: { x: 0, y: rimY },
          opening: "band",
          ...curve,
        },
        { id: "side", from: { x: width, y: rimY }, allowance },
        { id: "join", from: { x: width, y: hemY }, ...curve },
        { id: "centre", from: { x: 0, y: hemY }, allowance },
      ],
    },
  ];
}

/** The side from the bust line down to the hem. */
function sidePoints(
  taper: Underwear.IBraCut["taper"],
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const chest: IAutoMovieGarmentDeclaration.Coordinate = of({ chestWidth: 1 });
  const waist: IAutoMovieGarmentDeclaration.Coordinate = of({ waistWidth: 1 });
  return [
    { type: "point", id: "bust", x: chest, y: of({ bustLevel: -1 }) },
    // 180-187.
    {
      type: "point",
      id: "bustHandle",
      x: chest,
      y: of({ bustDrop: -1, bustLevel: -1 }),
    },
    ...(taper !== "block"
      ? [{ type: "point" as const, id: "hem", x: of({ hemWidth: 1 }), y: of({ underbust: -1 }) }]
      : [
          { type: "point" as const, id: "waist", x: waist, y: of({ waistBack: -1 }) },
          // 452.
          {
            type: "point" as const,
            id: "waistHandle",
            x: waist,
            y: of({ waistRise: 1, waistBack: -1 }),
          },
          // 352-367.
          {
            type: "cross" as const,
            id: "hem",
            curve: { from: "bust", bend: ["bustHandle", "waistHandle"] as const, to: "waist" },
            y: of({ underbust: -1 }),
          },
        ]),
    // 206-209.
    {
      type: "point",
      id: "hemHandle",
      x: share("x", ORIGIN, "hem", 1),
      y: of({ hemHandle: 1 }),
    },
  ];
}

/** The armhole, the strap and the neckline. */
function topPoints(
  face: Face,
  cut: Underwear.IBraCut,
  block: Underwear.IBraBlock,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const shoulder: IAutoMovieGarmentDeclaration.Coordinate = of({ shoulder: 1 });
  const level: IAutoMovieGarmentDeclaration.Coordinate = of({ underarm: -1 });
  const depth: number = face === "front" ? cut.neckFront : cut.neckBack;
  const { armhole, handles } = block;
  const { curve, drop } = armhole[face];
  return [
    // `brian/src/base.mjs` 82-93.
    { type: "point", id: "high", x: of({ high: 1 }), y: 0 },
    {
      type: "shift",
      id: "slope",
      from: "high",
      degrees: of({ slopeAngle: -1 }),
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
      fraction: cut.strapFrom,
    },
    {
      type: "point",
      id: "centre",
      x: 0,
      y: {
        ...share("y", ORIGIN, "neck", 1 - depth),
        plus: { bustLevel: -depth },
      },
    },
    {
      type: "point",
      id: "centreHandle",
      x: share("x", ORIGIN, "neck", block.bend),
      y: share("y", ORIGIN, "centre", 1),
    },
    {
      type: "toward",
      id: "neckAim",
      from: "neck",
      to: "tip",
      length: share("y", "centre", "neck", handles.neck + block.bend),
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
      fraction: cut.strapFrom + cut.strapWidth,
    },
    { type: "point", id: "underarm", x: of({ chestWidth: 1 }), y: level },
    {
      type: "toward",
      id: "strapAim",
      from: "strap",
      to: "high",
      length: share("y", "underarm", "strap", handles.strap),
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
      x: of({ underarmIn: 1 }),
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
