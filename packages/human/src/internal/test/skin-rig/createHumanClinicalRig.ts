import type {
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { ClinicalAxis } from "../../humanoid-rom/ClinicalAxis";
import { DEFAULT_JOINT_AXES } from "../../humanoid-rom/DEFAULT_JOINT_AXES";

/**
 * State a small rig of joints that turn by their clinical angles, each hung on the hips.
 *
 * @param joints Least and greatest angle of each axis by the name of the joint, degrees.
 */
export function createHumanClinicalRig(
  joints: Readonly<Record<string, Readonly<Partial<Record<ClinicalAxis, readonly [least: number, most: number]>>>>>,
): IAutoMovieSkinRig {
  return {
    rig: {
      type: "rig",
      id: "clinical",
      links: ["hips", ...Object.keys(joints)].map((id) => ({ id, mass: null, solids: [] })),
      joints: Object.entries(joints).map(([id, ranges]) => ({
        id,
        parent: "hips",
        child: id,
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL },
        motion: {
          type: "axes",
          axes: (["flexion", "abduction", "twist"] as const).flatMap((axis): readonly IAutoMovieRigAxis[] => {
            const range = ranges[axis];
            if (range === undefined) return [];
            const [least, most] = range;
            return [{
              id: axis, motion: "turn", direction: DEFAULT_JOINT_AXES[axis],
              range: { least, most }, rest: Math.min(most, Math.max(least, 0)),
            }];
          }),
        },
      })),
    },
    root: { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL },
  };
}

const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
