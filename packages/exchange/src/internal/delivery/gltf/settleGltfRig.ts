import type {
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { levelGltfTransform } from "./levelGltfTransform";

const STILL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * The one tree of links that a rig states.
 *
 * The first link of a name and the first joint to a link stand. The root is the first link that
 * no joint leads to. Any other link without a joint, with a missing parent or with one below
 * itself hangs from the root, and a rotation without a direction turns nothing.
 *
 * @param tell Receives the name of each link that is changed.
 */
export function settleGltfRig(
  skin: IAutoMovieSkinRig,
  tell: (link: string, reason: string) => void,
): IAutoMovieSkinRig {
  const links: Map<string, IAutoMovieRigLink> = new Map();
  for (const link of skin.rig.links) {
    if (links.has(link.id))
      tell(link.id, "Another link has the same name. The first one is written.");
    else links.set(link.id, link);
  }
  const joints: Map<string, IAutoMovieRigJoint> = new Map();
  for (const joint of skin.rig.joints ?? []) {
    const { id, child } = joint;
    if (!links.has(child))
      tell(child, `The joint "${id}" leads to this link, which is missing. It is left out.`);
    else if (joints.has(child))
      tell(child, `The joint "${id}" leads to it as well. The first joint is written.`);
    else joints.set(child, { ...joint, frame: direct(joint.frame, child) });
  }

  const names: string[] = [...links.keys()];
  const free: string | undefined = names.find((name) => !joints.has(name));
  const root: string | undefined = free ?? names[0];
  if (root !== undefined && free === undefined) {
    tell(
      root,
      "Every link hangs from another one. This one is written as the root.",
    );
    joints.delete(root);
  }
  const rooted: Set<string> = new Set(root === undefined ? [] : [root]);
  for (const name of names) {
    const branch: Set<string> = new Set();
    let id: string = name;
    while (!rooted.has(id)) {
      branch.add(id);
      const joint: IAutoMovieRigJoint | undefined = joints.get(id);
      if (joint && links.has(joint.parent) && !branch.has(joint.parent)) {
        id = joint.parent;
        continue;
      }
      tell(id, `${fault(joint)} It hangs from the root.`);
      joints.set(
        id,
        joint
          ? { ...joint, parent: root! }
          : {
              id,
              parent: root!,
              child: id,
              frame: STILL,
              motion: { type: "axes", axes: [] },
            },
      );
      break;
    }
    for (const id of branch) rooted.add(id);
  }
  return {
    ...skin,
    root: direct(skin.root, root ?? skin.rig.id),
    rig: {
      ...skin.rig,
      links: [...links.values()],
      joints: [...joints.values()],
    },
  };

  function fault(joint: IAutoMovieRigJoint | undefined): string {
    if (joint === undefined) return "No joint leads to it.";
    return links.has(joint.parent)
      ? `Its parent "${joint.parent}" hangs below it.`
      : `Its parent "${joint.parent}" is missing.`;
  }

  function direct(
    frame: IAutoMovieRigidTransform,
    link: string,
  ): IAutoMovieRigidTransform {
    const { position, rotation } = frame;
    const scale = { x: 1, y: 1, z: 1 };
    if (levelGltfTransform({ translation: position, rotation, scale }))
      return frame;
    tell(
      link,
      "Its rotation at rest has no direction. The link is written unturned.",
    );
    return { position, rotation: STILL.rotation };
  }
}
