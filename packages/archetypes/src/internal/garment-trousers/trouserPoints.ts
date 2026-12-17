import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";
import { FREESEWING_BODY } from "../garment-pattern/FREESEWING_BODY";
import { TITAN_BLOCK } from "./TITAN_BLOCK";
import { trouserSeat } from "./trouserSeat";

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
  const { rise, depth } = params;
  const leg: Trousers.ILeg = params[side];
  const quarter = (
    side === "left" ? `${face}Left` : `${face}Right`
  ) as keyof Trousers.IQuarters;
  const block = TITAN_BLOCK.centre[face];
  const seat: number = trouserSeat(params, quarter);
  const level: number = rise - depth;
  const waist: number =
    params.centre[face] +
    params.waist[quarter] +
    params.waistEase[quarter] +
    (params.darts.find((one) => one.quarter === quarter)?.intake ?? 0);
  const fork: string = `${side}.${face}.fork`;
  const balance: number = TITAN_BLOCK.leg[face] / 2;
  const axis: number = seat * (1 - TITAN_BLOCK.grainline * (1 + TITAN_BLOCK.fork));
  const covered: boolean = leg.knee < leg.inseam;
  const knee: number = covered ? leg.knee : leg.inseam;
  const half: number =
    (covered ? leg.kneeGirth + leg.ease : leg.hem) * balance;
  const point = (id: string, x: Coordinate, y: Coordinate): Construction => ({
    type: "point",
    id,
    x,
    y,
  });
  // The whole leg of the front moves to meet the back's, `front.mjs` 117-136.
  const height = (y: number): Coordinate =>
    face === "back" ? y : { at: y, plus: { [`${side}.raise`]: 1 } };
  // The waist turns about the side of the seat as the fork moves, back 174-211,
  // front 237-275.
  const spread = { at: 0, plus: { [fork]: TITAN_BLOCK.turn } };
  const points: readonly Construction[] = [
    // Back 106-117, front 178-189.
    point("centre", 0, level),
    point("side", seat, level),
    point("middle", 0, 0),
    point("fork", { at: -TITAN_BLOCK.fork * seat, plus: { [fork]: 1 } }, 0),
    // Back 120-157, front 192-222.
    point("kneeIn", axis - half, height(-knee)),
    point("kneeOut", axis + half, height(-knee)),
    point("kneeInHandle", axis - half, height((-knee * 2) / 3)),
    point("kneeOutHandle", axis + half, height((-knee * 2) / 3)),
    ...(covered
      ? [
          point("floorIn", axis - leg.hem * balance, height(-leg.inseam)),
          point("floorOut", axis + leg.hem * balance, height(-leg.inseam)),
        ]
      : []),
    point("sideBelow", seat, level - (level + knee) / 3),
    point(
      "sideAbove",
      seat,
      level + depth * (face === "back" ? 1 / 2 : FREESEWING_BODY.waistToHips),
    ),
    // Back 160-165, front 225-229. The caller states what the centre takes up, and
    // a dart widens the cut waist toward the side.
    point("waistInFlat", params.centre[face], rise),
    point("waistOutFlat", waist, rise),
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
  if (face === "back") return points;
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
