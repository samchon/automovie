import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../garment/AutoMovieArchetypeUnderwear";
import { UMBRA_BLOCK } from "./UMBRA_BLOCK";
import { share } from "./share";

type Construction = IAutoMovieGarmentDeclaration.Construction;
type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

/**
 * The back leg between its middle and the narrowest part of the crotch, as each
 * face walks it counterclockwise.
 */
export const BRIEFS_BACK_LEG: Readonly<
  Record<"front" | "back", IAutoMovieGarmentDeclaration.ICurve>
> = {
  front: { from: "middle", bend: ["middleIn", "gussetBack"], to: "gusset" },
  back: { from: "gusset", bend: ["gussetBack", "middleIn"], to: "middle" },
};

/**
 * The figures the points of both faces read, by `designs/umbra/src/base.mjs` of
 * freesewing/freesewing `8a8de5a271` (MIT), whose lines the steps name. A depth
 * is measured down the source's sheet.
 */
export function briefsFigures(
  measures: Underwear.IMeasures,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  const { scale, rise, gusset, split, back } = UMBRA_BLOCK;
  const { waistToHips, waistToSeat, crossSeam, crossSeamFront } = measures;
  return [
    { id: "crossSeam", value: crossSeam },
    // 97-98.
    { id: "middle", value: { product: [scale.y, crossSeam, 0.5] } },
    // 79-92 and 127-136.
    { id: "seat", value: { product: [measures.seat, 0.25, scale.x] } },
    { id: "hips", value: { product: [measures.hips, 0.25, scale.x] } },
    { id: "leg", value: { product: [waistToSeat, scale.y] } },
    {
      id: "band",
      value: {
        product: [
          {
            sum: [
              waistToSeat,
              {
                product: [
                  -1,
                  { sum: [waistToSeat, { product: [-1, waistToHips] }] },
                  rise,
                ],
              },
            ],
          },
          scale.y,
        ],
      },
    },
    {
      id: "width",
      value: {
        sum: [
          "seat",
          { product: [{ sum: ["hips", { product: [-1, "seat"] }] }, rise] },
        ],
      },
    },
    // 103-113.
    { id: "narrow", value: { product: [crossSeamFront, scale.y] } },
    {
      id: "gussetHalf",
      value: { product: [crossSeam, 0.5, gusset, scale.x] },
    },
    // 157-161.
    {
      id: "splitDepth",
      value: {
        sum: [
          "narrow",
          {
            product: [
              {
                sum: [
                  { product: [2, "middle"] },
                  { product: [-1, "leg"] },
                  { product: [-1, "narrow"] },
                ],
              },
              split,
            ],
          },
        ],
      },
    },
    // The back's levels, from the far end of the sheet.
    {
      id: "backBand",
      value: { sum: [{ product: [2, "middle"] }, { product: [-1, "band"] }] },
    },
    {
      id: "backLeg",
      value: { sum: [{ product: [2, "middle"] }, { product: [-1, "leg"] }] },
    },
    // 295-298.
    {
      id: "full",
      value: {
        sum: [
          "middle",
          {
            product: [
              { sum: ["middle", { product: [-1, "leg"] }] },
              back.full.y,
            ],
          },
        ],
      },
    },
  ];
}

/**
 * The construction points of one half of the front or the back, outward from the
 * centre line and up to the waist at `Y = 0`.
 *
 * The steps follow `designs/umbra/src/base.mjs` of freesewing/freesewing
 * `8a8de5a271` (MIT). It draws both halves on one sheet, the back below the front
 * and upside down. Each face lies upright here, so every level of the other face
 * and every direction on the back turn over. Both draw the back leg's lower curve,
 * because the front is cut across the crotch and ends on it. The points read the
 * figures of `briefsFigures`.
 *
 * The source also holds the back leg below the waistband (314-316 and 325-327),
 * which two `clamp` constructions state.
 */
