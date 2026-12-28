import { writePlainBytes } from "../internal/plain-content/writePlainBytes";
import type { ITargetShare } from "../internal/rig-pose/ITargetShare";
import { listTargetShares } from "../internal/rig-pose/listTargetShares";
import { DRAWN_SIZE_SHARE } from "../internal/skin-keys/DRAWN_SIZE_SHARE";
import type { IModelSkin } from "../internal/skin-keys/IModelSkin";
import type { IModelSkins } from "../internal/skin-keys/IModelSkins";
import type { ISolvedSkin } from "../internal/skin-keys/ISolvedSkin";
import { SKIN_TURN_STEPS } from "../internal/skin-keys/SKIN_TURN_STEPS";
import { addSkinScaleTargets } from "../internal/skin-keys/addSkinScaleTargets";
import { dressModelSkins } from "../internal/skin-keys/dressModelSkins";
import { prepareModelSkins } from "../internal/skin-keys/prepareModelSkins";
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
  export const prepareModel: typeof prepareModelSkins = prepareModelSkins;

  /** Add the garments that a model wears to its skins, so that each pose settles them on the skin. */
  export const dressModel: typeof dressModelSkins = dressModelSkins;

  /** Give a skinned part the targets by which the outputs of its model scale it. */
  export const addScaleTargets: typeof addSkinScaleTargets = addSkinScaleTargets;

  /** Name the target that scales a skinned part along one axis. */
  export const scaleTarget: typeof skinScaleTarget = skinScaleTarget;

  /** List what each channel of a rig adds to the morph targets of a mesh. */
  export const listShares: typeof listTargetShares = listTargetShares;

  /** Prepare how far a surface lies from the line between two others. */
  export const prepareMiss: typeof prepareSkinKeyMiss = prepareSkinKeyMiss;

  /** Write plain data to the bytes that a digest of it reads. */
  export const describe: typeof writePlainBytes = writePlainBytes;

  /** The skins of one model. */
  export type IModel = IModelSkins;

  /** One of them. */
  export type ISkin = IModelSkin;

  /** What one channel adds to a morph target. */
  export type IShare = ITargetShare;

  /** What one pose did to the rest surface, before it is rounded for a track. */
  export type ISurface = ISolvedSkin;
}
