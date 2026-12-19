import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";
import { FREESEWING_BODY } from "../garment-pattern/FREESEWING_BODY";
import { combine } from "../model-laws/combine";
import { TITAN_BLOCK } from "./TITAN_BLOCK";

type Construction = IAutoMovieGarmentDeclaration.Construction;
type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

/**
 * The construction points of one quarter of trousers: the centre line at `X =
 * 0`, the side outward from it and the fork along `Y = 0`.
 *
 * The steps follow `designs/titan/src/back.mjs` and `front.mjs` of
 * freesewing/freesewing `8a8de5a271` (MIT, Joost De Cock). The front lies there
 * as the mirror image of ours. The floor's points are absent where the leg ends
 * above the knee, and its hem then takes the knee's place.
 */
export function trouserPoints(
  params: Trousers.IParams,
  side: "left" | "right",
  face: "front" | "back",
): readonly Construction[] {
  const { rise } = params;
  const quarter = (
    side === "left" ? `${face}Left` : `${face}Right`
  ) as keyof Trousers.IQuarters;
  const block = TITAN_BLOCK.centre[face];
  const id: string = `${side}.${face}`;
  const fork: string = `${id}.fork`;
  const balance: number = combine([0.5, TITAN_BLOCK.leg[face]]);
  // The leg's axis, a share of the seat.
  const axis: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1 },
        { factor: -1, powers: { grainline: 1 } },
        { factor: -1, powers: { grainline: 1, fork: 1 } },
      ],
    },
    { grainline: TITAN_BLOCK.grainline, fork: TITAN_BLOCK.fork },
  );
  const shin = { figure: `${side}.shin`, positive: true };
  const point = (id: string, x: Coordinate, y: Coordinate): Construction => ({
    type: "point",
    id,
    x,
    y,
  });
  const of = (plus: Readonly<Record<string, number>>, at = 0): Coordinate => ({
    at,
    plus,
  });
  const seat = of({ [`${id}.seat`]: 1 });
  const across = (girth: string, sign: 1 | -1): Coordinate =>
    of({
      [`${id}.seat`]: axis,
      [`${side}.${girth}`]: combine([sign, balance]),
    });
  // The whole leg of the front moves to meet the back's, `front.mjs` 117-136.
  const height = (
    plus: Readonly<Record<string, number>>,
    at = 0,
  ): Coordinate =>
    of(face === "back" ? plus : { ...plus, [`${side}.raise`]: 1 }, at);
  const knee = (share: number): Coordinate =>
    height({ [`${side}.knee`]: -share });
  // The waist turns about the side of the seat as the fork moves, back 174-211,
  // front 237-275.
  const spread = { at: 0, plus: { [fork]: TITAN_BLOCK.turn } };
  const points: readonly Construction[] = [
    // Back 106-117, front 178-189.
    point("centre", 0, of({ seatLevel: 1 })),
    point("side", seat, of({ seatLevel: 1 })),
    point("middle", 0, 0),
    point("fork", of({ [`${id}.seat`]: -TITAN_BLOCK.fork, [fork]: 1 }), 0),
    // Back 120-157, front 192-222.
    point("kneeIn", across("kneeRound", -1), knee(1)),
    point("kneeOut", across("kneeRound", 1), knee(1)),
    point("kneeInHandle", across("kneeRound", -1), knee(2 / 3)),
    point("kneeOutHandle", across("kneeRound", 1), knee(2 / 3)),
    {
      ...point("floorIn", across("hem", -1), height({ [`${side}.inseam`]: -1 })),
      when: shin,
    },
    {
      ...point("floorOut", across("hem", 1), height({ [`${side}.inseam`]: -1 })),
      when: shin,
    },
    point(
      "sideBelow",
      seat,
      of({ seatLevel: 2 / 3, [`${side}.knee`]: -1 / 3 }),
    ),
    point(
      "sideAbove",
      seat,
      of({
        seatLevel: 1,
        depth: face === "back" ? 1 / 2 : FREESEWING_BODY.waistToHips,
      }),
    ),
    // Back 160-165, front 225-229. The caller states what the centre takes up, and
    // a dart widens the cut waist toward the side.
    point("waistInFlat", params.centre[face], rise),
    // The side's corner stands above the centre's by `waistToSeat * 0.0615 *
    // sideFactor`, `designs/penelope/src/shape.mjs` `BuildMainShape`, where the
    // front takes `sideFactor` 0.97 and the back's is iterated until its side seam
    // equals the front's. Ours meet through the outseam fitting of the front's
    // raise, out and in, so the back keeps 0.97. The unknown moves the corner along
    // the waist until the bent waist is as long as the eased quarter.
    point(
      "waistOutFlat",
      of({ [`${id}.cutWaist`]: 1, [`${id}.waist`]: 1 }),
      of({ rise: 1, depth: PENELOPE_RAISE }),
    ),
    ...["waistIn", "waistOut"].map(
      (id): Construction => ({
        type: "rotate",
        id,
        point: `${id}Flat`,
        about: "side",
        degrees: spread,
      }),
    ),
    // Back 85-103, front 86-105.
    {
      type: "toward",
      id: "start",
      from: "waistIn",
      to: "centre",
      fraction: block.start,
    },
    {
      type: "meet",
      id: "corner",
      a: ["waistIn", "centre"],
      b: ["fork", "middle"],
    },
    {
      type: "toward",
      id: "startHandle",
      from: "start",
      to: "corner",
      fraction: block.bend,
    },
    {
      type: "toward",
      id: "forkAim",
      from: "fork",
      to: "corner",
      fraction: block.bend,
    },
    {
      type: "rotate",
      id: "forkHandle",
      point: "forkAim",
      about: "fork",
      degrees: block.angle,
    },
    // Back 192, front 104.
    {
      type: "rotate",
      id: "inseamHandle",
      point: "forkHandle",
      about: "fork",
      degrees: -90,
    },
  ];
  // Where the waist is wide the outseam is one curve that ends in the hip.
  if (face === "back")
    return [
      ...points,
      ...waistHandles(params, quarter, id, ""),
    ];
  // The top turns about the fork and then about the side of the seat, until both
  // seams of the leg meet the back's, `front.mjs` 149-173 and 285-295.
  const turn = (
    id: string,
    point: string,
    about: string,
    unknown: "in" | "out",
  ): Construction => ({
    type: "rotate",
    id,
    point,
    about,
    degrees: { at: 0, plus: { [`${side}.${unknown}`]: 1 } },
  });
  return [
    ...points,
    ...[...TOP, "side"].map((id) => turn(`${id}.out`, id, "fork", "out")),
    ...TOP.map((id) => turn(`${id}.fit`, `${id}.out`, "side.out", "in")),
    turn("fork.fit", "fork", "side.out", "in"),
    ...waistHandles(params, quarter, id, ".fit"),
  ];
}