export function briefsPoints(face: "front" | "back"): readonly Construction[] {
  const { reduction, dip, front, back } = UMBRA_BLOCK;
  const way: 1 | -1 = face === "front" ? 1 : -1;
  // A level of the source's sheet, at the depth a figure states.
  const level = (depth: string): Coordinate =>
    of(face === "front" ? { [depth]: -1 } : { [depth]: 1, middle: -2 });
  const narrow: Coordinate = level("narrow");
  // The waistband's corner and the leg's, before or behind the reduction.
  const waistband = (times: 1 | -1) => ({
    x: of({ width: 1 + times * reduction }),
    y: of({ band: -1 }),
  });
  const opening = (times: 1 | -1) => ({
    x: of({ seat: 1 + times * reduction }),
    y: of({ leg: -1 }),
  });
  const lean = share("angle", opening(-1), waistband(-1), 1);
  // 314, `backMaxY`: the back's waistband at the centre line less the length of
  // the side edge, a level that the front's chart reads from the back's centre
  // turned over.
  const side = {
    measure: "distance",
    from: { x: of({ width: 1 }), y: of({ band: -1 }) },
    to: { x: of({ seat: 1 }), y: of({ leg: -1 }) },
  } as const;
  const bound: Pick<
    IAutoMovieGarmentDeclaration.IConstruction.IClamp,
    "minimum" | "maximum"
  > =
    face === "front"
      ? {
          minimum: {
            at: 0,
            of: [
              { measure: "y", from: { x: 0, y: 0 }, to: "back.centre", times: 1 },
              { ...side, times: 1 },
            ],
          },
        }
      : {
          maximum: {
            at: 0,
            of: [
              { measure: "y", from: { x: 0, y: 0 }, to: "centre", times: 1 },
              { ...side, times: -1 },
            ],
          },
        };
  return [
    {
      type: "point",
      id: "gusset",
      x: of({ gussetHalf: 1 }),
      y: narrow,
    },
    // 157-161.
    { type: "point", id: "centreSplit", x: 0, y: level("splitDepth") },
    ...(face === "front"
      ? ([
          // 179-186.
          { type: "point", id: "waist", ...waistband(-1) },
          { type: "point", id: "leg", ...opening(-1) },
          // 248-252.
          {
            type: "shift",
            id: "legHandle",
            from: "leg",
            degrees: turned(lean, 1),
            length: share("x", "gusset", "leg", front.side * (1 - reduction)),
          },
          // 333-336.
          {
            type: "point",
            id: "gussetFront",
            x: share("x", { x: 0, y: 0 }, "gusset", 1),
            y: {
              ...share("y", "gusset", "legHandle", front.gusset),
              plus: { narrow: -1 },
            },
          },
        ] as const)
      : []),
    // 188-198.
    {
      type: "point",
      id: "backWaist",
      x: of({ width: 1 + reduction }),
      y: level("backBand"),
    },
    {
      type: "toward",
      id: "backLeg",
      from: "backWaist",
      to: { x: of({ seat: 1 + reduction }), y: level("backLeg") },
      length: share("distance", waistband(-1), opening(-1), 1),
    },
    // 203-219 and 224-240, the back's too in the front's chart, for 314.
    ...dipCentre(
      "",
      face === "front" ? ["waist", "leg"] : ["backWaist", "backLeg"],
      face === "front" ? 1 - reduction : 1 + reduction,
      dip[face].fall,
    ),
    ...(face === "front"
      ? dipCentre(
          "back.",
          ["backWaist", "backLeg"],
          1 + reduction,
          // The chart turns the source's `Y` over, and the fall with it.
          -dip.back.fall,
        )
      : []),
    ...dipHandles(
      face === "front" ? "waist" : "backWaist",
      face === "front" ? 1 - reduction : 1 + reduction,
      dip[face].shape,
    ),
    // 253-264.
    {
      type: "shift",
      id: "backLegHandle",
      from: "backLeg",
      degrees: turned(lean, face === "front" ? -1 : 1),
      length: share("x", "gusset", "backLeg", back.handle),
    },
    {
      type: "point",
      id: "gussetPlain",
      x: share("x", { x: 0, y: 0 }, "gusset", 1),
      y: gussetward("backLegHandle"),
    },
    // 275-290.
    ...[-back.probe.reach, 0, back.probe.reach].map(
      (reach, i): Construction => ({
        type: "along",
        id: ["plainBefore", "plain", "plainAfter"][i]!,
        curve: {
          from: { x: of({ seat: 1 }), y: level("backLeg") },
          bend: ["backLegHandle", "gussetPlain"],
          to: "gusset",
        },
        fraction: back.probe.at + reach,
      }),
    ),
    // 295-312.
    {
      type: "toward",
      id: "fullness",
      from: { x: of({ seat: back.full.x }), y: level("full") },
      to: "plain",
      fraction: back.middle.plain,
    },
    // 314-316.
    clamped("middle", "fullness", bound),
    // 319-328, the leg's handle held below the waistband at 325-327.
    ...([0, 180] as const).map(
      (half, i): Construction => ({
        type: "shift",
        id: ["middleIn", "reach"][i]!,
        from: "middle",
        degrees: share(
          "angle",
          "plainBefore",
          "plainAfter",
          back.middle.plain,
          way * back.middle.turn + half,
        ),
        length: of({ seat: back.middle.handle }),
      }),
    ),
    clamped("middleOut", "reach", bound),
    // 329-332.
    {
      type: "point",
      id: "gussetBack",
      x: share("x", { x: 0, y: 0 }, "gusset", 1),
      y: gussetward("middle"),
    },
    // 350.
    {
      type: "cross",
      id: "split",
      curve: BRIEFS_BACK_LEG[face],
      y: share("y", { x: 0, y: 0 }, "centreSplit", 1),
    },
  ];

  /** From the narrowest level a handle's share of the way to a point. */
  function gussetward(point: string): Coordinate {
    return {
      ...share("y", "gusset", point, back.handle),
      plus: face === "front" ? { narrow: -1 } : { narrow: 1, middle: -2 },
    };
  }
}

