import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
} from "@automovie/interface";

import type { IHeld } from "./IHeld";
import type { IHeldGroup } from "./IHeldGroup";
import type { IHeldMember } from "./IHeldMember";
import type { IObstacle } from "./IObstacle";

/**
 * Resolve each named part to its actual shapes independently of AABB order.
 */
export function bindContacts(
  scene: readonly IObstacle[],
  contacts: readonly IAutoMovieMotionHumanBodyFitTypes.IExteriorContact[],
): IHeld {
  const groups: IHeld["groups"] = [];
  const members: IHeld["members"] = [];
  for (const declared of contacts) {
    const names: AutoMovieHumanoidBone[] = (
      typeof declared.bone === "string" ? [declared.bone] : declared.bone
    ).filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    if (
      groups.some(
        (other: IHeldGroup): boolean =>
          other.subject === declared.subject &&
          other.part === declared.part &&
          other.bones.length === names.length &&
          [...names].every((bone) => other.bones.includes(bone)),
      )
    )
      continue;
    const matching: IObstacle[] = scene.filter(
      (obstacle: IObstacle): boolean =>
        obstacle.subject === declared.subject &&
        obstacle.part === declared.part,
    );
    if (matching.length === 0)
      throw new Error(
        `Exterior contact part ${declared.subject}.${declared.part} has no collider`,
      );
    const group: number = groups.length;
    groups.push({
      subject: declared.subject,
      part: declared.part,
      bones: names,
    });
    for (const bone of names)
      for (const obstacle of matching) {
        const member: IHeldMember | undefined = members.find(
          (known: IHeldMember): boolean =>
            known.bone === bone && known.obstacle === obstacle,
        );
        if (member === undefined)
          members.push({ bone, groups: [group], obstacle });
        else member.groups.push(group);
      }
  }
  return { groups, members };
}
