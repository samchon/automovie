import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowSocketSelection,
  IAutoMovieMotionHumanFoot,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { contactWindowSocket } from "../../law/internal/contactWindowSocket";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import type { IHumanAuditHeldSole } from "./IHumanAuditHeldSole";

/** Read the declared or lowest sole point, with heel preferred on ties. */
export function prepareHumanAuditHeldSole(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  declared: IAutoMovieMotionHumanContactWindow.Socket | undefined,
  height: (point: IAutoMovieVector3) => number = worldHeight,
): (
  bones: IAutoMovieResolvedBones,
) => IHumanAuditHeldSole {
  const sockets: ReturnType<typeof prepareHumanFootSockets> =
    prepareHumanFootSockets(body, side);
  const selection:
    | IAutoMovieMotionHumanContactWindowSocketSelection
    | undefined = contactWindowSocket(declared);
  if (selection?.type === "point") {
    const ankle: number =
      side === "left"
        ? AutoMovieEngineBoneIndex.leftFoot
        : AutoMovieEngineBoneIndex.rightFoot;
    const { point }: typeof selection = selection;
    return (
      bones: IAutoMovieResolvedBones,
    ): IHumanAuditHeldSole => {
      const foot: IAutoMovieResolvedBone = bones[ankle]!;
      return {
        key: "contact",
        point: AutoMovieEngineVector3.add(
          foot.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(foot.worldRotation, point),
        ),
      };
    };
  }
  if (selection !== undefined) {
    const { name }: typeof selection = selection;
    // The sole's sockets are listed heel, ball and toe.
    const place: number = name === "heel" ? 0 : name === "ball" ? 1 : 2;
    return (bones: IAutoMovieResolvedBones): IHumanAuditHeldSole => ({
      key: name,
      point: sockets(bones)[place]!.point,
    });
  }
  return (
    bones: IAutoMovieResolvedBones,
  ): IHumanAuditHeldSole => {
    const sole: IAutoMovieMotionHumanFoot.ISocket[] = sockets(bones);
    let contact: IAutoMovieMotionHumanFoot.ISocket = sole[0]!;
    let lowest: number = height(contact.point);
    for (const socket of sole.values()) {
      const y: number = height(socket.point);
      if (y < lowest - 1e-6) {
        contact = socket;
        lowest = y;
      }
    }
    return { key: contact.socket, point: contact.point };
  };
}

/** Use the world plane when no support frame is given. */
function worldHeight(point: IAutoMovieVector3): number {
  return point.y;
}
