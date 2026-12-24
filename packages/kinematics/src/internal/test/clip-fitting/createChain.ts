import type { IAutoMovieRig, IAutoMovieRigJointMotion } from "@automovie/interface";

/**
 * A rig of one chain that hangs straight down from its root `base`: links `part-0` on,
 * one end `chain` and its site `tip` at the lower end.
 *
 * @param lengths Metres of each link.
 * @param motion What a joint allows. Absent, every joint is a ball that turns nearly freely.
 */
export function createChain(lengths: readonly number[], motion: (joint: number) => IAutoMovieRigJointMotion = () => FREE): IAutoMovieRig {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const down = { x: 1, y: 0, z: 0, w: 0 };
  return {
    type: "rig", id: "chain", location: { file: "chain.ts", line: 1, column: 1 }, materials: [],
    links: ["base", ...lengths.map((_, index) => `part-${index}`)].map((id) => ({ id, mass: null, solids: [] })),
    joints: lengths.map((_, index) => ({
      id: `part-${index}`, parent: index ? `part-${index - 1}` : "base", child: `part-${index}`,
      frame: { position: { x: 0, y: index ? -lengths[index - 1]! : 0, z: 0 }, rotation: still },
      motion: motion(index),
    })),
    sites: [{
      id: "tip", surface: { type: "point" },
      on: { type: "link", id: `part-${lengths.length - 1}`, frame: { position: { x: 0, y: -lengths.at(-1)!, z: 0 }, rotation: down } },
    }],
    ends: [{
      id: "chain", from: "base", site: "tip",
      rest: { position: { x: 0, y: -lengths.reduce((sum, length) => sum + length, 0), z: 0 }, rotation: down },
    }],
  };
}

const FREE: IAutoMovieRigJointMotion = {
  type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 },
  x: { range: { least: -170, most: 170 }, rest: 0 },
  y: { range: { least: -170, most: 170 }, rest: 0 },
  twist: { range: { least: -170, most: 170 }, rest: 0 },
};
