import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
  IAutoMovieJoint,
  IAutoMovieMotionSlot,
  IAutoMovieSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import { relativeRigidTransform } from "./relativeRigidTransform";
import { slotOf } from "./slotOf";

/** A joint at rest in its model's space, the link of its parts. */
export interface ILoweredJoint {
  /** The joint's id, which its link takes. */
  readonly id: string;

  /** The affordance kind, or `ball`. */
  readonly kind: IAutoMovieAffordance["kind"] | "ball";

  /** The joint that carries it; the root link when absent. */
  readonly rides?: string | undefined;

  /** Its frame. */
  readonly frame: IAutoMovieTransform;

  /** How it moves. */
  readonly joint: IAutoMovieJoint;
}

/** The links of joints and the sites and slots on them. */
export interface ILoweredContacts {
  /** One link for each joint, each after the link that carries it. */
  readonly bones: IAutoMovieArticulatedRig.IBone[];

  /** Every affordance on the link that moves it. */
  readonly sites: IAutoMovieSite[];

  /** The sites another may occupy. */
  readonly slots: IAutoMovieMotionSlot.ISlot[];
}

/**
 * Hang a model's joints and contacts on a root link, every frame in the link
 * that carries it.
 *
 * A joint hangs on the joint it rides, as a body of MuJoCo `da8449a12f` hangs on
 * the body that encloses it (`src/engine/engine_core_smooth.c`,
 * `mj_kinematics1`). A pedal's plate stays level while its crank carries it
 * round, so a link that follows the crank backwards stands between the two. The
 * turns cancel as MuJoCo's joint equality with the coefficient -1 states them.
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
    let parent: string = carrier?.id ?? root.link;
    let base: IAutoMovieTransform = carrier?.frame ?? root.frame;
    if (joint.kind === "pedal" && carrier?.kind === "crank") {
      const level: IAutoMovieTransform = {
        ...joint.frame,
        rotation: carrier.frame.rotation,
      };
      const bone: string = `${joint.id}#level`;
      bones.push({
        bone,
        parent,
        rest: relativeRigidTransform(base, level),
        joint: {
          type: "continuous",
          axis: { x: 0, y: 1, z: 0 },
          coupling: { type: "ratio", leader: carrier.id, ratio: -1 },
        },
      });
      parent = bone;
      base = level;
    }
    bones.push({
      bone: joint.id,
      parent,
      rest: relativeRigidTransform(base, joint.frame),
      joint: joint.joint,
    });
  }
  for (const joint of joints) hang(joint);

  const sites: IAutoMovieSite[] = [];
  const slots: IAutoMovieMotionSlot.ISlot[] = [];
  for (const [affordance, rides] of contacts) {
    // A site may have the name of a ball joint, which is no affordance.
    const link: string =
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
