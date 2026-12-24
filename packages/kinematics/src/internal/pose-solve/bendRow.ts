import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { IMovedFrame } from "../statement-measuring/IMovedFrame";
import { moveFrameColumns } from "../statement-measuring/moveFrameColumns";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { bendDirection } from "./bendDirection";
import { bendFrames } from "./bendFrames";
import { poseRow } from "./poseRow";

/**
 * The way that the named joint of a chain has on its circle to the side where it is wanted,
 * metres, or `null` where the chain shows no side.
 *
 * With the line from the chain's root to its held end along `s`, and the parts `n` and `d` of
 * the joint and of the wanted direction square to it, the way is `|n| atan2(s . (d x n), d . n)`.
 * It fades with the bend, so nothing tears at a stretched chain.
 */
export function bendRow(
  { bodies, freedoms, props }: IPoseProblem,
  scene: IMeasuringScene,
  bend: IPoseProblem.IBend,
): IAutoMovieStagingResult<IPoseRow | null> {
  const { add, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { rotateVector, inverse, fromAxisAngleVector, multiply } = AutoMovieGeometryQuaternion;
  const own: IPoseProblem.IBody = bodies[bend.body]!;
  const names = bendFrames(own, bend.end);
  const moved: IMovedFrame[] = [];
  for (const frame of [names.root, names.joint, names.site, names.from]) {
    const placed: IAutoMovieStagingResult<IMovedFrame> = moveFrameColumns(
      scene,
      frame,
    );
    if (!placed.success) return placed;
    moved.push(placed.value);
  }
  const [root, joint, site, from] = moved as [IMovedFrame, IMovedFrame, IMovedFrame, IMovedFrame];

  const line: IAutoMovieVector3 = subtract(site.at.position, root.at.position);
  const far: number = length(line);
  if (far < STRAIGHT) return { success: true, value: null };
  const along: IAutoMovieVector3 = scale(line, 1 / far);
  const square = (vector: IAutoMovieVector3): IAutoMovieVector3 => subtract(
    vector,
    scale(along, dot(along, vector)),
  );
  const arm: IAutoMovieVector3 = subtract(joint.at.position, root.at.position);
  const side: IAutoMovieVector3 = square(arm);
  const away: number = length(side);

  const speed: IAutoMovieVector3 | null = props.near.bodies.find(({ body }) => body === own.body)?.velocity?.linear ??
    null;
  const travel: IAutoMovieVector3 | null = speed !== null && length(speed) >= STANDS * own.reach
    ? speed
    : null;
  const { rotation } = from.at;
  const rule = own.rig.rig.ends![bend.end]!.bend!;
  const place: IAutoMovieVector3 = rotateVector(
    inverse(rotation),
    subtract(site.at.position, from.at.position),
  );
  const wanted: IAutoMovieVector3 = bendDirection(
    rule,
    rotation,
    place,
    travel,
  );
  const goal: IAutoMovieVector3 = square(wanted);
  if (away < STRAIGHT || length(goal) < NO_SIDE)
    return { success: true, value: null };

  const [sine, cosine] = [dot(along, cross(goal, side)), dot(goal, side)];
  const angle: number = AutoMovieGeometryMath.atan2(sine, cosine);
  const units: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  const differ = (at: (step: number) => IAutoMovieVector3): IAutoMovieVector3 => scale(
    subtract(at(STEP), at(-STEP)),
    1 / (2 * STEP),
  );
  const byTurn: readonly IAutoMovieVector3[] = units.map((unit) =>
    differ((step: number): IAutoMovieVector3 => {
      const turned: IAutoMovieQuaternion = multiply(
        fromAxisAngleVector(scale(unit, step)),
        rotation,
      );
      return bendDirection(rule, turned, place, travel);
    }),
  );
  const byPlace: readonly IAutoMovieVector3[] = units.map((unit) =>
    differ((step: number) =>
      bendDirection(rule, rotation, add(place, scale(unit, step)), travel),
    ),
  );

  const count: number = scene.width + 1;
  const change: Float64Array = new Float64Array(count);
  for (let column: number = 0; column < count; ++column) {
    const read = ({ columns }: IMovedFrame, row: number): IAutoMovieVector3 => ({
      x: columns[count * row + column]!,
      y: columns[count * (row + 1) + column]!,
      z: columns[count * (row + 2) + column]!,
    });
    const mix = (
      by: readonly IAutoMovieVector3[],
      { x, y, z }: IAutoMovieVector3,
    ): IAutoMovieVector3 => add(
      add(scale(by[0]!, x), scale(by[1]!, y)),
      scale(by[2]!, z),
    );
    const base: IAutoMovieVector3 = read(root, 0);
    const spin: IAutoMovieVector3 = read(from, 3);
    const end: IAutoMovieVector3 = read(site, 0);
    const lineMoves: IAutoMovieVector3 = scale(
      square(subtract(end, base)),
      1 / far,
    );
    const seen: IAutoMovieVector3 = subtract(
      subtract(end, read(from, 0)),
      cross(spin, subtract(site.at.position, from.at.position)),
    );
    const wantedMoves: IAutoMovieVector3 = add(
      mix(byTurn, spin),
      mix(byPlace, rotateVector(inverse(rotation), seen)),
    );
    // What is square to the line changes with the vector and with the line itself.
    const follow = (
      vector: IAutoMovieVector3,
      moves: IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      subtract(
        square(moves),
        add(
          scale(lineMoves, dot(along, vector)),
          scale(along, dot(lineMoves, vector)),
        ),
      );
    const sideMoves: IAutoMovieVector3 = follow(
      arm,
      subtract(read(joint, 0), base),
    );
    const goalMoves: IAutoMovieVector3 = follow(wanted, wantedMoves);
    const sineMoves: number = dot(lineMoves, cross(goal, side)) +
      dot(along, add(cross(goalMoves, side), cross(goal, sideMoves)));
    const cosineMoves: number = dot(goalMoves, side) + dot(goal, sideMoves);
    change[column] =
      (dot(side, sideMoves) /
      away) * angle + (away *
      (cosine * sineMoves -
      sine * cosineMoves)) / (sine * sine +
      cosine * cosine);
  }
  return {
    success: true,
    value: poseRow(
      freedoms,
      {
        part: null,
        pair: -1,
        value: away * angle,
        unit: "m",
        asked: { least: 0, most: 0, leastRate: 0, mostRate: 0 },
        tolerance: props.staging.staging.tolerance.distance,
        change,
        drifts: moved.every(({ drifts }) => drifts),
      },
      { statement: -1 },
    ),
  };
}

/** Part of the reach per second below which a body counts as standing. */
const STANDS: number = 0.01;

/** Length of the wanted direction square to the chain below which it shows no side. */
const NO_SIDE: number = 1e-3;

/** Metres from the line of the chain below which the joint shows no side. */
const STRAIGHT: number = 1e-9;

/** Step of the differences of the wanted direction, radians and metres. */
const STEP: number = 1e-5;
