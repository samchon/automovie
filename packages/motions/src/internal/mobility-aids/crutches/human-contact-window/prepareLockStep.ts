import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILock as IHumanContactWindowLock } from "./ILock";
import type { ILockStep as IHumanContactWindowLockStep } from "./ILockStep";
import { RATE as HUMAN_CONTACT_WINDOW_RATE } from "./RATE";
import { EPSILON as HUMAN_CONTACT_WINDOW_EPSILON } from "./EPSILON";
import { LN2 as HUMAN_CONTACT_WINDOW_LN2 } from "./LN2";
import { HALFLIFE as HUMAN_CONTACT_WINDOW_HALFLIFE } from "./HALFLIFE";
import { DAMPING_EPSILON as HUMAN_CONTACT_WINDOW_DAMPING_EPSILON } from "./DAMPING_EPSILON";
import { negexp as humanContactWindowNegexp } from "./negexp";
import { UNLOCK as HUMAN_CONTACT_WINDOW_UNLOCK } from "./UNLOCK";

/**
 * One sample of the lock's controller: the lock after it, from the lock
 * before it, the animated toe and whether it is in contact.
 */
export function prepareLockStep(
  floor?: (toe: IAutoMovieVector3) => number,
): (
  before: IHumanContactWindowLock,
  input: IAutoMovieVector3,
  inputState: boolean,
) => IHumanContactWindowLockStep {
  const dt: number = 1 / HUMAN_CONTACT_WINDOW_RATE;
  const rate: number = 1 / (dt + HUMAN_CONTACT_WINDOW_EPSILON);
  const y: number = (4 * HUMAN_CONTACT_WINDOW_LN2) / (HUMAN_CONTACT_WINDOW_HALFLIFE + HUMAN_CONTACT_WINDOW_DAMPING_EPSILON) / 2;
  const ydt: number = y * dt;
  const eydt: number = humanContactWindowNegexp(ydt);
  return (
    before: IHumanContactWindowLock,
    input: IAutoMovieVector3,
    inputState: boolean,
  ): IHumanContactWindowLockStep => {
    const inputVelocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(input, before.target),
      rate,
    );

    // inertialize_update: decay the offset, then add it to the fed input.
    const j1: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      before.offsetV,
      AutoMovieEngineVector3.scale(before.offsetX, y),
    );
    const offsetX: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        before.offsetX,
        AutoMovieEngineVector3.scale(j1, dt),
      ),
      eydt,
    );
    const offsetV: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        before.offsetV,
        AutoMovieEngineVector3.scale(j1, ydt),
      ),
      eydt,
    );
    const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      before.held ? before.point : input,
      offsetX,
    );

    const unlock: boolean =
      before.held &&
      AutoMovieEngineVector3.distance(before.point, input) > HUMAN_CONTACT_WINDOW_UNLOCK;
    const locking: boolean = !before.state && inputState;
    const unlocking: boolean =
      !locking && ((before.held && before.state && !inputState) || unlock);
    // contact_point.y = foot_height: the floor beneath the lock.
    const point: IAutoMovieVector3 = locking
      ? { ...position, y: floor === undefined ? input.y : floor(position) }
      : before.point;

    // The shown contact never passes through the support beneath it: its
    // height is held at least the floor's there (`controller.cpp`,
    // `contact_position_clamp.y = maxf(contact_position_clamp.y,
    // ik_foot_height)`), the lock's own state left unclamped as there.
    const shown: IAutoMovieVector3 =
      floor === undefined
        ? position
        : { ...position, y: Math.max(position.y, floor(position)) };
    return {
      offset: AutoMovieEngineVector3.subtract(shown, input),
      lock: {
        state: inputState,
        held: locking || (before.held && !unlocking),
        point,
        target: input,
        offsetX: locking
          ? AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(input, offsetX),
              point,
            )
          : unlocking
            ? AutoMovieEngineVector3.subtract(
                AutoMovieEngineVector3.add(point, offsetX),
                input,
              )
            : offsetX,
        offsetV: locking
          ? AutoMovieEngineVector3.add(inputVelocity, offsetV)
          : unlocking
            ? AutoMovieEngineVector3.subtract(offsetV, inputVelocity)
            : offsetV,
      },
    };
  };
}
