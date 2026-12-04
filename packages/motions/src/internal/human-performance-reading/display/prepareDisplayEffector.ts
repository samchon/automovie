import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuditGround,
} from "../../../audit/internal/AutoMovieMotionHumanAuditGround";
import { contactWindowSocket } from "../../../law/internal/contactWindowSocket";
import { prepareHumanGroundClearance } from "../../../law/internal/prepareHumanGroundClearance";
import { prepareHumanGroundFrame } from "../../../law/internal/prepareHumanGroundFrame";
import type { ContactPoint } from "./ContactPoint";
import type { IPersonDemand } from "./IPersonDemand";
import { prepareDisplaySurface } from "./prepareDisplaySurface";
import { unavailable } from "../unavailable";

/** Prepare the geometry read for the performer's side of a contact. */
export function prepareDisplayEffector(
  owner: IPersonDemand,
  contact: IAutoMovieMotionHumanPreparedContact,
): (bones: IAutoMovieResolvedBones) => ContactPoint {
  const { body }: IAutoMovieMotionHumanPerformer = owner.person.performer;
  if (contact.region !== undefined)
    return prepareDisplaySurface(owner, body.surfaces.regions[contact.region]);
  switch (contact.part) {
    case "leftFoot":
    case "rightFoot": {
      const side: AutoMovieHumanSide =
        contact.part === "leftFoot" ? "left" : "right";
      const suffix = side === "left" ? "Left" : "Right";
      const socket = contactWindowSocket(contact.socket);
      const required: readonly AutoMovieHumanoidBone[] =
        socket?.type === "point"
          ? [contact.part]
          : (["heel", "ball", "toe"] as const).map(
              (name) => body.surfaces.sockets[`${name}${suffix}`].bone,
            );
      const slots: number[] = required.map(
        (bone) => AutoMovieEngineBoneIndex[bone],
      );
      if (slots.some((slot) => body.rest[slot] === undefined))
        return (): ContactPoint => unavailable("unsupportedGeometry");
      owner.world.push(...required);
      const support = contact.support;
      const clearance: ReturnType<typeof prepareHumanGroundClearance> | undefined =
        support.kind !== "ground" || support.frame === undefined
          ? undefined
          : prepareHumanGroundClearance(prepareHumanGroundFrame(support));
      const held = AutoMovieMotionHumanAuditGround.prepareHeld(
        body,
        side,
        contact.socket,
        clearance,
      );
      return (bones): ContactPoint =>
        slots.some((slot) => bones[slot] === undefined)
          ? unavailable("unsupportedGeometry")
          : { geometry: { type: "point", point: held(bones).point } };
    }
    case "leftHand":
    case "rightHand": {
      const side: AutoMovieHumanSide =
        contact.part === "leftHand" ? "left" : "right";
      const suffix = side === "left" ? "Left" : "Right";
      const site =
        contact.kind === "grip"
          ? "grip"
          : contact.kind === "strike"
            ? "fist"
            : "palm";
      return prepareDisplaySurface(
        owner,
        body.surfaces.sockets[`${site}${suffix}`],
      );
    }
    case "seat":
      return prepareDisplaySurface(owner, body.surfaces.regions.seat);
    case "back":
    case "chest":
    case "head":
    case "leftUpperArm":
    case "rightUpperArm":
    case "leftLowerArm":
    case "rightLowerArm":
    case "leftUpperLeg":
    case "rightUpperLeg":
    case "leftLowerLeg":
    case "rightLowerLeg":
      return (): ContactPoint => unavailable("unsupportedGeometry");
  }
}
