import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMoving } from "../frame-moving/IMoving";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { frameMotion } from "../frame-moving/frameMotion";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { relationsRead } from "../frame-moving/relationsRead";
import { bodiesRead } from "../frame-owners/bodiesRead";
import { partOfFrame } from "../frame-owners/partOfFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IAskedDirection } from "../target-solving/IAskedDirection";
import { askDirections } from "../target-solving/askDirections";
import type { ILooseRequest } from "./ILooseRequest";
import { beginStates } from "./beginStates";
import { leavesOnLoose } from "./leavesOnLoose";
import { placeBegun } from "./placeBegun";

/**
 * Stand the frame of a relation that lies on something loose in the world, where a contact has it.
 *
 * What moves by itself is run behind the bodies that lead it, so it has no place yet when their ways
 * are laid. But at a contact both frames are together, and the other one is known. The place follows
 * from what the relation holds there, and one that it leaves open counts as 0. An attitude that it
 * leaves open or keeps is that of the last state that is known, or else the one in which the rig lays
 * the part on its body.
 *
 * @param relation Number of the relation.
 * @param loose Which of its frames lies on something loose: 0 for `a`, 1 for `b`.
 * @param second The first or the last second of the relation.
 * @param side The side of that second from which the other frame is read.
 */
export function standLooseFrame(
  timed: ITimed,
  { pieces, runs }: Pick<IMovement, "pieces" | "runs">,
  relation: number,
  loose: 0 | 1,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieStagingResult<IAutoMovieResolvedFrameFixed> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { frames } = staging.statements[relation]!;
  const other: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
    timed,
    pieces,
    [frames[1 - loose]!],
    second,
    side,
  );
  if (!other.success) return other;
  const { position, rotation }: IAutoMovieRigidTransform = other.value[0]!.at;

  let keeps: boolean = false;
  const asked: readonly IAskedDirection[] = askDirections(
    staging,
    seconds,
    relation,
    () => {
      keeps = true;
      return new Float64Array(6);
    },
  );
  const inside: AutoMovieCompilerSide = second === statementInterval(staging, seconds, relation).start
    ? "right"
    : "left";
  const six: Float64Array = new Float64Array(6);
  for (const { axis, still, least, most } of asked)
    six[axis] =
      still ?? Math.min(Math.max(0, valueOf(least) ?? -Infinity), valueOf(most) ?? Infinity);
  const { position: beside, rotation: turn }: IAutoMovieRigidTransform = frameFromDirections(
    six,
  );

  if (loose === 1)
    return stand(
      AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, beside)),
      AutoMovieGeometryQuaternion.multiply(rotation, turn),
    );
  const isTurned: boolean = !keeps &&
    asked.filter((
    { axis, still, least, most },
  ) => axis > 2 && (still !== null || least === most)).length === 3;
  const own: IAutoMovieQuaternion =
    (isTurned ? null : knownAttitude()) ??
      AutoMovieGeometryQuaternion.multiply(rotation, AutoMovieGeometryQuaternion.inverse(turn));
  return stand(
    AutoMovieGeometryVector3.subtract(
      position,
      AutoMovieGeometryQuaternion.rotateVector(own, beside),
    ),
    own,
  );

  function stand(
    at: IAutoMovieVector3,
    attitude: IAutoMovieQuaternion,
  ): IAutoMovieStagingResult<IAutoMovieResolvedFrameFixed> {
    const transform: IAutoMovieRigidTransform = {
      position: at,
      rotation: AutoMovieGeometryQuaternion.normalize(attitude),
    };
    return {
      success: true,
      value: { type: "fixed", body: -1, link: -1, site: -1, transform },
    };
  }

  /** The value of a bound at the contact, or `null` without one. */
  function valueOf(curve: IAutoMovieStagedCurve | null): number | null {
    if (curve === null) return null;
    const value: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      inside,
      value,
    );
    return value[0]!;
  }

  /** The attitude of the loose frame as far as it has moved, or `null` where nothing tells it. */
  function knownAttitude(): IAutoMovieQuaternion | null {
    const leaves: readonly IAutoMovieResolvedFrameLoose[] = leavesOnLoose(
      frames[loose]!,
    );
    const members: readonly ILooseRequest.IMember[] = leaves.map((leaf) => {
      const { from, to } = staging.bodies[leaf.body]!;
      return { part: partOfFrame(staging, leaf)!, from, to };
    });
    // The latest state comes first, and the first one that is found counts.
    const known: readonly AutoMoviePhysicsLooseSimulation.IState[] = runs
      .filter(({ run }) => run.interval.end <= second)
      .sort((a, b) => b.run.interval.end - a.run.interval.end)
      .flatMap(({ run }) => run.end);
    const placeAt = placeBegun(
      timed,
      pieces,
      beginStates({ timed, pieces, members, second, known, tell: passes.tell }),
      second,
    );
    const placed: AutoMovieKinematicsFrameReading.ILoose[] = [];
    for (const frame of leaves) {
      const at: IAutoMovieRigidTransform | null = placeAt(frame);
      if (at === null) return null;
      placed.push({ frame, at, velocity: null });
    }
    const relations: readonly number[] = [
      ...relationsRead(staging, seconds, [frames[loose]!], second),
    ];
    const needed: Set<number> = new Set(bodiesRead(staging, frames[loose]!));
    for (let i: number = 0; i < relations.length; ++i) {
      const { frames: relFrames } = staging.statements[relations[i]!]!;
      for (let f: number = 0; f < relFrames.length; ++f)
        for (const body of bodiesRead(staging, relFrames[f]!)) needed.add(body);
    }
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: needed,
      second,
      side,
    });
    if (!pose.success) return null;
    const read: ReturnType<typeof placeFramesIn> = placeFramesIn({
      passes,
      staging,
      pose: pose.value,
      frames: [frames[loose]!],
      relations,
      loose: placed,
    });
    return read.success ? read.value[0]!.at.rotation : null;
  }
}
