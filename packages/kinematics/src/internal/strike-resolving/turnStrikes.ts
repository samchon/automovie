import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { rigidFrame } from "../frame-moving/rigidFrame";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";
import { restateAim } from "../target-solving/restateAim";
import { pushOfStrike } from "./pushOfStrike";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Turn the end of each strike along the direction in which it has to push.
 *
 * What the struck body does afterwards tells that direction. An end that is a site has an outward
 * axis, and where its goal leaves the attitude open, this axis points along the push with the rank of
 * the goal. The turn about it stays open. An attitude that is stated counts. Where the target
 * names no frame on the struck body, the two surfaces supply their own normal at the impact.
 *
 * The goal is stated anew in axes that are turned with the push. So its place has to be a number in
 * each direction. One that leaves a direction open says itself which way its end may face.
 *
 * Why no push can be found is told where the impact is resolved.
 *
 * @param pieces The movement in which the struck bodies are finished, or have their first way.
 * @param statements Numbers of the statements that a step asks a pose for.
 */
export function turnStrikes(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  statements: Iterable<number>,
): IAutoMovieStagingResult<ITimed> {
  const { staging, schedule: { seconds } } = timed;
  const strikes: number[] = [];
  let timeline: Parameters<typeof frameMotion>[0] | undefined;
  let turned: ITimed = timed;
  for (const statement of new Set(statements)) {
    const { statement: goal, frames, from } = staging.statements[statement]!;
    if (
      goal.type !== "goal" ||
      goal.aim.type !== "frame" ||
      timed.struck?.has(statement)
    )
      continue;
    const { value: pushed } = pushOfStrike(timed, { pieces }, statement);
    if (pushed === null || pushed.normal === null) continue;
    strikes.push(statement);

    const target = rigidFrame(frames[0]!);
    if (target === null || target.body === -1) continue;
    const { hold = {} } = goal.aim;
    const place: IAutoMovieVector3 | null = placeOf(hold.x, hold.y, hold.z);
    const isFree: boolean = [hold.turnX, hold.turnY, hold.turnZ].every(
      (one) => one?.type === "open",
    );
    if (
      !isFree ||
      place === null ||
      (rigidFrame(frames[1]!)?.site ??
      -1) === -1
    )
      continue;
    const second: number = seconds[from]!;
    timeline ??= { ...timed, framePieces: findPieces.reader(pieces) };
    const around: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timeline,
      pieces,
      [frames[0]!],
      second,
      second === seconds[0] ? "right" : "left",
    );
    if (!around.success) return around;
    const turn: IAutoMovieQuaternion = turnUp(
      AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(around.value[0]!.at.rotation),
        pushed.normal,
      ),
    );
    const inward = (one: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(turn),
      one,
    );
    const { x, y, z }: IAutoMovieVector3 = inward(place);
    turned = restateAim(turned, statement, ({ aim, in: given }) => ({
      in: turnFrame(given, turn),
      aim: {
        ...aim,
        hold: {
          x: { type: "held", value: x }, y: { type: "held", value: y }, z: { type: "held", value: z },
          turnX: { type: "held", value: 0 }, turnY: { type: "open" }, turnZ: { type: "held", value: 0 },
        },
        ...(aim.velocity === undefined ? {} : {
          velocity: {
            ...(aim.velocity.linear === undefined ? {} : { linear: inward(aim.velocity.linear) }),
            ...(aim.velocity.angular === undefined ? {} : { angular: inward(aim.velocity.angular) }),
          },
        }),
      },
    }));
  }
  return {
    success: true,
    value: strikes.length === 0
      ? timed
      : { ...turned, struck: new Set([...(timed.struck ?? []), ...strikes]) },
  };
}

/** A place that is a number in each direction, or `null`. An absent direction is held at 0. */
function placeOf(
  ...directions: readonly ({ readonly type: string; readonly value?: unknown } | undefined)[]
): IAutoMovieVector3 | null {
  const [x, y, z] = directions.map((one) => (one === undefined
    ? 0
    : one.type === "held"
      ? one.value
      : null));
  return typeof x === "number" && typeof y === "number" && typeof z === "number"
    ? { x, y, z }
    : null;
}

/** A least turn that brings +Y to a unit direction. Past a right angle it goes over the opposite one, which keeps it exact. */
function turnUp({ x, y, z }: IAutoMovieVector3): IAutoMovieQuaternion {
  if (y >= 0)
    return AutoMovieGeometryQuaternion.normalize({ x: z, y: 0, z: -x, w: 1 + y });
  return AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.normalize({ x: -z, y: 0, z: x, w: 1 - y }),
    { x: 1, y: 0, z: 0, w: 0 },
  );
}

/** A frame at the same place whose axes are turned within it. */
function turnFrame(
  frame: IAutoMovieResolvedFrame,
  rotation: IAutoMovieQuaternion,
): IAutoMovieResolvedFrame {
  const by = { position: NONE, rotation };
  if (frame.type !== "derived")
    return { ...frame, transform: AutoMovieGeometryRigidTransform.prepareCompose(frame.transform)(by) };
  // The name of the frame that it is made of is read from `of` alone.
  return {
    type: "derived",
    rule: { type: "offset", from: { type: "world" }, by },
    of: [frame],
    bodies: new Int32Array(0),
    statements: new Int32Array(0),
    moment: -1,
  };
}
