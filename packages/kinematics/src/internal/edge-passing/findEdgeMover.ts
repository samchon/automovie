import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { isOnLoose } from "../loose-running/isOnLoose";
import type { IEdgeMover } from "./IEdgeMover";

/**
 * Find the frame of a relation that goes away from the other one, or answer `null` when neither may
 * move for it.
 *
 * It is the second one, and the first only where nothing moves that. One on something loose is never
 * led, because it moves by itself.
 */
export function findEdgeMover(
  { staging, reads }: Pick<ITimed, "staging" | "reads">,
  relation: number,
): IEdgeMover | null {
  const { frames } = staging.statements[relation]!;
  const may: readonly IAutoMovieResolvedPart.IUnknown[] = reads.statements[relation]!.may;
  for (const moving of [1, 0] as const) {
    const frame: IAutoMovieResolvedFrame = frames[moving]!;
    if (isOnLoose(frame)) continue;
    const owners: readonly number[] = ownersOfFrame(frame);
    const own: IAutoMovieResolvedPart.IUnknown | undefined = may.find(
      ({ body, root, coordinates }) => owners.includes(body) && (coordinates.length > 0 || (root && !staging.bodies[body]!.fixed)),
    );
    if (own !== undefined)
      return { moving, body: own.body, last: lastOf(staging.bodies[own.body]!.rig.links, frame, own) };
  }
  return null;
}

function lastOf(
  links: ITimed["staging"]["bodies"][number]["rig"]["links"],
  frame: IAutoMovieResolvedFrame,
  own: IAutoMovieResolvedPart.IUnknown,
): IAutoMovieResolvedPart.IUnknown {
  // A frame that is made of others has no chain of its own, so all that moves it counts.
  if (frame.type !== "fixed") return own;
  for (let link: number = frame.link; link > 0; link = links[link]!.parent) {
    const { first, count } = links[link]!;
    const coordinates: Int32Array = own.coordinates.filter(
      (one) => first <= one && one < first + count,
    );
    if (coordinates.length > 0)
      return { body: own.body, root: false, coordinates };
  }
  return { body: own.body, root: true, coordinates: new Int32Array(0) };
}
