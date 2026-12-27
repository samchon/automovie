import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGapReader } from "../contact-resting/prepareGapReader";
import { frameMotion } from "../frame-moving/frameMotion";
import type { ITimed } from "../leg-solving/ITimed";
import type { IStrike } from "../strike-resolving/IStrike";

/**
 * Read the meeting of both sides at the declared second, or return null for a miss.
 *
 * The end of a goal has to be where it is wanted, in the directions that the goal holds at a number. A
 * world target does not name a surface, so the two selected links must also meet there. An end that
 * stops short of its place because the surfaces of both links touch first meets it all the same. A
 * touch that was found needs its two points at one place, because another movement may have led them
 * apart since. The sides of a declared relation are together by its own statement.
 *
 * @param pieces The movement. What comes before the second counts.
 * @param solved Bodies already placed at this second while solving rates.
 */
export function arrivesAt(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  strike: IStrike,
  gap?: ReturnType<typeof prepareGapReader>,
  solved?: IAutoMovieResolvedPose,
): IArrival | null {
  const { kind, statement, second, a, b, target }: IStrike = strike;
  const { staging, schedule: { seconds } } = timed;
  const { tolerance } = staging.staging;
  if (kind === "begin" || kind === "end") return { strike, end: null };
  // A body that begins there has only that second behind it.
  const side: AutoMovieCompilerSide = [a.body, b.body].some(
    (body: number): boolean => body >= 0 && seconds[staging.bodies[body]!.from] === second,
  )
    ? "right"
    : "left";
  if (kind === "touch") {
    const both = frameMotion(
      timed,
      pieces,
      [a, b.frame!],
      second,
      side,
      undefined,
      solved,
    );
    return both.success &&
      AutoMovieGeometryVector3.distance(both.value[0]!.at.position, both.value[1]!.at.position) <= tolerance.distance
      ? { strike, end: both.value[0]!.at }
      : null;
  }
  const { statement: goal } = staging.statements[statement]!;
  if (target === null || goal.type !== "goal" || goal.aim.type !== "frame")
    return null;
  const { hold = {}, tolerance: own } = goal.aim;
  const read = frameMotion(
    timed,
    pieces,
    [target, a],
    second,
    side,
    undefined,
    solved,
  );
  if (!read.success) return null;
  const there = read.value[0]!;
  const end = read.value[1]!;
  const way: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    AutoMovieGeometryQuaternion.inverse(there.at.rotation),
    AutoMovieGeometryVector3.subtract(end.at.position, there.at.position),
  );
  const reached: boolean = (["x", "y", "z"] as const).every((
    name: "x" | "y" | "z",
  ): boolean => {
    const direction = hold[name];
    const value: unknown = direction === undefined
      ? 0
      : direction.type === "held"
        ? direction.value
        : null;
    return typeof value !== "number" || Math.abs(way[name] - value) <= (own?.distance ?? tolerance.distance);
  });
  if (reached && b.frame !== null) return { strike, end: end.at };
  const near: ReturnType<ReturnType<typeof prepareGapReader>> =
    (gap ?? prepareGapReader(timed, pieces))(
      a,
      b,
      second,
      side,
      strike.meeting,
      solved,
    );
  // Two that overlap short of the place have met before, on another way.
  if (
    near === null ||
    !((reached ? near.distance : Math.abs(near.distance)) <=
    tolerance.distance)
  )
    return null;
  const point: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.add(near.pointA, near.pointB),
    0.5,
  );
  return {
    strike: { ...strike, witness: { point, normal: near.normal } },
    end: end.at,
  };
}

/** A reached strike and its end in the world, absent at an explicit relation edge. */
interface IArrival {
  readonly strike: IStrike;
  readonly end: IAutoMovieRigidTransform | null;
}
