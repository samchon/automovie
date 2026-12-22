import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone as Bone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import type { IRig } from "../performance/retainedRigs";
import { BODY_LIMBS } from "./BODY_LIMBS";
import type { FootSole } from "./FootSole";
import type { IBodyDemand } from "./IBodyDemand";
import type { prepareBody } from "./prepareBody";
import { prepareBodyHolds } from "./prepareBodyHolds";
import { supportEdges } from "./supportEdges";

/** Prepare the reading of what an instant of the reference asks of the body. */
export function prepareBodyDemand(props: {
  readonly rig: IRig;
  readonly body: ReturnType<typeof prepareBody>;
  readonly contacts: readonly Reader.IContact[];
  readonly soles: Readonly<Record<"leftFoot" | "rightFoot", FootSole>>;
  readonly terminal: number;
}) {
  const { rig, body, contacts, soles, terminal } = props;
  const holds = prepareBodyHolds(rig, contacts, terminal);
  return function read(
    subject: Reader.ISubject,
    instant: Reader.IInstant,
    loose: (limb: AutoMovieHumanLimb) => boolean,
  ): IBodyDemand {
    const { holds: held, loose: free, touches } = holds.read(subject, instant, loose);
    const world = Rigid.prepareCompose(subject.root);
    const at = (bone: Bone, local: Vector): Vector =>
      Rigid.preparePoint(world(Rigid.bone(subject.bones![Index[bone]]!)))(local);
    const points: Vector[] = [];
    for (const contact of touches) {
      const { support, material, part } = contact;
      if (material?.patch?.length && support.kind === "ground") {
        const frame: Frame = support.frame ??
          { position: { x: 0, y: support.height ?? 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
        points.push(...material.patch.map(Rigid.preparePoint(frame)));
        continue;
      }
      if (part === "leftFoot" || part === "rightFoot") {
        // Only the part of the sole that is down bears.
        const sole: Vector[] = soles[part].map(({ bone, local }) => at(bone, local));
        const floor: number = Math.min(...sole.map(({ y }) => y));
        points.push(...sole.filter(({ y }) => y <= floor + FOOT_BEARING));
        continue;
      }
      const touch = holds.place(contact);
      if (touch) points.push(at(touch.bone, touch.local));
    }
    const pose = subject.motion?.pose;
    const judged = new Set<Bone>();
    for (const { limb, goal } of held) if (limb && goal) for (const bone of BODY_LIMBS[limb]) judged.add(bone);
    for (const limb of free) for (const bone of BODY_LIMBS[limb]) judged.add(bone);
    return {
      root: pose?.root ? world({ position: pose.root.translation, rotation: pose.root.rotation }) : subject.root,
      joints: body.admit(pose?.joints ?? []),
      holds: held, loose: free, judged,
      support: points.length ? { edges: supportEdges(points), height: Math.max(...points.map(({ y }) => y)) } : null,
      airborne: !touches.length,
    };
  };
}
