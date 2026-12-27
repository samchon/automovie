import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath as M,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_MEDIAN_CORNER } from "./HUMAN_MEDIAN_CORNER";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { frameHumanLimb } from "./frameHumanLimb";
import { lineHumanStations } from "./lineHumanStations";

/**
 * Carry the trunk's medians between their measured sections in the standing frame.
 *
 * A section tilts and its centre moves with the spine. A straight interpolation of its local radius
 * therefore bends the throat, even where every station meets the straight line. Intersect that line
 * with the actual plane. Below the bend take the smooth line through the heights of the landmarks,
 * including the vertebral arc that layHumanNeckBase placed on the back. The ribs between the waist
 * and the chest give a girth, not another bend in the breastbone.
 *
 * ESTIMATE: the correction fades beside the collar bones over the same angle as the median bend.
 * An upper fit made for a neck tape has no observations below its first station.
 */
export function guideHumanTrunk(
  skin: IHumanLimbSkin, { stations, reach, breast }: IHumanLimbForm, frame: Frame, first: number, bust: boolean,
): IHumanLimbSkin {
  const notch = stations.find((s) => s.corner === "front")?.place;
  const nape = stations.find((s) => s.corner === "behind")?.place;
  const tip = reach.tip;
  if (
    notch === undefined ||
    nape === undefined ||
    tip === undefined ||
    tip <= Math.max(notch, nape)
  )
    return skin;
  const chest = stations.find((s) => s.section === "chest")?.place;
  const waist = stations.find((s) => s.section === "waist")?.place;
  const from = stations[first]!.place;
  if (chest === undefined || waist === undefined || from > notch) return skin;

  const guide = (sign: number, corner: number, places: readonly number[]) => {
    const direction: number = sign * 90;
    const distance = (place: number): number => skin.middle(place)[1] +
      sign * skin.radius(place, direction);
    const landmark = (place: number): Point => {
      const { origin, front } = frame(place);
      return V.add(origin, V.scale(front, distance(place)));
    };
    const base = landmark(corner);
    const line = V.sub(landmark(tip), base);
    const knots = places.filter((place) => from <= place && place < corner);
    const points = [...knots.map(landmark), base];
    const heights = points.map((p) => p[1]);
    const ordered = knots.length > 0 &&
      heights.every((y, i) => !i || y > heights[i - 1]!);
    const lower = !ordered
      ? undefined
      : sign > 0 && points.length === 3
        ? breastbone(points)
        : lineHumanStations(
            heights,
            points.map((p) => p[2]),
          );
    let last: number | undefined;
    let lift: number = 0;
    const offset = (place: number): number => {
      if (place === corner || place === tip) return 0;
      const { origin, front, along } = frame(place);
      if (place > corner) {
        const across: number = V.dot(line, along);
        if (across > 0) {
          const point = V.add(
            base,
            V.scale(line, -frame.ahead(base, place) / across),
          );
          return V.dot(front, V.sub(point, origin)) - distance(place);
        }
      } else if (lower && place > knots[0]!) {
        // Level sections meet the curve at their own height. Inclined ones need the intersection.
        if (front[1] === 0)
          return (lower(origin[1]) -
          origin[2]) / front[2] -
          distance(place);
        const point = (height: number): Point => [0, height, lower(height)];
        const height = AutoMovieGeometryIllinois.root(
          (y) => frame.ahead(point(y), place),
          heights[0]!,
          base[1],
          1e-6,
          40,
        );
        if (height !== null)
          return V.dot(front, V.sub(point(height), origin)) -
          distance(place);
      }
      return 0;
    };
    return (place: number, turn: number): number => {
      const off = M.shortestDegrees(turn - direction) /
        HUMAN_MEDIAN_CORNER.width;
      if (Math.abs(off) > 4) return 0;
      if (last !== place) {
        last = place;
        lift = sign * offset(place);
      }
      return lift * M.exp(-off * off);
    };
  };
  const front = guide(
    1,
    notch,
    bust && breast ? [breast.place] : [waist, chest],
  );
  const back = guide(
    -1,
    nape,
    stations.flatMap(({ place, median }) =>
      place >= waist && typeof median?.behind === "number" ? [place] : [],
    ),
  );
  return {
    middle: skin.middle,
    radius: (place, turn) => skin.radius(place, turn) + front(place, turn) + back(place, turn),
  };
}
type Frame = ReturnType<typeof frameHumanLimb>;

type Point = AutoMovieVector3Tuple;

/**
 * A waist, chest and notch specify depths, not three extrema. Among curves
 * through them the parabola has the least possible peak second derivative
 * by the mean value theorem for second divided differences. In particular
 * a nearly level first chord need not leave the whole bend above the chest.
 */
function breastbone(points: readonly Point[]): (height: number) => number {
  const [, low, belly] = points[0]!;
  const [, middle, chest] = points[1]!;
  const [, high, notch] = points[2]!;
  const first = (chest - belly) / (middle - low);
  const next = (notch - chest) / (high - middle);
  const bend = (next - first) / (high - low);
  return (y) => belly + (y - low) * (first + (y - middle) * bend);
}
