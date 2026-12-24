import type {
  AutoMovieHumanoidBone,
  IAutoMovieClip,
  IAutoMovieJointAxes,
  IAutoMovieMotion,
  IAutoMovieMotionKeyTolerance,
  IAutoMovieNode,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { blendVector as _blendVector } from "../internal/animation-channels/blendVector";
import { motionToClip as _motionToClip } from "../internal/keyframes/motion-clip/motionToClip";
import { indexNodeChildren as _indexNodeChildren } from "../internal/scene-graph/indexNodeChildren";
import { admitSceneOperation } from "../internal/scene-graph/resolve/admitSceneOperation";
import { applyChannelLimit as _applyChannelLimit } from "../internal/scene-graph/resolve/applyChannelLimit";
import { applyIterativeIK as _applyIterativeIK } from "../internal/scene-graph/resolve/applyIterativeIK";
import { bindProfile as _bindProfile } from "../internal/scene-graph/resolve/bindProfile";
import { composeScene as _composeScene } from "../internal/scene-graph/resolve/composeScene";
import { lowerSkeletonNodes as _lowerSkeletonNodes } from "../internal/scene-graph/resolve/lowerSkeletonNodes";
import { orderValueDrivers as _orderValueDrivers } from "../internal/scene-graph/resolve/orderValueDrivers";
import { prepareResolveWorldDrivers as _prepareResolveWorldDrivers } from "../internal/scene-graph/resolve/prepareResolveWorldDrivers";
import { prepareScene as _prepareScene } from "../internal/scene-graph/resolve/prepareScene";
import { profileSemanticKeys as _profileSemanticKeys } from "../internal/scene-graph/resolve/profileSemanticKeys";
import { readLocal as _readLocal } from "../internal/scene-graph/resolve/readLocal";
import { readWorld as _readWorld } from "../internal/scene-graph/resolve/readWorld";
import { recompose as _recompose } from "../internal/scene-graph/resolve/recompose";
import { resolveDrivers as _resolveDrivers } from "../internal/scene-graph/resolve/resolveDrivers";
import { resolveFrame } from "../internal/scene-graph/resolve/resolveFrame";
import { sceneToNodes as _sceneToNodes } from "../internal/scene-graph/resolve/sceneToNodes";
import { validateInfluence as _validateInfluence } from "../internal/scene-graph/resolve/validateInfluence";

/** Lower rigs and motion to node tracks and evaluate staged scene transforms. */
export namespace AutoMovieKinematicsScene {
  /** The rig and clinical inputs for a sampled node clip. */
  export interface IBake {
    motion: IAutoMovieMotion;
    skeleton: IAutoMovieSkeleton;
    jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
    restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
    /** Samples per second, default 24. */
    sampleRate?: number;
    /** Bound the error at the bake samples while preserving branch times. */
    tolerance?: IAutoMovieMotionKeyTolerance;
    nodePrefix?: string;
  }

  /** The baked tracks and their matching node hierarchy. */
  export interface IBaked {
    clip: IAutoMovieClip;
    nodes: IAutoMovieNode[];
  }

  export const bake = admitSceneOperation(_motionToClip);
  export const compose = admitSceneOperation(_composeScene);
  export const lower = admitSceneOperation(_sceneToNodes);
  export const drivers = admitSceneOperation(_resolveDrivers);
  export const applyChannelLimit = admitSceneOperation(_applyChannelLimit);
  export const bindProfile = admitSceneOperation(_bindProfile);
  export const applyIterativeIK = admitSceneOperation(_applyIterativeIK);
  export const readLocal = admitSceneOperation(_readLocal);
  export const readWorld = admitSceneOperation(_readWorld);
  export const recompose = admitSceneOperation(_recompose);
  export const validateInfluence = admitSceneOperation(_validateInfluence);
  export const orderValueDrivers = admitSceneOperation(_orderValueDrivers);
  export const profileSemanticKeys = admitSceneOperation(_profileSemanticKeys);
  export const lowerSkeletonNodes = _lowerSkeletonNodes;
  export const indexNodeChildren = _indexNodeChildren;
  export const blendVector = _blendVector;
  export const prepare = _prepareScene;
  /** Resolve once, retaining the original descriptors for deferred drivers. */
  export const resolve = admitSceneOperation(resolveFrame);

  /** Prepare driver selection once and admit each supplied world independently. */
  export function prepareWorldDrivers(
    ...args: Parameters<typeof _prepareResolveWorldDrivers>
  ) {
    return admitSceneOperation(_prepareResolveWorldDrivers(...args));
  }
}
