import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isFixedWorldFrameTarget } from "../reference-frames/isFixedWorldFrameTarget";
import {
  prepareExternalHumanFrame,
} from "../reference-frames/prepareExternalHumanFrame";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { uprightHumanPropFrame } from "../partner-exchange/uprightHumanPropFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  findHumanProp,
} from "../action-placement";
import { prepareHumanDrivenBasePosture } from "./prepareHumanDrivenBasePosture";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { refuseHumanMissing } from "../human-performance-reading/refuseHumanMissing";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Bind an action's prop tracks before preparing the body's live inputs. */
export function placeHumanDrivenProps(
  self: Pick<IHumanPerformanceState, "props" | "index">,
  action: Action,
  previous?: readonly IAutoMovieMotionHumanPreparedTrack[],
): void {
  const writes: IPropWrites[] = [];
  for (const track of action.motion.tracks) {
    if (track.type !== "prop") continue;
    const state: State | undefined = findHumanProp(self, track.prop);
    if (state === undefined)
      throw refuseHumanMissing(
        "prop",
        track.prop,
        self.props.map(({ prop }): string => prop.subject),
        `props.${track.prop}.track`,
      );
    if (
      state.prop.fixed ||
      state.prop.soft !== undefined ||
      state.prop.motion !== undefined
    )
      refuse(
        track,
        "the prop is fixed, soft or driven by its own motion",
        "name a movable rigid prop with no independent motion callback",
      );
    if (track.weight !== undefined || track.mask !== undefined)
      refuse(
        track,
        "the prop's root path blends with another owner",
        "supply an unweighted root path",
      );
    const span: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan = prepareSpan(
      action,
      track,
    );
    const same: IPropWrites | undefined = writes.find(
      (write: IPropWrites): boolean => write.state === state,
    );
    if (same === undefined) writes.push({ state, spans: [span] });
    else same.spans.push(span);
  }
  for (const { state, spans } of writes) state.driven?.replace(action, spans);
  for (const track of previous ?? []) {
    if (
      track.type !== "prop" ||
      writes.some(({ state }): boolean => state.prop.subject === track.prop)
    )
      continue;
    findHumanProp(self, track.prop)?.driven?.replace(action, []);
  }
}

type State = IAutoMovieMotionHumanPerformanceState.IPropState;

type Action = Pick<
  IAutoMovieMotionHumanSegment,
  "context" | "motion" | "offset" | "entryTime" | "end" | "transition"
>;

interface IPropWrites {
  state: State;
  spans: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan[];
}

function prepareSpan(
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

/** Identify the only live dependencies an independent prop course can read. */
function rootSources(
  target: IAutoMovieMotionFrameTarget,
  actor: string,
): readonly string[] | undefined {
  switch (target.type) {
    case "world":
      return [];
    case "root":
      return [target.entity ?? actor];
    case "offset":
      return rootSources(target.of, actor);
    case "between": {
      const a: readonly string[] | undefined = rootSources(target.a, actor);
      const b: readonly string[] | undefined = rootSources(target.b, actor);
      return a === undefined || b === undefined
        ? undefined
        : [...a, ...b, ...(target.axes === "root" ? [actor] : [])];
    }
    case "aimed":
    case "held":
    case "link":
    case "mirror":
    case "place":
    case "ring":
    case "segment":
    case "site":
    case "surface":
    case "surfacePatch":
    case "turn":
    case "worn":
      return undefined;
  }
}

function refuse(
  track: IAutoMovieMotionHumanPreparedProp,
  reason: string,
  fix: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `props.${track.prop}.track`,
    value: track.prop,
    reason,
    fix,
  });
}
