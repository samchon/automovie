import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBearing as Bearing,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { prepareHoldApproach } from "../human-goals/prepareHoldApproach";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import { bodySurface } from "./bodySurface";
import type { ICouple } from "./ICouple";
import type { IPosedBody } from "./IPosedBody";
import { posedArm } from "./posedArm";

/** Hold a wrist where it waits on the bearer's own body while no borne body is staged. */
export function waitingHand(
  rig: IRig, { row }: ICouple.IBearer, side: AutoMovieHumanSide, { region, offset }: Bearing.ICouplePlace,
  { from, start, end, to }: Pick<ICouple, "from" | "start" | "end" | "to">,
): IGoalTrack {
  const way = prepareHoldApproach(from, start, end, to);
  const carrier = rig.sites.get(region);
  return {
    performer: row.performer, action: row.action, limb: `${side}Arm`, start: from, end: to, keys: [start, end],
    terms: ({ filmSecond }) => carrier && from <= filmSecond && filmSecond <= to
      ? { free: [], span: null, on: { performer: row.performer, bone: carrier.bone } } : null,
    at({ filmSecond }, actor) {
      if (filmSecond < from || filmSecond > to) return { success: true, value: null };
      const body: IPosedBody | null = actor.bones ? { rig, root: actor.root, bones: actor.bones } : null;
      const on = body && bodySurface(body, region);
      const arm = body && posedArm(body, side);
      const wrist = actor.bones?.[Index[`${side}Hand`]];
      const elbow = actor.bones?.[Index[`${side}LowerArm`]];
      if (!on || !arm || !wrist || !elbow) return motionFailure("motion.bearPerson", "reference", region,
        "a measured region and arm", "The waiting hand has no place.", [row.action, side]);
      const ahead: Vector = Q.rotateVector(actor.root.rotation, {
        x: side === "left" ? offset.out : -offset.out, y: offset.up, z: offset.forward,
      });
      const world = Rigid.preparePoint(actor.root);
      const rest = { position: world(wrist.worldPosition), rotation: Q.multiply(actor.root.rotation, wrist.worldRotation) };
      const { position } = way(filmSecond).place(rest, { position: V.addScaled(on.position, ahead, arm.length), rotation: rest.rotation });
      return { success: true, value: { point: position, bend: world(elbow.worldPosition), reach: "along" } };
    },
  };
}
