import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { STAND_SWAY_FREQUENCY } from "../locomotion/STAND_SWAY_FREQUENCY";
import { prepareSwayStand } from "../locomotion/prepareSwayStand";
import { prepareHumanRootTrack } from "../prepared-tracks/prepareHumanRootTrack";
import type { IHumanStandSettle } from "./IHumanStandSettle";
import type { IStandPartProps } from "./IStandPartProps";
import type { IWindow } from "./IWindow";
import { SHARES } from "./SHARES";
import { preparePoseStand } from "./preparePoseStand";

/**
 * The root, on its way over the feet while it settles and on its sway
 * throughout.
 */
export function root(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
  pose: ReturnType<typeof preparePoseStand>,
  props: IStandPartProps,
  settle: number,
  share: (u: number) => number,
  window: IWindow,
  frame: IAutoMovieRigidTransform | undefined,
): IAutoMovieMotionHumanPreparedTrack {
  const across: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      context.random("swayX"),
      props.end,
      STAND_SWAY_FREQUENCY,
    );
  const along: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareSeededSmoothNoise(
      context.random("swayZ"),
      props.end,
      STAND_SWAY_FREQUENCY,
    );
  const quarters: number =
    stand.sway === 0
      ? 0
      : Math.ceil(4 * STAND_SWAY_FREQUENCY * (props.end - settle));
  const times: readonly number[] = [
    ...SHARES.map((ratio: number): number => ratio * settle),
    ...Array.from(
      { length: quarters },
      (_value: unknown, i: number): number =>
        settle + ((i + 1) / quarters) * (props.end - settle),
    ),
  ];
  const turn: IAutoMovieRigidTransform["rotation"] = humanPostureHeading({
    yaw: stand.feet.yaw,
    pitch: 0,
    roll: 0,
  });
  const sway: ReturnType<typeof prepareSwayStand> = prepareSwayStand(
    stand,
    props.side ?? "right",
  );
  // Prieto et al. (1996) measured quiet stance sway in millimetres. This
  // provisional warning flags authored sway roughly an order above that band.
  const quietMaximum: number = 0.05;
  if (stand.sway > quietMaximum)
    context.notice?.(toHumanMotionError({
      kind: "parameter",
      axis: "sway",
      value: stand.sway,
      feasible: { kind: "range", minimum: 0, maximum: quietMaximum, unit: "m" },
      reason: "the standing sway is large for quiet stance",
      fix: "use quiet-stance sway or author a deliberate weight shift",
    }, undefined, undefined, "warning"));
  const local: ((point: IAutoMovieVector3) => IAutoMovieVector3) | undefined =
    frame === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
  return prepareHumanRootTrack({
    ...window,
    position: times.map(
      (time: number, i: number): AutoMovieEngineMotionKeyCurve.IVectorKey => {
        const place: IAutoMovieVector3 = pose(
          share(time / settle),
          sway(across(time / props.end), along(time / props.end)),
        ).root;
        return {
          type: i === 0 || i === times.length - 1 ? "stop" : "pass",
          time,
          value: local === undefined ? place : local(place),
        };
      },
    ),
    rotation: [
      {
        type: "stop",
        time: 0,
        value:
          frame === undefined
            ? turn
            : AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(frame.rotation),
                turn,
              ),
      },
    ],
  });
}
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
