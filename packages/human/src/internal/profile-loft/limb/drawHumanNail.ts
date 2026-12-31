import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinPoint } from "../IHumanSkinPoint";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { limitHumanOffset } from "../limitHumanOffset";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_NAIL_BLUNT } from "./HUMAN_NAIL_BLUNT";
import { HUMAN_NAIL_SECTIONS } from "./HUMAN_NAIL_SECTIONS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";

/**
 * Heights over the bare skin as shares of half the plate's breadth: the plate,
 * and how far it falls into the skin beyond its outline. The bed of the digit
 * falls the other way, so the two skins cross on the outline.
 *
 * Own: there they turn by less than sixty degrees. A sharper fold would halve
 * the cells of the skin twice more.
 */
const PLATE: number = 0.04;
const DROP: number = 0.22;
/**
 * The free edge stands over the skin of the tip by this much more. ESTIMATE: a plate
 * is about half a millimetre thick, on a half breadth of six. An edge lower than a
 * cell of the skin would break into teeth.
 */
const EDGE: number = 0.05;
/** The plate falls from this distance on beside the banks, and from the second one at the corners of the free edge. Its sides end at the last. */
const FALL = { bank: 0.7, edge: 1, end: 1.4 } as const;

/**
 * The plate is stiff: it is one section, carried straight along the digit
 * between the first two shares of its length. The free edge still follows the
 * tip by the rest of the third share. Own: the edge stands over the tip and
 * does not hang free.
 */
const STIFF = { from: 0.2, to: 0.6, tip: 0.5 } as const;

/** Depth of the body under the sides and under the middle, as shares of half the breadth. It reaches under the bed. */
const RIM: number = 0.13;
const BODY: number = 0.45;

/** Sketches by their shares of the plate's length. */
const ALONG: readonly number[] = [
  -0.18, -0.1, -0.025, 0.05, 0.125, 0.25, 0.5, 0.7, 0.85, 0.94, 1,
];
/**
 * At the free edge the last sketch closes towards the middle of the digit under
 * it, by these shares of the way. The skin of the tip closes round before it, so
 * sketches laid on that skin, or a middle farther out, would run through each other.
 */
const FRONT: readonly number[] = [0.12, 0.35, 0.65];
/** The plate and its free edge are thinner than a cell of the digit's skin. */
const DETAIL: number = HUMAN_DIGIT_DETAIL / 2;
/** Points of half a sketch as shares of its half breadth. */
const ACROSS: readonly number[] = [0.2, 0.4, 0.52, 0.62, 0.71, 0.8, 0.9, 1];

