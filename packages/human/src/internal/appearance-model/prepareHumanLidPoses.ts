import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
} from "@automovie/interface";

import { listHumanLidKeys } from "../eye-rig/listHumanLidKeys";
import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import type { IHumanAttachmentKeys } from "./IHumanAttachmentKeys";
import { sampleHumanKeyPoses } from "./sampleHumanKeyPoses";

/**
 * Pose one skin at the key poses of its lids, once for all hair that meets them.
 *
 * @param skin Immutable prepared skin.
 * @returns A reader of one eye's key poses, which poses that eye on the first read.
 */
export function prepareHumanLidPoses(
  skin: IAutoMovieHumanPreparedSkin,
): (side: "left" | "right") => IHumanAttachmentKeys {
  let instance: IAutoMovieHumanSkinInstance | undefined;
  const eyes: Partial<Record<"left" | "right", IHumanAttachmentKeys>> = {};
  return (side: "left" | "right"): IHumanAttachmentKeys => {
    instance ??= createHumanSkinInstance(skin, undefined);
    const keys: IHumanAttachmentKeys = eyes[side] ??
      sampleHumanKeyPoses(instance, listHumanLidKeys(side, skin));
    eyes[side] = keys;
    return keys;
  };
}
