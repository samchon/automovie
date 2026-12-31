import { waistDartPoints } from "../garment-pattern/waistDartPoints";
import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers } from "../../../../../templates/garments/AutoMovieArchetypeTrousers";
import { thirdBetween } from "../garment-pattern/thirdBetween";
import { trouserBlock } from "./trouserBlock";

/**
 * The construction points of one quarter of trousers: the centre line at `X =
 * 0`, the side outward from it and the fork along `Y = 0`.
 *
 * The floor's points are absent where the leg ends above the knee, and its hem
 * then takes the knee's place.
 *
 * @reference [FreeSewing](https://github.com/freesewing/freesewing): the steps of its
 *   trouser block. The front lies there as the mirror image of ours
 */
export function trouserPoints(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  side: "left" | "right",
  face: "front" | "back",
): readonly Construction[] {
  const { rise } = params;
  const quarter = (
    side === "left" ? `${face}Left` : `${face}Right`
  ) as keyof AutoMovieArchetypeTrousers.IQuarters;
  const block: AutoMovieArchetypeTrousers.IBlock = trouserBlock(params);
  const seam: AutoMovieArchetypeTrousers.ICentre = block.centre[face];
  const id: string = `${side}.${face}`;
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
      [`${id}.axis`]: 1,
      [`${id}.${girth}`]: sign,
    });
  // The whole leg of the front moves to meet the back's.
  const height = (
    plus: Readonly<Record<string, number>>,
    at = 0,
  ): Coordinate =>
    of(face === "back" ? plus : { ...plus, [`${side}.raise`]: 1 }, at);
  const knee = (share: number): Coordinate =>
    height({ [`${side}.knee`]: -share });
  const points: readonly Construction[] = [
    // Back 106-117, front 178-189.
    point("centre", 0, of({ seatLevel: 1 })),
    point("side", seat, of({ seatLevel: 1 })),
    point("middle", 0, 0),
    // The source starts both forks a share of the seat out and moves each as it fits its
    // centre seam. Ours reach equally far out until both quarters go round the thigh.
    point("fork", of({ [`${side}.fork`]: -1 }), 0),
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
        depth: face === "back" ? 1 / 2 : block.hips,
      }),
    ),
    // Back 160-165, front 225-229. The caller states what the centre takes up, and
    // a dart widens the cut waist toward the side. The waist turns about the side of
    // the seat until the centre seam is as long as the wearer's, back 174-211 and front
    // 237-275.
    point("waistInFlat", params.centre[face], rise),
    // The side's corner stands above the centre's by an unknown that starts at 0.0615 of
    // the way from waist to seat, times a factor of the side. In FreeSewing's skirt the
    // front takes 0.97, and the back's factor is iterated until its side seam equals the
    // front's. Ours meet through the outseam fitting of the front's raise, out and in, so
    // the back keeps 0.97. The unknown moves the corner along the waist until the bent
    // waist is as long as the eased quarter.
    point(
      "waistOutFlat",
      of({ [`${id}.cutWaist`]: 1, [`${id}.waist`]: 1 }),
      of({ rise: 1, [`${side}.corner`]: 1 }),
    ),
    ...["waistIn", "waistOut"].map(
      (id): Construction => ({
        type: "rotate",
        id,
        point: `${id}Flat`,
        about: "side",
        degrees: of({ [`${side}.${face}.turn`]: 1 }),
      }),
    ),
    // Back 85-103, front 86-105.
    {
      type: "toward",
      id: "start",
      from: "waistIn",
      to: "centre",
      fraction: seam.start,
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
      fraction: seam.bend,
    },
    // The centre line can meet the fork line beyond the fork. Its distance
    // sets the handle length, while the seam still rises at the stated angle.
    {
      type: "shift",
      id: "forkHandle",
      from: "fork",
      degrees: seam.angle,
      length: {
        at: 0,
        of: [{ measure: "distance", from: "fork", to: "corner", times: seam.bend }],
      },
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
  // The top turns about the fork and then about the side of the seat, until both seams of
  // the leg meet the back's.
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
type Construction = IAutoMovieGarmentDeclaration.Construction;

type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

/**
 * The handles of the waist curve. In FreeSewing's skirt the centre's is a twelfth of the
 * seat long, and the side's a sixteenth of the waist, square to the side seam's tangent.
 * Both lengths there are of the whole girth, ours of one quarter. Its chinos draw the
 * centre's handle square to the centre seam. Where a dart splits the curve, each of its two
 * curves takes handles of its own, `dartPoints`.
 */
function waistHandles(
  params: AutoMovieArchetypeTrousers.IParams<IAutoMovieGarmentDeclaration.Formula>,
  quarter: keyof AutoMovieArchetypeTrousers.IQuarters,
  id: string,
  fit: "" | ".fit",
): readonly Construction[] {
  const dart = params.darts.find((one) => one.quarter === quarter);
  if (dart === undefined)
    return plainHandles(id, fit, false);
  if (dart.optional !== true)
    return dartPoints(dart, id, fit, false);
  const when = (positive: boolean): IAutoMovieGarmentDeclaration.IPresence => ({
    figure: `${id}.intake`,
    positive,
  });
  const wide = (positive: boolean): IAutoMovieGarmentDeclaration.IPresence => ({
    figure: `${id}.wide`,
    positive,
  });
  const seatRef: string = fit === "" ? "side" : "side.out";
  return [
    { type: "toward", id: `sideRef${fit}`, when: wide(true), from: seatRef, to: "sideAbove", fraction: 0 },
    { type: "toward", id: `sideRef${fit}`, when: wide(false), from: "sideAbove", to: seatRef, fraction: 0 },
    ...plainHandles(id, fit, true).map((item) => ({ ...item, when: when(false) })),
    ...dartPoints(dart, id, fit, true).map((item) => ({ ...item, when: when(true) })),
  ];
}

function plainHandles(id: string, fit: "" | ".fit", useSideRef: boolean): readonly Construction[] {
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
      useSideRef,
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
  useSideRef: boolean = false,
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
    ...(useSideRef
      ? [{ type: "toward" as const, id: `${aim}${fit}`, from, to: `sideRef${fit}`, length }]
      : [toward(fit === "" ? "side" : "side.out", true), toward("sideAbove", false)]),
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
 * A waist that a dart splits: the dart that `waistDart` sets into it, half the intake to each
 * side of its middle by arc length, and the handles at the far ends of both curves, square to
 * the seams as above and a third of their own curve long.
 */
function dartPoints(
  dart: AutoMovieArchetypeTrousers.IDart<IAutoMovieGarmentDeclaration.Formula>,
  figures: string,
  fit: "" | ".fit",
  useSideRef: boolean,
): readonly Construction[] {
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
      useSideRef,
    ),
    ...waistDartPoints({
      name: (id) => `${id}${fit}`,
      turn: 1,
      curve: {
        from: `waistIn${fit}`,
        bend: [`waistInWhole${fit}`, `waistOutWhole${fit}`],
        to: `waistOut${fit}`,
      },
      mouth: { inner: share(`${figures}.mouthIn`, 1), outer: share(`${figures}.mouthOut`, 1) },
      depth: typeof dart.depth === "number" ? dart.depth : share(`${figures}.dartDepth`, 1),
    }),
    ...handle(
      `waistInAim${fit}`,
      `waistInHandle${fit}`,
      `waistIn${fit}`,
      `start${fit}`,
      thirdBetween(`waistIn${fit}`, `dartMouthIn${fit}`),
      90,
    ),
    ...sideHandle(
      figures,
      fit,
      "waistOutAim",
      "waistOutHandle",
      thirdBetween(`waistOut${fit}`, `dartMouthOut${fit}`),
      useSideRef,
    ),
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