/** Draw the plate of a nail. What shows of it is the nail alone; the bank round it belongs to the digit. */
export function drawHumanNail(
  nail: IHumanNail,
  tube: IHumanLimbTube,
  detail: number = DETAIL,
  use?: "shaft",
): IHumanSkinSketch {
  const along = use === "shaft" ? ALONG : HUMAN_NAIL_SECTIONS.places;
  const { wide, span, placeAt, distance, out, far, free } = nail;
  const skin = (share: number, x: number): AutoMovieVector3Tuple => tube.at(
    placeAt(share),
    90 - x * span,
  );
  const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    AutoMovieGeometrySolidVector.sub(skin(STIFF.to, 0), skin(STIFF.from, 0)),
    1 / (STIFF.to - STIFF.from),
  );
  const middle: number = (STIFF.from + STIFF.to) / 2;

  const axisPlace: number = placeAt(middle);
  const centre = tube.at(axisPlace, 90);

  /** Point of the outer side. */
  const put = (
    share: number, x: number, bare: AutoMovieVector3Tuple, normal: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple,
  ): IHumanSkinPoint => {
    const start: number = FALL.bank + free(share) * (FALL.edge - FALL.bank);
    const fall: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
      0,
      1,
      (distance(share, x) - start) / (FALL.end - start),
    );
    const lift: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      AutoMovieGeometrySolidVector.add(axis, AutoMovieGeometrySolidVector.scale(way, share - middle)),
      bare,
    );
    const stiff: number = (1 -
      fall) *
      (1 -
      (1 -
      STIFF.tip) * free(share)) *
      Math.max(0, AutoMovieGeometrySolidVector.dot(lift, normal));
    return {
      at: AutoMovieGeometrySolidVector.add(
        bare,
        AutoMovieGeometrySolidVector.scale(
          normal,
          wide * (PLATE + EDGE * free(share) * (1 - fall) - DROP * fall) + stiff,
        ),
      ),
      out: normal,
    };
  };
  const halfAt = (share: number): number => {
    const power: number = share < 0.5
      ? HUMAN_NAIL_BLUNT.root
      : HUMAN_NAIL_BLUNT.edge;
    return AutoMovieGeometryMath.pow(
      AutoMovieGeometryMath.pow(FALL.end, power) - AutoMovieGeometryMath.pow(far(share), power),
      1 / power,
    );
  };
  const outer: readonly number[] = [
    ...ACROSS.map((x) => -x).reverse(),
    0,
    ...ACROSS,
  ];
  // The two banks and the centre also set the depth of the adjacent sections.
  const places: number[] = along.map((share) => placeAt(share));
  const bearings: number[][] = [];
  const plate: IHumanSkinPoint[][] = along.map(
    (share: number, index: number): IHumanSkinPoint[] => {
      const half: number = halfAt(share);
      const xs = [-0.92, ...outer, 0.92].map((x) => x * half);
      const turns = xs.map((x) => 90 - x * span);
      bearings.push(turns);
      const place: number = places[index]!;
      const axis = turns.map((turn, i) => xs[i] === 0 ? centre : tube.at(axisPlace, turn));
      const bare = turns.map((turn) => tube.at(place, turn));
      const normals = out.row?.(place, turns) ?? turns.map((turn) => out(place, turn));
      return xs.map((x, i) => put(share, x, bare[i]!, normals[i]!, axis[i]!));
    },
  );

  /** Point of the inner side, as deep under the outer one as the sketches beside it allow. */
  const under = (
    i: number,
    column: number,
    depth: number,
  ): AutoMovieVector3Tuple => {
    const own: IHumanSkinPoint = plate[i]![column]!;
    const beside: IHumanSkinPoint[] = [];
    // The two banks can close transversely as well as along the
    // shaft. Include both diagonals before choosing a burial depth.
    for (let j = Math.max(0, i - 1); j <= Math.min(plate.length - 1, i + 1); ++j)
      for (let k = Math.max(0, column - 1); k <= Math.min(plate[j]!.length - 1, column + 1); ++k)
        if (i !== j || column !== k) beside.push(plate[j]![k]!);
    return AutoMovieGeometrySolidVector.sub(
      own.at,
      AutoMovieGeometrySolidVector.scale(own.out, limitHumanOffset(own, beside, wide * depth)),
    );
  };
  const rows: AutoMovieVector3Tuple[][] = plate.map((row, i) => [
    under(i, 0, RIM),
    ...row.slice(1, -1).map(({ at }) => at),
    under(i, row.length - 1, RIM),
    under(i, 1 + ACROSS.length, BODY),
  ]);
  const edge: AutoMovieVector3Tuple[] = rows.at(-1)!;
  const inside: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.combine(
    [0, 90, 180, 270].map((turn) => [1 / 4, tube.at(places.at(-1)!, turn)]),
  );
  rows.push(
    ...FRONT.map((share) => edge.map((point) => AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(point, 1 - share), AutoMovieGeometrySolidVector.scale(inside, share)))),
  );
  // The root closes in the middle of its sketch.
  const start: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    AutoMovieGeometrySolidVector.add(rows[0]![1 + ACROSS.length]!, rows[0]!.at(-1)!),
    1 / 2,
  );
  return {
    detail, rows, corners: [0, edge.length - 2], start, end: inside,
    nail: { places, turns: bearings },
  };
}
