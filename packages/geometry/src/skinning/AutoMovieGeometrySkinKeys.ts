import { writePlainBytes } from "../internal/plain-content/writePlainBytes";
import type { ITargetShare } from "../internal/rig-pose/ITargetShare";
import { prepareTargetShares } from "../internal/rig-pose/prepareTargetShares";
import { listTargetShares } from "../internal/rig-pose/listTargetShares";
import { DRAWN_SIZE_SHARE } from "../internal/skin-keys/DRAWN_SIZE_SHARE";
import type { IModelSkin } from "../internal/skin-keys/IModelSkin";
import type { IModelSkins } from "../internal/skin-keys/IModelSkins";
import type { ISolvedSkin } from "../internal/skin-keys/ISolvedSkin";
import { SKIN_TURN_STEPS } from "../internal/skin-keys/SKIN_TURN_STEPS";
import { addSkinScaleTargets } from "../internal/skin-keys/addSkinScaleTargets";
import { dressModelSkins } from "../internal/skin-keys/dressModelSkins";
import * as prepareGarmentFitModule from "../internal/skin-keys/prepareGarmentFit";
import { prepareModelSkins } from "../internal/skin-keys/prepareModelSkins";
import * as prepareScaleTargetsModule from "../internal/skin-keys/prepareScaleTargets";
import { prepareSkinKeyMiss } from "../internal/skin-keys/prepareSkinKeyMiss";
import { skinScaleTarget } from "../internal/skin-keys/skinScaleTarget";

/**
 * The solved surfaces that a skin's motion is played from.
 *
 * A surface holds what the correctives and the contact did to the rest shape at
 * one pose.
 */
export namespace AutoMovieGeometrySkinKeys {
  /** The number that `shading` of a surface states an addition of one to a unit normal as. */
  export const TURN_STEPS: number = SKIN_TURN_STEPS;

  /** How far a drawn surface may be off without being seen, as a share of the greatest side of the body. */
  export const SIZE_SHARE: number = DRAWN_SIZE_SHARE;

  /** Prepare all skins of a model whose surface changes with the pose of its rig. */
  export function prepareModel(
    ...args: Parameters<typeof prepareModelSkins>
  ): ReturnType<typeof prepareModelSkins> {
    return prepareModelSkins(...args);
  }

  /** Add the garments that a model wears to its skins, so that each pose settles them on the skin. */
  export function dressModel(
    ...args: Parameters<typeof dressModelSkins>
  ): ReturnType<typeof dressModelSkins> {
    return dressModelSkins(...args);
  }

  /**
   * Read garment positions and the full contact report at one pose.
   *
   * Supply the model, its undressed skins and the fit. Each read returns new
   * layer buffers in fit order, xyz metres in the wearer's frame. Layers the fit
   * leaves unwritten keep their joint placement or, without a mesh, their neutral
   * placement. Check the report before using them. A missing rig, wearer mesh
   * or set of layers gives no reader. Pass an optional work observer as the
   * second argument of each read to account for pose frames, binary64 draws
   * and live scratch. The caller owns the returned binary32 layers. The reader's
   * `placementBytes` gives the retained binary64 placement size in bytes, zero
   * until the first allocation. That allocation is reserved through the update.
   */
  export function prepareGarmentFit(
    ...args: Parameters<typeof prepareGarmentFitModule.prepareGarmentFit>
  ): ReturnType<typeof prepareGarmentFitModule.prepareGarmentFit> {
    return prepareGarmentFitModule.prepareGarmentFit(...args);
  }

  /** Index scale outputs once and apply only the axes of the requested part. */
  export function prepareScaleTargets(
    ...args: Parameters<typeof prepareScaleTargetsModule.prepareScaleTargets>
  ): ReturnType<typeof prepareScaleTargetsModule.prepareScaleTargets> {
    return prepareScaleTargetsModule.prepareScaleTargets(...args);
  }

  /** Give a skinned part the targets by which the outputs of its model scale it. */
  export function addScaleTargets(
    ...args: Parameters<typeof addSkinScaleTargets>
  ): ReturnType<typeof addSkinScaleTargets> {
    return addSkinScaleTargets(...args);
  }

  /** Name the target that scales a skinned part along one axis. */
  export function scaleTarget(
    ...args: Parameters<typeof skinScaleTarget>
  ): ReturnType<typeof skinScaleTarget> {
    return skinScaleTarget(...args);
  }

  /** Resolve channel contributions using each individual mesh's target names. */
  export function prepareShares(
    ...args: Parameters<typeof prepareTargetShares>
  ): ReturnType<typeof prepareTargetShares> {
    return prepareTargetShares(...args);
  }

  /** List what each channel of a rig adds to the morph targets of a mesh. */
  export function listShares(
    ...args: Parameters<typeof listTargetShares>
  ): ReturnType<typeof listTargetShares> {
    return listTargetShares(...args);
  }

  /** Prepare how far a surface lies from the line between two others. */
  export function prepareMiss(
    ...args: Parameters<typeof prepareSkinKeyMiss>
  ): ReturnType<typeof prepareSkinKeyMiss> {
    return prepareSkinKeyMiss(...args);
  }

  /**
   * Write plain data to the bytes that a digest of it reads.
   *
   * Another name of `AutoMovieGeometryPlainContentOperations.writePlainBytes`. Both give the same bytes.
   */
  export function describe(
    ...args: Parameters<typeof writePlainBytes>
  ): ReturnType<typeof writePlainBytes> {
    return writePlainBytes(...args);
  }

  /** The skins of one model. */
  export type IModel = IModelSkins;

  /** One of them. */
  export type ISkin = IModelSkin;

  /** What one channel adds to a morph target. */
  export type IShare = ITargetShare;

  /** What one pose did to the rest surface, before it is rounded for a track. */
  export type ISurface = ISolvedSkin;
}
