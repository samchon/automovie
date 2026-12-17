import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeUnderwear as Underwear } from "../../garment/AutoMovieArchetypeUnderwear";
import { UMBRA_BLOCK } from "./UMBRA_BLOCK";
import { share } from "./share";

type Construction = IAutoMovieGarmentDeclaration.Construction;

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
 * The construction points of one half of the front or the back, outward from the
 * centre line and up to the waist at `Y = 0`.
 *
 * The steps follow `designs/umbra/src/base.mjs` of freesewing/freesewing
 * `8a8de5a271` (MIT). It draws both halves on one sheet, the back below the front
 * and upside down. Each face lies upright here, so every level of the other face
 * and every direction on the back turn over. Both draw the back leg's lower curve,
 * because the front is cut across the crotch and ends on it.
 *
 * The source also holds the back leg below the waistband (314-316 and 325-327).
 * No construction states that here, for a point cannot be kept above a level.
 */
export function briefsPoints(
  measures: Underwear.IMeasures,
  face: "front" | "back",
): readonly Construction[] {
  const { scale, rise, gusset, split, reduction, dip, front, back } = UMBRA_BLOCK;
  const { waistToHips, waistToSeat, crossSeam, crossSeamFront } = measures;
  const way: 1 | -1 = face === "front" ? 1 : -1;
  // 97-98.
  const middle: number = (scale.y * crossSeam) / 2;
  // A level of the source's sheet.
  const level = (down: number): number =>
    face === "front" ? -down : down - 2 * middle;
  // 79-92 and 127-136.
  const seat: number = (measures.seat / 4) * scale.x;
  const hips: number = (measures.hips / 4) * scale.x;
  const leg: number = waistToSeat * scale.y;
  const band: number = (waistToSeat - (waistToSeat - waistToHips) * rise) * scale.y;
  const width: number = seat + (hips - seat) * rise;
  // 103-113.
  const narrow: number = crossSeamFront * scale.y;
  const lean = share(
    "angle",
    { x: seat * (1 - reduction), y: -leg },
    { x: width * (1 - reduction), y: -band },
    1,
  );
  return [
    {
      type: "point",
      id: "gusset",
      x: (crossSeam / 2) * gusset * scale.x,
      y: level(narrow),
    },
    // 157-161.
    {
      type: "point",
      id: "centreSplit",
      x: 0,
      y: level(narrow + (2 * middle - leg - narrow) * split),
    },
    ...(face === "front"
      ? ([
          // 179-186.
          {
            type: "point",
            id: "waist",
            x: width * (1 - reduction),
            y: -band,
          },
          { type: "point", id: "leg", x: seat * (1 - reduction), y: -leg },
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
            y: share("y", "gusset", "legHandle", front.gusset, level(narrow)),
          },
        ] as const)
      : []),
    // 188-198.
    {
      type: "point",
      id: "backWaist",
      x: width * (1 + reduction),
      y: level(2 * middle - band),
    },
    {
      type: "toward",
      id: "backLeg",
      from: "backWaist",
      to: { x: seat * (1 + reduction), y: level(2 * middle - leg) },
      length: share(
        "distance",
        { x: width * (1 - reduction), y: -band },
        { x: seat * (1 - reduction), y: -leg },
        1,
      ),
    },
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
      y: share("y", "gusset", "backLegHandle", back.handle, level(narrow)),
    },
    // 275-290.
    ...[-back.probe.reach, 0, back.probe.reach].map(
      (reach, i): Construction => ({
        type: "along",
        id: ["plainBefore", "plain", "plainAfter"][i]!,
        curve: {
          from: { x: seat, y: level(2 * middle - leg) },
          bend: ["backLegHandle", "gussetPlain"],
          to: "gusset",
        },
        fraction: back.probe.at + reach,
      }),
    ),
    // 295-312.
    {
      type: "toward",
      id: "middle",
      from: {
        x: seat * back.full.x,
        y: level(middle + (middle - leg) * back.full.y),
      },
      to: "plain",
      fraction: back.middle.plain,
    },
    // 319-328.
    ...([0, 180] as const).map(
      (half, i): Construction => ({
        type: "shift",
        id: ["middleIn", "middleOut"][i]!,
        from: "middle",
        degrees: share(
          "angle",
          "plainBefore",
          "plainAfter",
          back.middle.plain,
          way * back.middle.turn + half,
        ),
        length: seat * back.middle.handle,
      }),
    ),
    // 329-332.
    {
      type: "point",
      id: "gussetBack",
      x: share("x", { x: 0, y: 0 }, "gusset", 1),
      y: share("y", "gusset", "middle", back.handle, level(narrow)),
    },
    // 350.
    {
      type: "cross",
      id: "split",
      curve: BRIEFS_BACK_LEG[face],
      y: share("y", { x: 0, y: 0 }, "centreSplit", 1),
    },
    // 203-219 and 224-240.
    ...dipPoints(
      face === "front" ? ["waist", "leg"] : ["backWaist", "backLeg"],
      (face === "front" ? 1 - reduction : 1 + reduction) * width,
      dip[face],
      crossSeam / 2,
    ),
  ];
}

/** Square to the front's side edge, toward the centre (248), or its image. */
function turned(
  lean: ReturnType<typeof share>,
  way: 1 | -1,
): IAutoMovieGarmentDeclaration.Coordinate {
  return {
    at: way * 90,
    of: lean.of!.map((one) => ({ ...one, times: one.times * way })),
  };
}

/** The waistband, square to the side edge and level at the centre. */
function dipPoints(
  [waist, leg]: readonly [string, string],
  width: number,
  dip: { readonly fall: number; readonly shape: number },
  half: number,
): readonly Construction[] {
  return [
    {
      type: "rotate",
      id: "waistSquare",
      point: leg,
      about: waist,
      degrees: -90,
    },
    {
      type: "meet",
      id: "waistMiddle",
      a: [waist, "waistSquare"],
      b: [
        { x: width / 2, y: 0 },
        { x: width / 2, y: -1 },
      ],
    },
    {
      type: "point",
      id: "centre",
      x: 0,
      y: share("y", { x: 0, y: 0 }, "waistMiddle", 1, -half * dip.fall),
    },
    {
      type: "point",
      id: "centreHandle",
      x: (width / 2) * dip.shape,
      y: share("y", { x: 0, y: 0 }, "centre", 1),
    },
    {
      type: "toward",
      id: "waistHandle",
      from: "waistMiddle",
      to: waist,
      fraction: dip.shape,
    },
  ];
}
