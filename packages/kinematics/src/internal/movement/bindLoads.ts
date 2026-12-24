import type {
  IAutoMovieCompilerRequest,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionPose,
  IAutoMovieMotionMoved as Moved,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import { movementEntity } from "./movementEntity";
import { movementFinding } from "./movementFinding";
import { prepareCarry } from "./prepareCarry";
import { prepareEntityRig } from "./prepareEntityRig";

export function bindLoads(
  request: IAutoMovieCompilerRequest,
  occurrence: IAutoMovieMotionOccurrence,
  loads: NonNullable<Extract<IEntityClock["source"], { type: "entity" }>["loads"]>,
  carrier: Moved.IBody,
): IAutoMovieMotionMovementOutput {
  const cues = new Map(carrier.instants.map(({ name, time }) => [name, time]));
  const errors: ReturnType<typeof movementFinding>[] = [];
  const bodies = [carrier];
  for (const [i, load] of loads.entries()) {
    const path = "loads." + i;
    const take = cues.get(load.take);
    const release = cues.get(load.release);
    if (take === undefined || release === undefined || !(take < release)) {
      errors.push(
        movementFinding(
          occurrence,
          path,
          load,
          "Name two ordered carrier cues.",
        ),
      );
      continue;
    }
    const { id, target, scope } = load.model;
    const result = movementEntity(request, { id, target, scope });
    if (!result.success) {
      for (const error of result.errors)
        errors.push(movementFinding(occurrence, path + ".model", error.value, error.reason, "parameter", error));
      continue;
    }
    const rig = prepareEntityRig(result.value, new Set());
    const root = prepareCarry(
      (time) => carrier.frame("link", load.holder, time),
      load.placement,
      take,
      release,
    );
    if (
      !root ||
      !rig ||
      !rig.admits({ root: load.placement, links: {}, travels: {} })
    ) {
      errors.push(
        movementFinding(
          occurrence,
          path,
          load,
          "Use an existing holder and a load admitting its rest pose.",
        ),
      );
      continue;
    }
    const pose = (time: number): IAutoMovieMotionPose => ({
      root: root(time),
      links: {},
      travels: {},
    });
    bodies.push({
      start: carrier.start,
      end: carrier.end,
      entity: structuredClone(result.value),
      cycles: [],
      instants: [],
      root,
      pose,
      rate: () => null,
      frame: (type, name, time) => rig.frame(pose(time), type, name),
    });
  }
  return {
    type: "movement",
    occurrence,
    value: errors.length
      ? { success: false, value: null, errors }
      : { success: true, value: { bodies } },
  };
}