/** The sources' `shape.mjs` raise of the side's waist corner: 0.0615 * 0.97. */
const PENELOPE_RAISE: number = 0.0615 * 0.97;

/**
 * The handles of the waist curve, `designs/penelope/src/shape.mjs`
 * `BuildMainShape`: `lWaistCP` leaves the centre `seat / 12` long, and
 * `rWaistCPleft` leaves the side `waist / 16` long, square to the side seam's
 * tangent. Both lengths there are of the whole girth, ours of one quarter.
 * `designs/charlie/src/back.mjs` 106-116 draws the centre's handle square to the
 * centre seam. Where a dart splits the curve, each of its two curves takes
 * handles of its own, `dartPoints`.
 */
function waistHandles(
  params: Trousers.IParams,
  quarter: keyof Trousers.IQuarters,
  id: string,
  fit: "" | ".fit",
): readonly Construction[] {
  if (params.darts.some((one) => one.quarter === quarter))
    return dartPoints(params, quarter, id, fit);
  return [
    ...handle(
      `waistInAim${fit}`,
      `waistInHandle${fit}`,
      `waistIn${fit}`,
      `start${fit}`,
      share(`${id}.seat`, 1 / 3),
      90,
    ),
    ...sideHandle(
      id,
      fit,
      "waistOutAim",
      "waistOutHandle",
      share(`${id}.skinWaist`, 1 / 4),
    ),
  ];
}

/**
 * The side's handle, square to the side seam's tangent: toward the hip where
 * the waist is wide and the outseam is one curve, else toward `sideAbove`.
 */
function sideHandle(
  figures: string,
  fit: "" | ".fit",
  aim: string,
  id: string,
  length: Coordinate,
): readonly Construction[] {
  const from: string = `waistOut${fit}`;
  const toward = (to: string, positive: boolean): Construction => ({
    type: "toward",
    id: `${aim}${fit}`,
    when: { figure: `${figures}.wide`, positive },
    from,
    to,
    length,
  });
  return [
    toward(fit === "" ? "side" : "side.out", true),
    toward("sideAbove", false),
    {
      type: "rotate",
      id: `${id}${fit}`,
      point: `${aim}${fit}`,
      about: from,
      degrees: -90,
    },
  ];
}

