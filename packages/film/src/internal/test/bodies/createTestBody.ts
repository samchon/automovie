import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieVector3 } from "@automovie/interface";

import type { ITestBody } from "./ITestBody";
import type { ITestJoint } from "./ITestJoint";

/**
 * Build a test body from its joints, each parent before its children.
 *
 * @param limbs The runs of joints the author of the body reads off its tree.
 */
export function createTestBody(
  id: string,
  joints: readonly ITestJoint[],
  limbs: ITestBody["limbs"],
): ITestBody {
  const slots: Map<string, AutoMovieHumanoidBone> = new Map(joints.map(({ name, slot }) => [name, slot]));
  function slot(name: string): AutoMovieHumanoidBone {
    const found: AutoMovieHumanoidBone | undefined = slots.get(name);
    if (found === undefined) throw new Error(`The body "${id}" has no joint "${name}".`);
    return found;
  }

  const rest: Record<string, IAutoMovieVector3> = {};
  for (const { name, parent, at: [x, y, z] } of joints) {
    const base: IAutoMovieVector3 = parent === null ? { x: 0, y: 0, z: 0 } : rest[parent]!;
    rest[name] = { x: base.x + x, y: base.y + y, z: base.z + z };
  }

  return {
    id, slot, rest, limbs,
    skeleton: () => ({
      id,
      bones: joints.map(({ name, parent, at: [x, y, z], constraint }): IAutoMovieBone => ({
        bone: slot(name),
        parent: parent === null ? null : slot(parent),
        rest: {
          translation: { x, y, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        constraint,
        // A person keeps the axes a human's joints have by default. Another
        // body turns flexion about X, abduction about Z and twist about Y.
        ...(slot(name) === name ? {} : {
          axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } },
        }),
      })),
    }),
  };
}
