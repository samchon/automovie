import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { invertSwingShare } from "../human-support/invertSwingShare";
import { pchipSlopes } from "../movement/pchipSlopes";
import type { IStanceFoot } from "./IStanceFoot";

/** The part of the way on which a sole is over an edge, with the height that it keeps there. */
interface ISpan {
  from: number;
  until: number;
  height: number;
}

/** A sole on its way over edges. */
interface IRaisedSole {
  /** The share of the level way that it has gone. */
  move: number;

  /** The height of its level frame. */
  height: number;

  /** The shares of the upright ways, before it goes forward and after. */
  opened: number;
  closed: number;
}

/**
 * Raise a swinging sole over the edges on its way.
 *
 * It leaves the floor upright, has the height of an edge before its front comes
 * to it, keeps that until its rear has passed, and comes down upright. It goes
 * from rest to rest by the least jerk along that path.
 *
 * @param props.from The sole's level frame where it leaves.
 * @param props.to The one where it lands.
 * @param props.edges A point of each edge, as high as the sole has to stay there.
 * @returns `undefined` where the way crosses no edge.
 */
export function prepareEdgeSwing(props: {
  foot: Pick<IStanceFoot, "heel" | "toe">;
  from: IAutoMovieRigidTransform;
  to: IAutoMovieRigidTransform;
  edges: readonly IAutoMovieVector3[];
}): { read: (share: number) => IRaisedSole; keys: readonly number[] } | undefined {
  const { foot, from, to, edges } = props;
  const chord: IAutoMovieVector3 = { ...V.subtract(to.position, from.position), y: 0 };
  const length: number = V.length(chord);
  if (length === 0) return undefined;
  const along: IAutoMovieVector3 = V.scale(chord, 1 / length);
  const ends: number[] = [from, to].flatMap(({ rotation }: IAutoMovieRigidTransform): number[] =>
    [foot.heel, foot.toe].map((point: IAutoMovieVector3): number => V.dot(Q.rotateVector(rotation, point), along)));
  const front: number = Math.max(...ends), rear: number = Math.min(...ends);

  // jrl-walkgen ec75f4e83862 StepOverPlanner.cpp:777-793,1087-1104 and
  // tests/TestFootPrintPGInterface.cpp:846-862 widen an obstacle by the sole.
  const crossed: ISpan[] = edges.flatMap((edge: IAutoMovieVector3): ISpan[] => {
    const at: number = V.dot(V.subtract(edge, from.position), along);
    return at - rear > 0 && at - front < length
      ? [{ from: Math.max(0, at - front), until: Math.min(length, at - rear), height: edge.y }] : [];
  });
  if (!crossed.length) return undefined;
  const spans: ISpan[] = [
    { from: 0, until: 0, height: from.position.y + FOOT_BEARING }, ...crossed,
    { from: length, until: length, height: to.position.y + FOOT_BEARING },
  ];

  const points: { time: number; x: number; y: number; z: number }[] = [{ time: 0, x: 0, y: from.position.y, z: 0 }];
  function pass(z: number, y: number): void {
    const last: { time: number; y: number; z: number } = points.at(-1)!;
    const gone: number = Math.hypot(z - last.z, y - last.y);
    if (gone > 0) points.push({ time: last.time + gone, x: 0, y, z });
  }
  /** The places at which a height is the highest so far. */
  function climb(ordered: readonly ISpan[], at: "from" | "until"): (readonly [z: number, y: number])[] {
    let high: number = -Infinity;
    return ordered.flatMap((span: ISpan): (readonly [number, number])[] => {
      if (span.height <= high) return [];
      high = span.height;
      return [[span[at], high]];
    });
  }
  for (const [z, y] of climb([...spans].sort((a: ISpan, b: ISpan): number => a.from - b.from), "from")) pass(z, y);
  for (const [z, y] of climb([...spans].sort((a: ISpan, b: ISpan): number => b.until - a.until), "until").reverse()) pass(z, y);
  pass(length, to.position.y);

  // Monotone Hermite pieces overshoot no waypoint (SciPy e29dcb65
  // _cubic.py:263-307 and tests/test_polyint.py:549-570).
  function curve(axis: "y" | "z"): ReturnType<typeof poseCurve> {
    const slopes: number[] = pchipSlopes(points, axis);
    return poseCurve(points.map((point, k: number) => ({ second: point.time, value: point[axis], velocity: slopes[k]! })));
  }
  const forward: ReturnType<typeof poseCurve> = curve("z"), upward: ReturnType<typeof poseCurve> = curve("y");
  const total: number = points.at(-1)!.time;
  const opens: number = points.filter(({ z }): boolean => z === 0).at(-1)!.time;
  const closes: number = points.find(({ z }): boolean => z === length)!.time;
  const rest: Sampling.IMinimumJerk = Sampling.prepareMinimumJerk();
  function read(share: number): IRaisedSole {
    const gone: number = rest.share(share) * total;
    return {
      move: Math3.clamp(forward.at(gone, false).value / length, 0, 1), height: upward.at(gone, false).value,
      opened: Math.min(1, gone / opens), closed: Math3.clamp((gone - closes) / (total - closes), 0, 1),
    };
  }
  return { read, keys: points.slice(1, -1).map(({ time }): number => invertSwingShare(time / total, rest)) };
}
