import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
  IAutoMovieMotionSlot,
  IAutoMovieSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ILoweredContacts } from "./ILoweredContacts";
import type { ILoweredJoint } from "./ILoweredJoint";
import { relativeRigidTransform } from "./relativeRigidTransform";
import { slotOf } from "./slotOf";

/**
 * Hang a model's joints and contacts on a root link, every frame in the link
 * that carries it.
 *
 * A joint hangs on the joint it rides, as a body of MuJoCo `da8449a12f` hangs on
 * the body that encloses it (`src/engine/engine_core_smooth.c`,
 * `mj_kinematics1`). What stays level while its carrier turns, such as the plate
 * of a pedal, rides a joint that the model declares to follow that carrier at -1.
 *
 * @param root The root link and its frame in the model.
 * @param contacts The affordances, each with the joint that carries it when it is
 *   no joint itself.
 */
export function lowerContacts(
  root: { readonly link: string; readonly frame: IAutoMovieTransform },
  joints: readonly ILoweredJoint[],
  contacts: readonly (readonly [IAutoMovieAffordance, string | undefined])[],
): ILoweredContacts {
  const known: Map<string, ILoweredJoint> = new Map(
    joints.map((joint: ILoweredJoint): [string, ILoweredJoint] => [
      joint.id,
      joint,
    ]),
  );
  const bones: IAutoMovieArticulatedRig.IBone[] = [];
  const hung: Set<string> = new Set();
  function hang(joint: ILoweredJoint): void {
    if (hung.has(joint.id)) return;
    hung.add(joint.id);
    const carrier: ILoweredJoint | undefined =
      joint.rides === undefined ? undefined : known.get(joint.rides);
    if (carrier !== undefined) hang(carrier);
    bones.push({
      bone: joint.id,
      parent: carrier?.id ?? root.link,
      rest: relativeRigidTransform(carrier?.frame ?? root.frame, joint.frame),
      joint: joint.joint,
    });
  }
  for (const joint of joints) hang(joint);

  const sites: IAutoMovieSite[] = [];
  const slots: IAutoMovieMotionSlot.ISlot[] = [];
  for (const [affordance, rides] of contacts) {
    // A site may have the name of a ball joint, which is no affordance.
    const link: string =
      affordance.kind !== undefined &&
      known.get(affordance.id)?.kind === affordance.kind
        ? affordance.id
        : (rides ?? root.link);
    sites.push({
      id: affordance.id,
      link,
      affordance: {
        ...affordance,
        frame: relativeRigidTransform(
          known.get(link)?.frame ?? root.frame,
          affordance.frame,
        ),
      },
    });
    const slot: IAutoMovieMotionSlot.ISlot | null = slotOf(affordance);
    if (slot !== null) slots.push(slot);
  }
  return { bones, sites, slots };
}
