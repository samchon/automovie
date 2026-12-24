import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../models/garment/AutoMovieArchetypeUnderwear";
import { BRIEFS_BACK_LEG } from "./BRIEFS_BACK_LEG";
import { UMBRA_BLOCK } from "./UMBRA_BLOCK";
import { share } from "./share";

/**
 * The construction points of one half of the front or the back, outward from the
 * centre line and up to the waist at `Y = 0`.
 *
 * Each face lies upright, so every level of the other face and every direction on
 * the back turn over. Both draw the back leg's lower curve, because the front is
 * cut across the crotch and ends on it. Two `clamp` constructions hold the back leg
 * below the waistband. The points read the figures of `briefsFigures`.
 *
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/umbra/src/base.mjs`:
 *   the steps, with the back leg held at 314-316 and 325-327. It draws both halves
 *   on one sheet, the back below the front and upside down.
 */
export function briefsPoints(
  face: "front" | "back",
  { frontExposure, backExposure }: Underwear.IBriefsCut,
): readonly Construction[] {
  const { reduction, dip, front, back } = UMBRA_BLOCK;
  // 307-321: the plain curve's weight against full coverage, of a back leg that shows
  // no more than the plain curve does.
  const plain: number = 2 * backExposure;
  const { turn, handle } = back.middle;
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
              {
                measure: "y",
                from: { x: 0, y: 0 },
                to: "back.centre",
                times: 1,
              },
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
              ...share("y", "gusset", "legHandle", frontExposure),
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
    // @todo Waits for the engine to give the direction of a curve at a place. Then `plain`
    //   alone is found, and the two probes beside it go.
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
      fraction: plain,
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
          plain,
          way * (1 - plain) * turn + half,
        ),
        length: of({ seat: plain * handle.plain + (1 - plain) * handle.full }),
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
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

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
