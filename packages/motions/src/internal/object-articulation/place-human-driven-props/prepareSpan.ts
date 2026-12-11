import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isHumanMissing } from "../../human-performance-reading/refuseHumanMissing";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { uprightHumanPropFrame } from "../../partner-exchange/uprightHumanPropFrame";
import { prepareReadPreparedRotation } from "../../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import { isFixedWorldFrameTarget } from "../../reference-frames/isFixedWorldFrameTarget";
import {
  prepareExternalHumanFrame,
} from "../../reference-frames/prepareExternalHumanFrame";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { prepareHumanDrivenBasePosture } from "../prepareHumanDrivenBasePosture";
import type { Action } from "./Action";
import { refuse } from "./refuse";
import { rootSources } from "./rootSources";

export function prepareSpan(
  action: Action,
  track: IAutoMovieMotionHumanPreparedProp,
): IAutoMovieResult<IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan, IAutoMovieMotionError, null> {
  const { offset }: Action = action;
  const start: number = Math.max(action.entryTime, offset + track.start);
  const end: number = offset + track.end;
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    track.source === undefined ? undefined : action.motion.inputs[track.source];
  const fixed: IAutoMovieMotionFrameTarget | undefined =
    input !== undefined && isFixedWorldFrameTarget(input.target)
      ? input.target
      : undefined;
  const roots: readonly string[] | undefined =
    fixed === undefined && input !== undefined
      ? rootSources(input.target, action.context.subject)
      : undefined;
  const own: boolean = roots?.includes(action.context.subject) === true;
  const base: ReturnType<typeof prepareHumanDrivenBasePosture> =
    own ? prepareHumanDrivenBasePosture(action) : undefined;
  for (const entity of roots ?? []) {
    if (entity === action.context.subject) continue;
    try {
      action.context.performer(entity);
    } catch (error) {
      if (!isHumanMissing(error, "performer", entity)) throw error;
      return refuse(
        track,
        start,
        `the live course's root "${entity}" is not a performer`,
        "use an earlier placed performer's root or a fixed world frame",
      );
    }
  }
  type ReadFrame = (t: number) => IAutoMovieRigidTransform;
  const placed: ReturnType<typeof readHumanValidation<ReadFrame>> | undefined =
    input !== undefined && roots !== undefined && (!own || base !== undefined)
      ? readHumanValidation(
          action.context,
          (): ReadFrame => prepareHumanFrame(action.context, input.target)(base).at,
          start - offset,
        )
      : undefined;
  if (placed?.success === false) return placed;
  const live: ReadFrame | undefined = placed?.value;
  if (
    (input !== undefined || track.input !== undefined) &&
    fixed === undefined &&
    live === undefined
  )
    return refuse(
      track,
      start,
      "the root path needs a frame independent of the prop and the limb tracks it drives",
      "use a fixed world frame or independent performer roots",
    );
  const compose:
    | ((local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
    | undefined =
    fixed === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareCompose(
          prepareExternalHumanFrame(action.context, fixed).at(0),
        );
  const { transition }: Action = action;
  if (
    own &&
    transition?.offset !== undefined &&
    start < Math.min(end, action.end, transition.cut + transition.duration)
  )
    return refuse(
      track,
      start,
      "the path starts while the displayed root is blending from the previous action",
      "start the root-relative path after the entry blend",
    );
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(track.position);
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  const value: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan = {
    start,
    end,
    frame(t: number): IAutoMovieRigidTransform {
      const local: number = t - offset;
      const at: IAutoMovieRigidTransform = {
        position: position(local),
        rotation: rotation(local),
      };
      // Godot Transform3D::operator*= (8bcb7986) maps a local origin and
      // basis through the parent at the same instant.
      const world: IAutoMovieRigidTransform = live !== undefined
        ? AutoMovieEngineRigidTransform.prepareCompose(live(local))(at)
        : compose === undefined ? at : compose(at);
      return track.upright === true ? uprightHumanPropFrame(world) : world;
    },
  };
  return { success: true, value, warnings: placed?.warnings };
}
