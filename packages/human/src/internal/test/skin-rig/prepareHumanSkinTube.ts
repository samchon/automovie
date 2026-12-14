import { prepareHumanSkin } from "../../skin-rig/prepareHumanSkin";
import type { IHumanSkinTube } from "./IHumanSkinTube";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "./createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "./createHumanSkinTubeMesh";

const tubes: Map<boolean, IHumanSkinTube> = new Map();

/**
 * Prepare the dense tube on the default face, with or without the contact
 * bake, once per test worker.
 *
 * The preparation is deterministic and its readers only instantiate and read
 * it, so the suites that prepare these same inputs share one result.
 *
 * @param contact Whether to bake self-contact, the preparation's default.
 */
export function prepareHumanSkinTube(contact: boolean): IHumanSkinTube {
  const cached: IHumanSkinTube | undefined = tubes.get(contact);
  if (cached !== undefined) return cached;
  const progress: string[] = [];
  const tube: IHumanSkinTube = {
    skin: prepareHumanSkin(
      createHumanSkinTubeMesh(),
      createHumanSkinTubeFrames(),
      contact
        ? {
            ...createHumanSkinTubeFace(),
            onContactProgress: (part: string): void => {
              progress.push(part);
            },
          }
        : { ...createHumanSkinTubeFace(), contact: false },
    ),
    progress,
  };
  tubes.set(contact, tube);
  return tube;
}
