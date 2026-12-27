import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRotationVectorOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { IPlaceState } from "./IPlaceState";
import { prepareStatementPose } from "./prepareStatementPose";

const OPEN = { type: "bounded" } as const;

/**
 * Prepare to see one frame of a statement from another one, or to say what is missing.
 *
 * The same service answers that reads the statement itself, so both mean the same place. It
 * is asked for all six numbers without a bound on any.
 *
 * @param poseAt Reads the bodies of the statement.
 * @returns Sees it at a second, on the pose of that second when the caller has read it already.
 */
export function prepareSight(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  frames: readonly [from: IAutoMovieResolvedFrame, to: IAutoMovieResolvedFrame],
  poseAt: Reader = prepareStatementPose(props, number),
): (
  second: number,
  side: AutoMovieCompilerSide,
  stood?: ReturnType<Reader>,
) => IPlaceState | string {
  const { staging, schedule } = props;
  const askSight = (): IAutoMovieResolvedStaging => {
    const one: IAutoMovieResolvedStatement = staging.statements[number]!;
    const { location, from, to } = one;
    const asked: IAutoMovieResolvedStatement = {
      ...one,
      frames,
      bodies: new Int32Array(0),
      sets: [],
      statements: new Int32Array(0),
      moments: Int32Array.of(from, to),
      coordinates: [],
      statement: {
        type: "goal",
        id: "seen",
        location,
        when: { type: "moment", at: { type: "instant", id: "seen" } },
        aim: {
          type: "frame",
          in: { type: "world" },
          frame: { type: "world" },
          hold: {
            x: OPEN,
            y: OPEN,
            z: OPEN,
            turnX: OPEN,
            turnY: OPEN,
            turnZ: OPEN,
          },
        },
      },
    };
    return { ...staging, statements: [...staging.statements, asked] };
  };
  let seen: IAutoMovieResolvedStaging | undefined;
  return (second, side, stood = poseAt(second, side)) => {
    if (typeof stood === "string") return stood;
    seen ??= askSight();
    const measured = AutoMovieKinematicsStatementMeasuring.measure({
      staging: seen,
      statement: staging.statements.length,
      ...stood,
      second,
      side,
      seconds: schedule.seconds,
      ways: [],
      moved: [],
      solids: null,
      bases: null,
      unknowns: [],
      tracks: props.tracks ?? [],
    });
    const [stands] = measured.success
      ? (measured.warnings ?? [])
      : measured.errors;
    if (stands !== undefined) return stands.reason;
    const { rows, drift } = measured.value;
    if (drift === null) return "How fast the bodies move is not known.";

    const { leftJacobianOfTurn, turnOfVector } = AutoMovieGeometryRotationVectorOperations;
    const [x, y, z] = [3, 4, 5].map(
      (row: number): number => rows[row]!.value * AutoMovieGeometryMath.radians(1),
    );
    const turn: Float64Array = new Float64Array(4);
    turnOfVector(x!, y!, z!, turn, 0);
    // The turning speed is what the change of the rotation vector says after its Jacobian.
    const speeds: Float64Array = new Float64Array(9);
    leftJacobianOfTurn(x!, y!, z!, turn, 0, speeds, 0);
    const about = (axis: number): number =>
      speeds[3 *
        axis]! * drift[3]! +
        speeds[3 * axis +
        1]! * drift[4]! +
        speeds[3 * axis +
        2]! * drift[5]!;
    const vector = (of: (axis: number) => number): IAutoMovieVector3 => ({
      x: of(0),
      y: of(1),
      z: of(2),
    });
    return {
      at: {
        position: vector((axis: number): number => rows[axis]!.value),
        rotation: { x: turn[0]!, y: turn[1]!, z: turn[2]!, w: turn[3]! },
      },
      velocity: {
        linear: vector((axis: number): number => drift[axis]!),
        angular: vector(about),
      },
    };
  };
}

type Reader = ReturnType<typeof prepareStatementPose>;
