import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootOffsetBody } from "../foot-support/IHumanFootOffsetBody";
import { prepareHumanFootOffsetArticulated } from "../foot-support/prepareHumanFootOffsetArticulated";
import type { HumanFootOffsetPreparePoint } from "./HumanFootOffsetPreparePoint";

/**
 * Read a sole point in ankle-local metres with its actual toe articulation.
 * Parameter body: The canonical body owning rest joints and sole sockets.
 * Parameter side: The foot.
 * Parameter point: The sole socket, or the metatarsophalangeal joint itself.
 * Returns: The reader of the ankle-local offset from the toe flexion in degrees,
 * positive lifting the toes; zero when absent. A foot-owned socket keeps its
 * borrowed point, while articulated/joint offsets are fresh.
 */
export function prepareHumanFootOffset(
  body: IHumanFootOffsetBody,
  side: AutoMovieHumanSide,
  point: HumanFootOffsetPreparePoint,
): (toes?: number) => IAutoMovieVector3 {
  const index: number = AutoMovieEngineBoneIndex[`${side}Foot`];
  const foot: IAutoMovieVector3 = body.rest[index]!;
  if (point === "mtp") {
    const joint: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      body.rest[AutoMovieEngineBoneIndex[`${side}Toes`]]!,
      foot,
    );
    return (): IAutoMovieVector3 => ({ ...joint });
  }
  const socket: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.sockets[`${point}${side === "left" ? "Left" : "Right"}`];
  const owner: number = AutoMovieEngineBoneIndex[socket.bone];
  const local: IAutoMovieVector3 = socket.point;
  if (owner === index) return (): IAutoMovieVector3 => local;
  const read: ReturnType<typeof prepareHumanFootOffsetArticulated> = prepareHumanFootOffsetArticulated(
    AutoMovieEngineVector3.subtract(body.rest[owner]!, foot),
    local,
  );
  return (toes: number = 0): IAutoMovieVector3 => read(toes);
}
