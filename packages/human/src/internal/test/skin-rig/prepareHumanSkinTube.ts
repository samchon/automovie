import { prepareHumanSkin } from "../../skin-rig/prepareHumanSkin";
import type { IHumanSkinTube } from "./IHumanSkinTube";
import { createHumanSkinTubeFace } from "./createHumanSkinTubeFace";
import { createHumanSkinTubeFrames } from "./createHumanSkinTubeFrames";
import { createHumanSkinTubeMesh } from "./createHumanSkinTubeMesh";

const tubes: Map<string, IHumanSkinTube> = new Map();

/**
 * Prepare the dense tube on the default face, with or without the contact
 * bake, once per suite.
 *
 * The preparation is deterministic and its readers only instantiate and read
 * it, so the suites that prepare these same inputs share one result.
 *
 * @param contact Whether to bake self-contact, the preparation's default.
 * @param scale Size of the person against the tube's own 1.64 metres.
 */
export function prepareHumanSkinTube(contact: boolean, scale: number = 1): IHumanSkinTube {
  const key: string = `${contact} ${scale}`;
  const cached: IHumanSkinTube | undefined = tubes.get(key);
  if (cached !== undefined) return cached;
  const progress: string[] = [];
  const tube: IHumanSkinTube = {
    skin: prepareHumanSkin(
      scaled(createHumanSkinTubeMesh(), scale),
      createHumanSkinTubeFrames(scale),
      contact
        ? {
            ...createHumanSkinTubeFace(scale),
            onContactProgress: (part: string): void => {
              progress.push(part);
            },
          }
        : { ...createHumanSkinTubeFace(scale), contact: false },
    ),
    progress,
  };
  tubes.set(key, tube);
  return tube;
}

/** The same rings on a person of another size. The stations of the chart are lengths too. */
function scaled(mesh: ReturnType<typeof createHumanSkinTubeMesh>, scale: number): typeof mesh {
  return scale === 1 ? mesh : {
    ...mesh,
    positions: Array.from(mesh.positions, (value) => scale * value),
    coordinates: Array.from(mesh.coordinates, (value, i) => i % 3 === 1 ? scale * value : value),
  };
}
