import { AutoMovieGeometryMath, AutoMovieGeometryNaturalSpline as Spline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { moundHumanBreast } from "./moundHumanBreast";

/** A swelling is nothing beyond this many of its spans: exp(-16) of a height is below a thousandth of a micrometre per millimetre. */
const SPANS: number = 4;

/**
 * Skin of a limb: an ellipse round the bones that carries the limb's swellings.
 * Behind the bones it can be flatter or deeper than before them.
 *
 * Natural splines carry the ellipse from station to station. A swelling adds
 * its height along the radius and fades out by Gauss's bell curve in both
 * directions, so its neighbours follow it smoothly. A free end closes round.
 *
 * @param radii Mean radius of the ellipse at each station, in millimetres.
 * @param heights Height of each swelling of the form, in millimetres.
 * @param mound The breasts, one on each side.
 */
export function shapeHumanLimb(
  { stations, swellings, reach: { round = [] } }: IHumanLimbForm, radii: readonly number[],
  heights: Readonly<Record<string, number>>, mound?: IHumanMound,
): IHumanLimbSkin {
  const line = (values: number[]): IAutoMovieNaturalCubicSpline => Spline.create(stations.map(({ place }) => place), values);
  const breadth: IAutoMovieNaturalCubicSpline = line(stations.map(({ ratio }, i) => 2 * radii[i]! / (1 + ratio)));
  const depth: IAutoMovieNaturalCubicSpline = line(stations.map(({ ratio }, i) => 2 * radii[i]! * ratio / (1 + ratio)));
  const square: IAutoMovieNaturalCubicSpline = line(stations.map((station) => station.square));
  const side: IAutoMovieNaturalCubicSpline = line(stations.map((station, i) => station.side * radii[i]!));
  const front: IAutoMovieNaturalCubicSpline = line(stations.map((station, i) => station.front * radii[i]!));
  // From the bone, so that it does not follow the middle of the ellipse.
  const behind: IAutoMovieNaturalCubicSpline = line(stations.map((station, i) => (station.behind ?? 2 * station.ratio / (1 + station.ratio) - station.front) * radii[i]!));
  const lifts: [Pick<IHumanLimbForm.ISwelling, "place" | "direction" | "above" | "below" | "width">, number][] = [];
  for (const [name, swelling] of Object.entries(swellings)) {
    lifts.push([swelling, heights[name]!]);
    if (swelling.paired) lifts.push([{ ...swelling, direction: 180 - swelling.direction }, heights[name]!]);
  }
  return {
    middle: (place) => [Spline.evaluate(side, place), Spline.evaluate(front, place)],
    radius: (place, direction) => {
      const turn: number = direction * Math.PI / 180;
      const half: number = Math.sin(turn) < 0 ? Spline.evaluate(behind, place) + Spline.evaluate(front, place) : Spline.evaluate(depth, place);
      let radius: number = 1 / Math.hypot(Math.cos(turn) / Spline.evaluate(breadth, place), Math.sin(turn) / half)
        * (1 + Spline.evaluate(square, place) * (1 - Math.cos(4 * turn)) / 2);
      for (const [swelling, height] of lifts) {
        const off: number = place - swelling.place;
        const along: number = off / (off < 0 ? swelling.above : swelling.below);
        if (along > SPANS || along < -SPANS) continue;
        const round: number = AutoMovieGeometryMath.shortestDegrees(direction - swelling.direction) / swelling.width;
        if (round > SPANS || round < -SPANS) continue;
        radius += height * Math.exp(-along * along - round * round);
      }
      if (mound) for (const at of [mound.direction, 180 - mound.direction])
        radius += mound.height * moundHumanBreast(mound, AutoMovieGeometryMath.shortestDegrees(direction - at), place - mound.place);
      return radius * round.reduce((share, end) => share * closeHumanLimb(end, place), 1);
    },
  };
}

/** Share of its radius that a limb keeps towards a free end. */
function closeHumanLimb({ from, to, power }: IHumanLimbForm.IRound, place: number): number {
  const way: number = Math.min(1, Math.max(0, (place - from) / (to - from)));
  return AutoMovieGeometryMath.pow(1 - AutoMovieGeometryMath.pow(way, power), 1 / power);
}
