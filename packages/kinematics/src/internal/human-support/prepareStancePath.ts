import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieVector3 } from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import type { IMassState } from "../human-gait/IMassState";
import { prepareMassPath } from "../human-gait/prepareMassPath";
import type { IStanceKnot } from "./IStanceKnot";

type Curve = ReturnType<typeof poseCurve>;
type Sample = ReturnType<Curve["at"]>;

/** The level way of the mass between two rests. */
interface ILeg {
  start: number;
  end: number;
  read: (second: number) => IMassState;
}

const REST: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare the way of the hips while only hands and feet bear.
 *
 * Between two rests the mass centre goes over a pressure that moves evenly from
 * station to station, as a linear pendulum does, so its capture point stays on the
 * supports that the stations lie on. In a flight it keeps its level velocity and
 * falls freely.
 *
 * @param props.knots Ordered by time. The first and the last are rests.
 * @param props.flights Each from one knot to another.
 * @param props.floor The height that the body stands on.
 */
export function prepareStancePath(props: {
  knots: readonly IStanceKnot[];
  flights: readonly Reader.IAction["interval"][];
  floor: number;
}): (second: number, left: boolean) => { hips: IAutoMovieVector3; velocity: IAutoMovieVector3 } {
  const { knots, flights, floor } = props;
  function flying(a: IStanceKnot, b: IStanceKnot): boolean {
    return flights.some(({ start, end }): boolean => start <= a.second && b.second <= end);
  }
  const launches: Map<number, number> = new Map();
  for (const { start, end } of flights) {
    const from: IStanceKnot | undefined = knots.find(({ second }: IStanceKnot): boolean => second === start);
    const to: IStanceKnot | undefined = knots.find(({ second }: IStanceKnot): boolean => second === end);
    if (!from || !to) continue;
    const mean: number = (to.centre.y - from.centre.y) / (end - start);
    const half: number = Gravity.STANDARD * (end - start) / 2;
    launches.set(start, mean + half).set(end, mean - half);
  }
  // Within a flight the posture alone moves the offset, so its knots are no stations.
  const stations: readonly IStanceKnot[] = knots.filter(({ second }: IStanceKnot): boolean =>
    !flights.some(({ start, end }): boolean => start < second && second < end));
  const height: Curve = poseCurve(stations.map(({ second, stop, centre }: IStanceKnot) =>
    ({ second, value: centre.y, stop, velocity: launches.get(second) })));
  function offset(axis: "x" | "y" | "z"): Curve {
    return poseCurve(knots.map((knot: IStanceKnot) => ({ second: knot.second, value: knot.offset[axis], stop: knot.stop })));
  }
  const dx: Curve = offset("x"), dy: Curve = offset("y"), dz: Curve = offset("z");

  const legs: ILeg[] = [];
  let first: number = 0;
  for (let k: number = 1; k < stations.length; ++k) {
    if (!stations[k]!.stop && k < stations.length - 1) continue;
    const own: readonly IStanceKnot[] = stations.slice(first, k + 1);
    const mean: number = own.reduce((sum: number, { centre }: IStanceKnot): number => sum + centre.y, 0) / own.length - floor;
    legs.push({ start: own[0]!.second, end: own.at(-1)!.second, read: prepareMassPath({
      spans: own.slice(1).map((to: IStanceKnot, i: number) => ({ start: own[i]!.second, end: to.second,
        from: V.horizontal(own[i]!.centre), to: V.horizontal(to.centre), flight: flying(own[i]!, to) })),
      frequency: Math.sqrt(Gravity.STANDARD / mean),
      first: { position: V.horizontal(own[0]!.centre), velocity: REST },
      last: { position: V.horizontal(own.at(-1)!.centre), velocity: REST },
    }).read });
    first = k;
  }

  return (second: number, left: boolean) => {
    const leg: ILeg | undefined = legs.find(({ end }: ILeg): boolean => second <= end) ?? legs.at(-1);
    const level: IMassState = leg ? leg.read(second) : { position: V.horizontal(stations[0]!.centre), velocity: REST };
    const y: Sample = height.at(second, left);
    const x: Sample = dx.at(second, left), up: Sample = dy.at(second, left), z: Sample = dz.at(second, left);
    return {
      hips: { x: level.position.x - x.value, y: y.value - up.value, z: level.position.z - z.value },
      velocity: { x: level.velocity.x - x.rate, y: y.rate - up.rate, z: level.velocity.z - z.rate },
    };
  };
}
