import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { listSolids } from "../motion-measuring/listSolids";

/**
 * The links whose places a frame needs because it is laid onto their solids.
 *
 * Without the place of such a link the line of the frame passes by it. Only a `projected` frame has any.
 *
 * @returns Pairs of a body and one of its links, each once.
 */
export function landingLinks(
  frame: IAutoMovieResolvedFrame,
  bodies: readonly Pick<AutoMovieKinematicsFrameReading.IBody, "rig">[],
): readonly (readonly [body: number, link: number])[] {
  if (frame.type !== "derived" || frame.rule.type !== "projected") return [];
  return Array.from(frame.bodies).flatMap((body) =>
    [...new Set(listSolids(bodies[body]!.rig).map(({ link }) => link))].map(
      (link) => [body, link] as const,
    ),
  );
}