/** A constant share of a figure. */
function share(figure: string, times: number): Coordinate {
  return { at: 0, plus: { [figure]: times } };
}

/** A handle that leaves a point square to the direction toward another. */
function handle(
  aim: string,
  id: string,
  from: string,
  to: string,
  length: Coordinate,
  degrees: number,
): readonly Construction[] {
  return [
    { type: "toward", id: aim, from, to, length },
    { type: "rotate", id, point: aim, about: from, degrees },
  ];
}

/**
 * The mouth, tip and handles of a dart set into the waist as `designs/charlie/
 * src/back.mjs` 106-126 "Shape waist" draws it: each handle leaves its point
 * square to the line it follows, the far ends square to the seams as above and
 * the mouths square to the dart's legs toward the tip. A handle is a third of
 * its own curve's length, as `constructDart` of `designs/bibi/src/front.mjs` of
 * freesewing/freesewing `8a8de5a271` (MIT, Joost De Cock) draws it, so that no
 * curve folds wherever the dart stands; the chord stands for the length. The
 * mouth points lie on the waist curve itself, half the intake beside the dart's
 * middle by arc length, as `constructDart` places them; the dart's legs are made
 * equal where Core folds the dart over the mouth, and the tip lies its depth in,
 * square to the waist.
 */
function dartPoints(
  params: Trousers.IParams,
  quarter: keyof Trousers.IQuarters,
  figures: string,
  fit: "" | ".fit",
): readonly Construction[] {
  const dart = params.darts.find((one) => one.quarter === quarter)!;
  const third = (from: string, to: string): Coordinate => ({
    at: 0,
    of: [
      {
        measure: "distance",
        from: `${from}${fit}`,
        to: `${to}${fit}`,
        times: 1 / 3,
      },
    ],
  });
  // The curve the waist would take without the dart, from the centre seam. The
  // dart's places are read along it by arc length, as `constructDart` takes
  // `startDartAlpha` and `endDartAlpha` from the path by `shiftAlong`.
  const whole: IAutoMovieGarmentDeclaration.ICurve = {
    from: `waistIn${fit}`,
    bend: [`waistInWhole${fit}`, `waistOutWhole${fit}`],
    to: `waistOut${fit}`,
  };
  const along = (id: string, length: Coordinate): Construction => ({
    type: "along",
    id: `${id}${fit}`,
    curve: whole,
    length,
  });
  const mouth = (id: string, far: string, degrees: number) =>
    handle(
      `${id}Aim${fit}`,
      `${id}Cp${fit}`,
      `${id}${fit}`,
      `dartTip${fit}`,
      third(far, id),
      degrees,
    );
  return [
    ...handle(
      `waistInWholeAim${fit}`,
      `waistInWhole${fit}`,
      `waistIn${fit}`,
      `start${fit}`,
      share(`${figures}.seat`, 1 / 3),
      90,
    ),
    ...sideHandle(
      figures,
      fit,
      "waistOutWholeAim",
      "waistOutWhole",
      share(`${figures}.skinWaist`, 1 / 4),
    ),
    along("dartMouthIn", share(`${figures}.mouthIn`, 1)),
    along("dartMouthOut", share(`${figures}.mouthOut`, 1)),
    // The tip stands square to the mouth's chord from its middle, as Core folds
    // the dart and `dart_shape` of GarmentCode stands it.
    {
      type: "toward",
      id: `dartMid${fit}`,
      from: `dartMouthIn${fit}`,
      to: `dartMouthOut${fit}`,
      fraction: 1 / 2,
    },
    {
      type: "toward",
      id: `dartDownAim${fit}`,
      from: `dartMid${fit}`,
      to: `dartMouthOut${fit}`,
      length: dart.depth,
    },
    {
      type: "rotate",
      id: `dartTip${fit}`,
      point: `dartDownAim${fit}`,
      about: `dartMid${fit}`,
      degrees: -90,
    },
    ...handle(
      `waistInAim${fit}`,
      `waistInHandle${fit}`,
      `waistIn${fit}`,
      `start${fit}`,
      third("waistIn", "dartMouthIn"),
      90,
    ),
    ...sideHandle(
      figures,
      fit,
      "waistOutAim",
      "waistOutHandle",
      third("waistOut", "dartMouthOut"),
    ),
    ...mouth("dartMouthIn", "waistIn", -90),
    ...mouth("dartMouthOut", "waistOut", 90),
  ];
}

/** What turns with the front's top besides the side and the fork. */
const TOP: readonly string[] = [
  "waistIn",
  "waistOut",
  "start",
  "startHandle",
  "forkHandle",
];
