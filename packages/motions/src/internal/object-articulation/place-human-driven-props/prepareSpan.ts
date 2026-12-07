import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isFixedWorldFrameTarget } from "../../reference-frames/isFixedWorldFrameTarget";
import {
  prepareExternalHumanFrame,
} from "../../reference-frames/prepareExternalHumanFrame";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { uprightHumanPropFrame } from "../../partner-exchange/uprightHumanPropFrame";
import { prepareHumanDrivenBasePosture } from "../prepareHumanDrivenBasePosture";
import { prepareReadPreparedRotation } from "../../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../prepared-track-sampling/prepareReadPreparedVector";
import type { Action } from "./Action";
import { rootSources } from "./rootSources";
import { refuse } from "./refuse";

export function prepareSpan(
  action: Action,
  track: IAutoMovieMotionHumanPreparedProp,
): IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan {
  const { offset }: Action = action;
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
    } catch {
      refuse(
        track,
        `the live course's root "${entity}" is not a performer`,
        "use an earlier placed performer's root or a fixed world frame",
      );
    }
  }
  const live:
    | ((t: number) => IAutoMovieRigidTransform)
    | undefined =
    input !== undefined && roots !== undefined && (!own || base !== undefined)
      ? prepareHumanFrame(action.context, input.target)(base).at
      : undefined;
  if (
    (input !== undefined || track.input !== undefined) &&
    fixed === undefined &&
    live === undefined
  )
    refuse(
      track,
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
  const start: number = Math.max(action.entryTime, offset + track.start);
  const end: number = offset + track.end;
  const { transition }: Action = action;
  if (
    own &&
    transition?.offset !== undefined &&
    start < Math.min(end, action.end, transition.cut + transition.duration)
  )
    refuse(
      track,
      "the path starts while the displayed root is blending from the previous action",
      "start the root-relative path after the entry blend",
    );
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(track.position);
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  return {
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
}
