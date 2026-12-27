import { prepareRegisteredHumanSkin } from "../../skin-rig/prepareRegisteredHumanSkin";
import type { IHumanSkinTube } from "./IHumanSkinTube";
import { createHumanTubeConstruction } from "./createHumanTubeConstruction";

const tubes: Map<string, IHumanSkinTube> = new Map();

/**
 * Bind the small registered body of {@link createHumanTubeConstruction} as the
 * program binds a person, with or without the contact bake, once per suite.
 *
 * The preparation is deterministic and its readers only instantiate and read
 * it, so the suites that prepare these same inputs share one result.
 *
 * @param contact Whether to bake self-contact, the preparation's default.
 * @param scale Size of the person against the tube's own 1.64 metres.
 */
export function bindHumanTube(contact: boolean, scale: number = 1): IHumanSkinTube {
  const key: string = `${contact} ${scale}`;
  const cached: IHumanSkinTube | undefined = tubes.get(key);
  if (cached !== undefined) return cached;
  const progress: string[] = [];
  const tube: IHumanSkinTube = {
    skin: prepareRegisteredHumanSkin(createHumanTubeConstruction(scale, {
      contact,
      onContactProgress: (part: string): void => {
        progress.push(part);
      },
    }), "tube").prepared,
    progress,
  };
  tubes.set(key, tube);
  return tube;
}
