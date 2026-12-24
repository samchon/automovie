import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelInput } from "./ITravelInput";

/**
 * Translate a level `stepLocomote` part (walk, run, backpedal, or medium-drag
 * walk) into a `travel` route part for `prepareTravelClock`.
 */
export function locomoteToRoute(
  part: Extract<IHumanAction.Part, { type: "stepLocomote" }>,
  entry: ITravelInput["entry"],
  measure: ITravelInput["measure"] | undefined,
  windowSeconds?: number,
): IAutoMovieResult<ITravelInput["part"], Registry.IRelative<string>, null> {
  const p = part.props;
  const fixed = p.facing && p.facing !== "path" ? p.facing : undefined;
  const goal = p.path?.at(-1);
  const modeOk = p.mode === "walk" ||
    p.mode === "run" ||
    p.mode === "backpedal";
  const supportedMedium = !p.medium?.length || p.medium.every(
    (m) => (m.type === "water" || m.type === "sand") && m.depth >= 0,
  );
  if (!modeOk || p.straight || p.cycles !== undefined ||
      p.speed !== undefined || p.entry === "moving" || p.stop === "moving" || p.lead || p.ground ||
      !supportedMedium || p.load || p.profile || p.entrain || (p.turn &&
        p.turn !== "step") ||
      (fixed &&
        fixed.type !== "yaw") || (!goal &&
        !fixed &&
        p.face === undefined) ||
      (p.mode === "run" &&
        (!goal ||
        !!fixed ||
        p.face !== undefined ||
        !!p.within ||
        !!p.medium?.length)))
    return motionFailure("motion.travel", "service", p.mode, "a level walk or stepped turn between rests",
      "The timed route needs an additional gait, terrain or facing law.");
  const runFacing = p.mode === "backpedal"
    ? (fixed ?? "entry")
    : goal
      ? fixed
      : undefined;
  const arrival = p.face !== undefined
    ? { type: "yaw" as const, yaw: p.face }
    : p.mode === "backpedal"
      ? (fixed ?? "entry")
      : (fixed ?? "path");
  let pace: ITravelInput["part"]["props"]["pace"];
  if (p.mode === "run") {
    const hip = measure?.hipHeight;
    let totalDistance = 0;
    let prev = entry.position;
    for (const pt of p.path ?? []) {
      totalDistance += V.horizontalDistance(prev, pt);
      prev = pt;
    }
    const meanSpeed = windowSeconds !== undefined && windowSeconds > 0
      ? totalDistance / windowSeconds
      : 0;
    const froude = hip && hip > 0 && meanSpeed > 0
      ? Math.max(0.6, meanSpeed * meanSpeed / (Gravity.STANDARD * hip))
      : 1.3;
    // Alexander (1984) and Novacheck (1998) running duty factors.
    pace = { froude, duty: froude >= 1.3 ? 0.35 : 0.4 };
  } else if (p.medium?.length) {
    // Water wading drag (Barela et al. 2006, J Biomech 39:686-694) and
    // deformable sand walking (Lejeune et al. 1998, J Exp Biol 201:2071-2080)
    // scale preferred walking speed downward with relative depth.
    const hip = measure?.hipHeight && measure.hipHeight > 0
      ? measure.hipHeight
      : 0.93;
    let speedScale = 1;
    for (const m of p.medium) {
      if (m.type === "water") speedScale /= 1 + 2.5 * (m.depth / hip);
      else if (m.type === "sand") speedScale /= 1 + 2.0 * (m.depth / hip);
    }
    pace = { froude: 0.25 * speedScale * speedScale };
  }
  return {
    success: true,
    value: {
      type: "travel",
      props: {
        target: {
          type: "world",
          transform: {
            position: goal ?? entry.position,
            rotation: Q.identity(),
          },
        },
        via: p.path?.slice(0, -1).map((position) => ({
          type: "world",
          transform: { position, rotation: Q.identity() },
        })),
        arrivalFacing: arrival,
        facing: runFacing,
        start: p.start,
        end: p.end,
        ...(pace ? { pace } : {}),
        armSwing: p.armSwing,
        elbows: p.elbows,
        stride: p.stride,
      },
    },
  };
}