/** A sum of shares of declared figures. */
function of(plus: Readonly<Record<string, number>>): Coordinate {
  return { at: 0, plus };
}

/** A point kept to one side of a level of `Y`. */
function clamped(
  id: string,
  point: string,
  bound: Pick<
    IAutoMovieGarmentDeclaration.IConstruction.IClamp,
    "minimum" | "maximum"
  >,
): Construction {
  return { type: "clamp", id, point, axis: "y", ...bound };
}

/** Square to the front's side edge, toward the centre (248), or its image. */
function turned(lean: ReturnType<typeof share>, way: 1 | -1): Coordinate {
  return {
    at: way * 90,
    of: lean.of!.map((one) => ({ ...one, times: one.times * way })),
  };
}

/**
 * Where the waistband meets the centre line, square to the side edge and level
 * there, named `<prefix>centre` after `<prefix>waistMiddle`. It falls by a share
 * of half the cross seam.
 *
 * The line square to the side edge is the same whichever way the leg turns
 * about the waist, so the point is the same in a chart that turns over the
 * source's.
 */
function dipCentre(
  prefix: string,
  [waist, leg]: readonly [string, string],
  reduced: number,
  fall: number,
): readonly Construction[] {
  const middle: Coordinate = of({ width: reduced / 2 });
  return [
    {
      type: "rotate",
      id: `${prefix}waistSquare`,
      point: leg,
      about: waist,
      degrees: -90,
    },
    {
      type: "meet",
      id: `${prefix}waistMiddle`,
      a: [waist, `${prefix}waistSquare`],
      b: [
        { x: middle, y: 0 },
        { x: middle, y: -1 },
      ],
    },
    {
      type: "point",
      id: `${prefix}centre`,
      x: 0,
      y: {
        ...share("y", { x: 0, y: 0 }, `${prefix}waistMiddle`, 1),
        plus: { crossSeam: -0.5 * fall },
      },
    },
  ];
}

/** The curve of the waistband from its side to the centre. */
function dipHandles(
  waist: string,
  reduced: number,
  shape: number,
): readonly Construction[] {
  return [
    {
      type: "point",
      id: "centreHandle",
      x: of({ width: (reduced / 2) * shape }),
      y: share("y", { x: 0, y: 0 }, "centre", 1),
    },
    {
      type: "toward",
      id: "waistHandle",
      from: "waistMiddle",
      to: waist,
      fraction: shape,
    },
  ];
}
