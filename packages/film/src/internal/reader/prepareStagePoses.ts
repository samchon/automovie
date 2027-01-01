import type {
  AutoMovieCompilerSide,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieFilmView,
} from "@automovie/interface";

import type { IStagedScene } from "../staged/IStagedScene";
import type { IStages } from "../staged/IStages";
import type { IPosedStageResult } from "./IPosedStageResult";
import { resolveTimedSpanAt } from "./resolveTimedSpanAt";

/**
 * Apply the staged joints and released walls to the layout active on this side.
 * A retained shot binds every reachable layout before publication. Standalone
 * events bind only the layouts whose placements a visible event actually reads.
 */
export function prepareStagePoses(
  request: IAutoMovieCompilerRequest,
  stages: IStages,
  scene: IStagedScene,
  layoutAt: (second: number, side?: AutoMovieCompilerSide) => IAutoMovieFilmView["environment"],
  retained?: {
    readonly first: number;
    readonly last: number;
    readonly timedSpans: readonly IStages.ISpan[];
    readonly display: boolean;
  },
) {
  interface IPoseablePlacedBody {
    readonly bodyIndex: number;
    readonly placementId: string;
    readonly path: IAutoMovieEnvironmentAnchor["path"];
    readonly coordinates: readonly {
      readonly index: number;
      readonly jointId: string;
    }[];
  }
  const hasEnvironmentPose: boolean =
    typeof request.environment?.pose === "function" &&
    stages.pose !== undefined;
  const poseablePlacedBodies: IPoseablePlacedBody[] = [];
  const wallPickups: { id: string; from?: number }[] = [];
  if (
    hasEnvironmentPose &&
    scene.placed.size > 0
  ) {
    for (const [bodyId, placement] of scene.placed) {
      if (placement.release) {
        const pickup = scene.timedReplaces?.get(placement.id);
        wallPickups.push({ id: placement.id, ...(pickup && { from: pickup.from }) });
        continue;
      }
      const bodyIndex: number | undefined = scene.names.bodies.get(bodyId);
      if (bodyIndex === undefined) continue;
      const body = scene.motion.bodies[bodyIndex];
      const rawCoords = body?.rig?.coordinates;
      if (!rawCoords?.length) continue;
      const coordinates: { readonly index: number; readonly jointId: string }[] = [];
      for (let c: number = 0; c < rawCoords.length; ++c) {
        const coord = rawCoords[c]!;
        if (coord.motion === "channel") continue;
        coordinates.push({ index: c, jointId: coord.of });
      }
      if (coordinates.length > 0) {
        poseablePlacedBodies.push({
          bodyIndex,
          placementId: placement.id,
          path: placement.path,
          coordinates,
        });
      }
    }
  }
  const canPoseStage: boolean =
    hasEnvironmentPose &&
    (poseablePlacedBodies.length > 0 || wallPickups.length > 0);

  let lastPosed:
    | {
        readonly second: number;
        readonly side: AutoMovieCompilerSide | undefined;
        readonly result: IPosedStageResult;
      }
    | undefined;

  // A retained reader may first cross a release after its compiler has closed.
  // Prepare the reachable pairs of layout and released pieces while the play is traced.
  interface IReleaseSpan {
    readonly from: number;
    readonly result: IPosedStageResult;
  }
  const releases: IReleaseSpan[] = [];
  const readers = new Map<IAutoMovieCompiledEnvironment, IStages.PoseReader | undefined>();
  const paths = poseablePlacedBodies.map(({ path }) => path);
  function bind(layout: IAutoMovieFilmView["environment"]): void {
    if (layout && !readers.has(layout))
      readers.set(layout, stages.preparePose?.(layout, paths));
  }
  if (canPoseStage && retained) {
    const { first, last, timedSpans, display } = retained;
    if (first <= last) {
      // The opening belongs to its right limit. The terminal left limit
      // already uses the preceding span, even at a simultaneous release.
      const cuts = new Set<number>([first]);
      for (const { from } of timedSpans)
        if (from > first && from < last) cuts.add(from);
      if (poseablePlacedBodies.length) {
        // A joint can move continuously on either side of a pickup. Keep its model
        // readers for the reachable layouts, never the pose at the layout's opening.
        for (const from of cuts) bind(layoutAt(from));
      } else {
        for (const { from } of wallPickups)
          if (from !== undefined && from > first && from < last) cuts.add(from);
        for (const from of [...cuts].sort((a, b) => a - b))
          releases.push({ from, result: poseAt(from) });
      }
      if (display) for (const { result } of releases) {
        if (result.posedPlacementIds === null || !result.stage) continue;
        stages.display(result.stage);
        if (typeof request.environment.instances === "function") stages.instances(result.stage);
      }
    }
  }

  function resolvePosedStageAt(
    second: number,
    side?: AutoMovieCompilerSide,
    sampledStaged?: ReturnType<IStagedScene["read"]>,
  ): IPosedStageResult {
    return resolveTimedSpanAt(releases, second, side)?.result ?? poseAt(second, side, sampledStaged);
  }

  function poseAt(
    second: number,
    side?: AutoMovieCompilerSide,
    sampledStaged?: ReturnType<IStagedScene["read"]>,
  ): IPosedStageResult {
    if (
      sampledStaged === undefined &&
      lastPosed !== undefined &&
      Object.is(lastPosed.second, second) &&
      lastPosed.side === side
    ) {
      return lastPosed.result;
    }
    const baseStage = layoutAt(second, side);
    if (!canPoseStage || baseStage === null) {
      const result: IPosedStageResult = {
        stage: baseStage,
        posedPlacementIds: null,
      };
      lastPosed = { second, side, result };
      return result;
    }
    const released: string[] = [];
    for (const { id, from } of wallPickups)
      if (from === undefined || (side === "left" ? second > from : second >= from)) released.push(id);
    let stagedSample = sampledStaged;
    const states: IAutoMovieCompilerEnvironment.IState[] = [];
    const posedIds: Set<string> = new Set();
    for (const item of poseablePlacedBodies) {
      stagedSample ??= scene.read(second, side);
      const bodyState = stagedSample.bodies[item.bodyIndex];
      if (bodyState === undefined || bodyState.type !== "present") continue;
      const jointValues: Record<string, number[]> = Object.create(null);
      let wroteAny: boolean = false;
      for (const { index, jointId } of item.coordinates) {
        if (index >= bodyState.values.length) continue;
        const val: number = bodyState.values[index]!;
        if (!(val > -Infinity && val < Infinity)) continue;
        let bucket = jointValues[jointId];
        if (bucket === undefined) {
          bucket = [];
          Object.defineProperty(jointValues, jointId, {
            value: bucket,
            enumerable: true,
            configurable: true,
            writable: true,
          });
        }
        bucket.push(val);
        wroteAny = true;
      }
      if (wroteAny) {
        states.push({ path: item.path, state: jointValues });
        posedIds.add(item.placementId);
      }
    }
    if (!states.length && !released.length) {
      const result: IPosedStageResult = {
        stage: baseStage,
        posedPlacementIds: null,
      };
      lastPosed = { second, side, result };
      return result;
    }
    // Omit raw `at` (defaults to 0) when `states` holds the active joint values
    // at `second` so equal poses at distinct times (e.g., 0 -> 60 -> 90 -> 0)
    // share the exact retained snapshot key and cache entry (#8894).
    const input = { states, ...(released.length && { released }) };
    if (!retained && paths.length) bind(baseStage);
    const reader = readers.get(baseStage);
    const res = reader ? reader(input) : stages.pose!({ environment: baseStage, ...input });
    const result: IPosedStageResult =
      res?.value !== null && res?.value !== undefined
        ? { stage: res.value, posedPlacementIds: posedIds, pose: res }
        : { stage: baseStage, posedPlacementIds: null, ...(res && { pose: res }) };
    lastPosed = { second, side, result };
    return result;
  }

  return { canPoseStage, resolvePosedStageAt };
}
