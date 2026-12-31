import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSectionMeasure,
} from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear } from "../../../../../templates/garments/AutoMovieArchetypeUnderwear";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sectionArc } from "../garment-pattern/sectionArc";
import { sectionGirth } from "../garment-pattern/sectionGirth";
import type { IUnderwearPanels } from "./IUnderwearPanels";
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
 * the high point of the shoulder of the back.
 *
 * The underbust line is where a bra's band sits, the level of the under bust girth
 * of ISO 8559-1:2017, 5.3.8. The band hangs from it. Front and back share every
 * level from the waist up to the underarm. Above it the front is as much longer as
 * the way over the bust is, and there is no dart.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): Bibi by Jonathan Haas on
 *   Brian, a knitted top without sleeves, cut to its `underbust` length with its ribbed band
 *   and its `lengthAdjustment` at 0. It lets no hem end above the underbust line
 */
export function declareBra(
  params: AutoMovieArchetypeUnderwear.IBlockDraft,
): IUnderwearPanels {
  const { hpsToWaistBack } = params.measures;
  const measured: boolean = typeof params.measures.chest === "string" ||
    typeof params.measures.waist === "string";
  const quarters: readonly string[] = measured
    ? SIDES.flatMap((side: Side): string[] =>
        FACES.map((face: Face): string => `${side}.${face}.`),
      )
    : [""];
  const cut: AutoMovieArchetypeUnderwear.IBraCut = underwearCut(params, "bra");
  const block: AutoMovieArchetypeUnderwear.IBraBlock = underwearBlock(params, "bra");
  const slope = params.fit === "close" ? params.measures.shoulderSlope : undefined;
  return {
    figures: [
      ...figures(params.measures, cut, block, quarters, slope),
      ...(params.rings?.trunk === undefined ? [{ id: "bandDrop", value: GARMENT_STAND.cuff }] : []),
    ],
    pieces: SIDES.flatMap((side: Side): IAutoMovieGarmentDeclaration.IPiece[] =>
      FACES.flatMap((face: Face): IAutoMovieGarmentDeclaration.IPiece[] =>
        pieces(params, cut, block, side, face, measured)),
    ),
    seams: [
      ...["", ".band"].flatMap((part) => [
        ...AutoMovieArchetypeGarmentSeam.sew({
          id: `front.centre${part}`,
          a: `left.front${part}`,
          b: `right.front${part}`,
          runs: ["centre"],
        }).seams!,
        ...AutoMovieArchetypeGarmentSeam.sew({
          id: `back.centre${part}`,
          a: `right.back${part}`,
          b: `left.back${part}`,
          runs: ["centre"],
        }).seams!,
      ]),
      ...SIDES.flatMap((side) => {
        // The piece named first is the one its chart does not mirror.
        const [a, b]: readonly Face[] =
          side === "left" ? FACES : [...FACES].reverse();
        return [
          ...AutoMovieArchetypeGarmentSeam.sew({
            id: `${side}.side`,
            a: `${side}.${a}`,
            b: `${side}.${b}`,
            runs: ["side", "side.chest"],
          }).seams!,
          ...AutoMovieArchetypeGarmentSeam.sew({
            id: `${side}.side.band`,
            a: `${side}.${a}.band`,
            b: `${side}.${b}.band`,
            runs: ["side"],
          }).seams!,
          // The two faces have their own slopes, and the longer one is eased into the other.
          ...AutoMovieArchetypeGarmentSeam.sew({
            id: `${side}.shoulder`,
            a: `${side}.${a}`,
            b: `${side}.${b}`,
            runs: ["shoulder"],
            ease: "spread",
          }).seams!,
          // The band is sewn stretched.
          ...FACES.flatMap((face) => AutoMovieArchetypeGarmentSeam.sew({
            id: `${side}.${face}.hem`,
            a: `${side}.${face}`,
            b: `${side}.${face}.band`,
            runs: ["hem"],
            others: ["join"],
            ease: "spread",
          }).seams!),
        ];
      }),
    ],
    limits: [
      ...garmentLimits("block.bra", block, ["collar", "pitch"], { above: 0, reason: "a piece has a width" }),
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
        value: of({ strapEnd: 1 }),
        maximum: 1,
        reason: "the strap ends on the shoulder",
      },
      {
        path: "cut.bra.underarm",
        value: cut.underarm,
        maximum: 1,
        reason: "the cloth between front and back ends below the armpit",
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
          "hpsToWaistFront",
          "hpsToWaistBack",
          "waistToArmpit",
          "waistToHips",
        ],
        { above: 0, reason: "a measure is positive" },
      ),
      ...garmentLimits("measures", params.measures, ["shoulderSlopeFront", "shoulderSlopeBack"], {
        minimum: 0,
        below: 90,
        reason: "a shoulder falls from the neck",
      }),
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
      ...(slope === undefined ? [] : [{
        path: "measures.shoulderSlope", value: slope, minimum: 0, below: 90,
        reason: "a shoulder falls from the neck",
      }]),
      ...quarters.map((key: string): IAutoMovieGarmentLimit => ({
        path: "measures.shoulderToShoulder",
        value: of({ pitch: 1 }),
        below: key + (slope === undefined ? "chestWidth" : "chestOnSlope"),
        reason: "the armhole runs out from its pitch to the underarm",
      })),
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
 * The levels below the high point of the shoulder of the back and the widths of a quarter.
 */
function figures(
  measures: AutoMovieArchetypeUnderwear.IMeasures,
  cut: AutoMovieArchetypeUnderwear.IBraCut,
  block: AutoMovieArchetypeUnderwear.IBraBlock,
  quarters: readonly string[],
  slope: number | undefined,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { hpsToBust, hpsToWaistFront, hpsToWaistBack, waistToArmpit, waistToHips } = measures;
  return [
    { id: "measures.chest", value: sectionGirth(measures.chest) },
    { id: "measures.waist", value: sectionGirth(measures.waist) },
    { id: "measures.neck", value: measures.neck },
    { id: "front.slopeAngle", value: measures.shoulderSlopeFront },
    { id: "back.slopeAngle", value: measures.shoulderSlopeBack },
    // The pieces are placed by it: the high point of the shoulder above the waist.
    { id: "waistBack", value: hpsToWaistBack },
    // How much longer the front is, which its shoulder rises above the back's on the flat cloth.
    {
      id: "frontRise",
      value: { type: "sum", values: [hpsToWaistFront, { type: "product", values: [-1, hpsToWaistBack] }] },
    },
    {
      id: "bustLevel",
      value: { type: "sum", values: [hpsToBust, { type: "product", values: [-1, "frontRise"] }] },
    },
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
    {
      id: "band",
      value: {
        type: "product", values: [
          { type: "sum", values: [hpsToWaistBack, waistToHips] },
          cut.bandHeight,
        ],
      },
    },
    { id: "high", value: { type: "quotient", numerator: "measures.neck", denominator: block.collar } },
    {
      id: "shoulder",
      // On a measured back, half the neck tape runs between the two
      // side neck points. Lay that arc out to the block's collar width
      // before projecting the remaining length down each shoulder.
      value: slope === undefined
        ? { type: "product", values: [measures.shoulderToShoulder, 0.5, cut.shoulder] }
        : { type: "product", values: [
            cut.shoulder,
            { type: "sum", values: [
              { type: "product", values: [measures.shoulderToShoulder, 0.5] },
              { type: "product", values: ["measures.neck", -0.25] },
              "high",
            ] },
          ] },
    },
    { id: "handle.neck", value: { type: "sum", values: [block.handles.neck, block.bend] } },
    ...FACES.flatMap((face): IAutoMovieGarmentDeclaration.IFigure[] => [
      { id: `${face}.neckDrop`, value: {
        type: "product", values: [-1, face === "front" ? cut.neckFront : cut.neckBack],
      } },
      { id: `${face}.neckShare`, value: { type: "sum", values: [1, `${face}.neckDrop`] } },
      { id: `${face}.cornerDrop`, value: { type: "sum", values: [1, block.armhole[face].drop] } },
    ]),
    { id: "strapEnd", value: { type: "sum", values: [cut.strapFrom, cut.strapWidth] } },
    { id: "pitch", value: { type: "product", values: ["shoulder", block.pitch] } },
    ...widths(measures, cut, quarters.length > 1, slope !== undefined),
    // A share of the bust level, or the whole way to the underarm where that is
    // longer. A side that tapers to the hem ends there, so its handle is a share of
    // the way to it.
    {
      id: "bustDrop",
      value: cut.taper !== "block"
        ? {
            type: "product",
            values: [
              { type: "sum", values: ["underbust", { type: "product", values: [-1, "bustLevel"] }] },
              block.handles.taper,
            ],
          }
        : {
            type: "most", values: [
              { type: "product", values: ["bustLevel", block.handles.bust] },
              { type: "sum", values: ["bustLevel", { type: "product", values: [-1, "underarm"] }] },
            ],
          },
    },
    {
      id: "waistRise",
      value: {
        type: "product", values: [
          { type: "sum", values: [hpsToWaistBack, { type: "product", values: [-1, "underarm"] }] },
          block.handles.waist,
        ],
      },
    },
    {
      id: "hemHandle",
      value: {
        type: "sum", values: [
          { type: "product", values: [-1, "underbust"] },
          {
            type: "product", values: [
              { type: "sum", values: ["underbust", { type: "product", values: [-1, "bustLevel"] }] },
              block.handles.hem,
            ],
          },
        ],
      },
    },
    // A tape over the back includes the level neck and the sloping shoulders.
    // Check the pitch on that same tape by projecting the available width
    // up the slope. sec(a) = 1 + tan(a) tan(a/2).
    ...(slope === undefined ? [] : measuredShoulder(quarters, slope, cut, block)),
    // Without a slope the shoulder measure already spans the flat chart.
    ...(slope === undefined ? quarters : []).map((key: string): IAutoMovieGarmentDeclaration.IFigure => {
      const width: string = key + "chestWidth";
      return {
        id: key + "underarmIn",
        value: { type: "sum", values: [
          width,
          { type: "product", values: [
            -1,
            { type: "sum", values: [width, { type: "product", values: [-1, "pitch"] }] },
            block.handles.underarm,
          ] },
        ] },
      };
    }),
  ];
}

function measuredShoulder(
  quarters: readonly string[],
  slope: number,
  cut: AutoMovieArchetypeUnderwear.IBraCut,
  block: AutoMovieArchetypeUnderwear.IBraBlock,
): IAutoMovieGarmentDeclaration.IFigure[] {
  return [
    { id: "shoulderSlope", value: slope },
    { id: "handle.pitch", value: { type: "product", values: [block.pitch, block.handles.underarm] } },
    { id: "handle.chest", value: garmentDifference(1, block.handles.underarm) },
    { id: "neckSpan", value: { type: "product", values: ["high", cut.shoulder] } },
    { id: "neckPitch", value: { type: "product", values: ["neckSpan", block.pitch] } },
    {
      id: "slopeExcess",
      value: { type: "product", values: [
        { type: "tan", degrees: "shoulderSlope" },
        { type: "tan", degrees: { type: "product", values: ["shoulderSlope", 0.5] } },
      ] },
    },
    ...quarters.map((key): IAutoMovieGarmentDeclaration.IFigure => ({
      id: key + "chestOnSlope",
      value: { type: "sum", values: [
        key + "chestWidth",
        { type: "product", values: [key + "chestWidth", "slopeExcess"] },
        { type: "product", values: [-1, "neckPitch", "slopeExcess"] },
      ] },
    })),
  ];
}

/** Carry the same change of width down both faces of each side so their seam runs match. */
function widths(
  measures: AutoMovieArchetypeUnderwear.IMeasures,
  cut: AutoMovieArchetypeUnderwear.IBraCut,
  measured: boolean,
  projected: boolean = false,
): IAutoMovieGarmentDeclaration.IFigure[] {
  type Formula = IAutoMovieGarmentDeclaration.Formula;
  const result: IAutoMovieGarmentDeclaration.IFigure[] = [];
  function finish(key: string, waist: Formula): void {
    const width: string = key + "chestWidth";
    if (projected)
      result.push({
        id: key + "chestReach",
        value: { type: "product", values: [width, { type: "sqrt", of: 2 }] },
      });
    result.push({ id: key + "waistWidth", value: waist });
    if (cut.taper !== "block")
      result.push({
        id: key + "hemWidth",
        value: { type: "sum", values: [
          { type: "product", values: [width, cut.taper] },
          { type: "product", values: [key + "waistWidth", garmentDifference(1, cut.taper)] },
        ] },
      });
  }
  if (!measured) {
    result.push({
      id: "chestWidth",
      value: { type: "product", values: ["measures.chest", cut.chest, 0.25] },
    });
    finish("", {
      type: "most",
      values: [
        { type: "product", values: ["measures.waist", cut.waist, 0.25] },
        { type: "product", values: ["chestWidth", cut.leastWaist] },
      ],
    });
    return result;
  }
  for (const side of SIDES) {
    const arcs: readonly IAutoMovieGarmentSectionMeasure["arc"][] = side === "left"
      ? ["frontLeft", "backLeft"]
      : ["frontRight", "backRight"];
    function arcWidth(
      source: number | string,
      scale: number,
      i: number,
    ): Formula {
      return {
        type: "product",
        values: typeof source === "number"
          ? [source, scale, 0.25]
          : [sectionArc(source, arcs[i]!), scale],
      };
    }
    const chest: string[] = FACES.map(
      (face: Face): string => `${side}.${face}.chestWidth`,
    );
    for (const [i, id] of chest.entries())
      result.push({ id, value: arcWidth(measures.chest, cut.chest, i) });
    const out: string = side + ".out";
    result.push({
      id: out,
      value: { type: "most", values: [
        { type: "product", values: [0.5, {
          type: "sum", values: chest.flatMap((
            width: string,
            i: number,
          ): Formula[] => [
            arcWidth(measures.waist, cut.waist, i),
            { type: "product", values: [-1, width] },
          ]),
        }] },
        ...chest.map((width: string): Formula => ({ type: "product", values: [width, { type: "sum", values: [cut.leastWaist, -1] }] })),
      ] },
    });
    for (const [i, face] of FACES.entries()) {
      const key: string = `${side}.${face}.`;
      finish(key, { type: "sum", values: [chest[i]!, out] });
    }
  }
  return result;
}

/** One quarter and the quarter of the band below it. */
function pieces(
  params: AutoMovieArchetypeUnderwear.IBlockDraft,
  cut: AutoMovieArchetypeUnderwear.IBraCut,
  block: AutoMovieArchetypeUnderwear.IBraBlock,
  side: Side,
  face: Face,
  measured: boolean,
): IAutoMovieGarmentDeclaration.IPiece[] {
  const { segments, allowance } = params;
  const hemY: IAutoMovieGarmentDeclaration.Coordinate = of({ underbust: -1 });
  const rimY: IAutoMovieGarmentDeclaration.Coordinate = of({
    underbust: -1,
    band: -1,
  });
  const id: string = `${side}.${face}`;
  const mirror: boolean = (side === "left") !== (face === "front");
  const around: string | undefined = params.rings?.trunk;
  const key: string = measured ? id + "." : "";
  const projected = params.fit === "close" && params.measures.shoulderSlope !== undefined;
  function placement(band: boolean): IAutoMovieGarmentDeclaration.IPlacement {
    return {
      ...(around === undefined ? {} : { around }),
      translation: {
        x: side === "left" ? GARMENT_STAND.middle : -GARMENT_STAND.middle,
        y: of({ waistBack: 1, ...(band && around === undefined && { bandDrop: -1 }) }),
        // At 45 degrees the outer seam comes inward by a quarter's
        // diagonal projection. Leave the same reach clear for the wearer.
        z: around === undefined && projected
          ? of({ [key + "chestReach"]: face === "front" ? 1 : -1 })
          : GARMENT_STAND.bodice[face],
      },
      // A ring reads the cloth from the centre line. On a flat stand, drawing
      // its lateral seam straight in from a frontal plane can trap an arm
      // between the front and back panels before the armhole is sewn.
      turn: {
        y: face === "front"
          ? around !== undefined ? 0 : mirror ? -45 : 45
          : around !== undefined ? 180 : mirror ? 135 : 225,
      },
    };
  }
  const curve = { segments, allowance };
  const seam: readonly IAutoMovieGarmentDeclaration.Construction[] = sidePoints(
    cut.taper,
    key,
  );
  const width: IAutoMovieGarmentDeclaration.Coordinate = share(
    "x",
    ORIGIN,
    "hem",
    cut.bandLength,
  );
  return [
    {
      id,
      grain: UP,
      mirror,
      placement: placement(false),
      points: [...seam, ...topPoints(face, cut, block, key, projected)],
      runs: [
        // The side ends square to it, so the source's curve is straight.
        { id: "hem", from: { x: 0, y: hemY }, ...curve },
        {
          id: "side",
          from: "hem",
          bend: ["hemHandle", "bustHandle"],
          ...curve,
        },
        { id: "side.chest", from: "bust", allowance },
        {
          id: "armhole",
          from: "underarm",
          bend: ["underarmHandle", "strapHandle"],
          opening: `${side}.armhole`,
          ...curve,
        },
        { id: "shoulder", from: "strap", allowance },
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
    // One layer of the source's folded band.
    {
      id: `${id}.band`,
      grain: UP,
      mirror,
      // Only a flat start needs room between the two edges to draw them in.
      placement: placement(true),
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
  taper: AutoMovieArchetypeUnderwear.IBraCut["taper"],
  key: string,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const chest: IAutoMovieGarmentDeclaration.Coordinate = of({
    [key + "chestWidth"]: 1,
  });
  const waist: IAutoMovieGarmentDeclaration.Coordinate = of({
    [key + "waistWidth"]: 1,
  });
  return [
    { type: "point", id: "bust", x: chest, y: of({ bustLevel: -1 }) },
    {
      type: "point",
      id: "bustHandle",
      x: chest,
      y: of({ bustDrop: -1, bustLevel: -1 }),
    },
    ...(taper !== "block"
      ? [{ type: "point" as const, id: "hem", x: of({ [key + "hemWidth"]: 1 }), y: of({ underbust: -1 }) }]
      : [
          { type: "point" as const, id: "waist", x: waist, y: of({ waistBack: -1 }) },
          {
            type: "point" as const,
            id: "waistHandle",
            x: waist,
            y: of({ waistRise: 1, waistBack: -1 }),
          },
          {
            type: "cross" as const,
            id: "hem",
            curve: { from: "bust", bend: ["bustHandle", "waistHandle"] as const, to: "waist" },
            y: of({ underbust: -1 }),
          },
        ]),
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
  cut: AutoMovieArchetypeUnderwear.IBraCut,
  block: AutoMovieArchetypeUnderwear.IBraBlock,
  key: string,
  projected: boolean,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const shoulder: IAutoMovieGarmentDeclaration.Coordinate = projected
    ? share("x", ORIGIN, "acromion", 1)
    : of({ shoulder: 1 });
  const level: IAutoMovieGarmentDeclaration.Coordinate = of({ underarm: -1 });
  const drop = `${face}.neckDrop`;
  const { armhole, handles } = block;
  const { curve } = armhole[face];
  return [
    ...(projected ? [{
      type: "shift" as const,
      id: "acromion",
      from: { x: of({ neckSpan: 1 }), y: 0 },
      degrees: of({ shoulderSlope: -1 }),
      length: of({ shoulder: 1, neckSpan: -1 }),
    }] : []),
    { type: "point", id: "high", x: of({ high: 1 }), y: face === "front" ? of({ frontRise: 1 }) : 0 },
    {
      type: "shift",
      id: "slope",
      from: "high",
      degrees: of({ [`${face}.slopeAngle`]: -1 }),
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
        ...share("y", ORIGIN, "neck", `${face}.neckShare`),
        plus: { bustLevel: drop },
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
      length: share("y", "centre", "neck", "handle.neck"),
    },
    {
      type: "rotate",
      id: "neckHandle",
      point: "neckAim",
      about: "neck",
      degrees: -90,
    },
    {
      type: "toward",
      id: "strap",
      from: "high",
      to: "tip",
      fraction: of({ strapEnd: 1 }),
    },
    { type: "point", id: "underarm", x: of({ [key + "chestWidth"]: 1 }), y: level },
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
    // From the handle of the source's plain armhole.
    {
      type: "point",
      id: "underarmIn",
      x: projected
        ? {
            ...share("x", ORIGIN, "acromion", "handle.pitch"),
            plus: { [key + "chestWidth"]: "handle.chest" },
          }
        : of({ [key + "underarmIn"]: 1 }),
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
      fraction: of({ [`${face}.cornerDrop`]: 1 }),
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
