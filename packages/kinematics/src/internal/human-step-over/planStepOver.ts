import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitStep } from "../human-gait/IGaitStep";
import { planFootwork } from "../human-gait/planFootwork";
import type { IStanceMeasure } from "../human-support/IStanceMeasure";
import type { ITravelPlan } from "../human-travel/ITravelPlan";
import { playGait } from "../human-travel/playGait";
import { motionFailure } from "../motion/motionFailure";
import type { IStepClock } from "./IStepClock";
import { stepWindows } from "./stepWindows";

/**
 * Plan the two steps of a stride over an obstacle on its placed clock.
 *
 * Each foot lands where it stood, carried along by the root's advance.
 *
 * @param props.instants The action's instants, in seconds from its start.
 * @param props.onto The prop that both feet land on; the ground when absent.
 */
export function planStepOver(props: {
  clock: IStepClock;
  stance: Pick<IStanceMeasure, "entry" | "body">;
  instants: readonly Reader.IAnchor[];
  seconds: number;
  onto?: string;
}): IAutoMovieResult<ITravelPlan, Registry.IRelative<string>, null> {
  const { clock, stance: { entry, body }, instants, seconds, onto } = props;
  const windows: ReturnType<typeof stepWindows> = stepWindows(clock, { entry: 0, instants });
  if (!windows) return motionFailure("motion.stepOver", "timing", clock.times.leadToeOff, "four ordered swing instants",
    "The placed clock does not order both swings.", ["props", "times"]);
  const moved: IAutoMovieVector3 = V.subtract(clock.exit.position, clock.entry.position);
  const world: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.preparePoint(clock.entry);
  const over: IAutoMovieVector3[] = [clock.near, clock.far].map((z: number): IAutoMovieVector3 =>
    world({ x: 0, y: clock.height + clock.clearance, z }));
  function carry(side: AutoMovieHumanSide): IAutoMovieRigidTransform {
    const { position, rotation }: IAutoMovieRigidTransform = entry.feet[side];
    return { rotation, position: V.add(position, moved) };
  }
  const landing: IGaitStep["landing"] = { over, ...(onto !== undefined && { on: onto }) };
  const planned: ReturnType<typeof planFootwork> = planFootwork({ entry, body, seconds,
    steps: [windows.lead, windows.trail].map(({ side, leave, touch }) => ({ side, leave, land: touch, place: carry(side), landing })) });
  return planned.success ? { success: true, value: playGait({ root: entry.root, plan: planned.value }) } : planned;
}
