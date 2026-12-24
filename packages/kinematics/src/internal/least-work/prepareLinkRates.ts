import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IFrameRates } from "./IFrameRates";
import type { IFrameWay } from "./IFrameWay";
import { carryRates } from "./carryRates";
import { carryingFrame } from "./carryingFrame";
import { partedOver } from "./partedOver";
import { piecesDuring } from "./piecesDuring";

/**
 * Prepare the bounds of the links of bodies in the world over one interval, or what is
 * missing for them.
 *
 * Links that one link carries go on from its bounds, so each link is bounded once however
 * many are asked.
 */
export function prepareLinkRates(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
): (node: IFrameWay.INode) => IFrameRates | string {
  const bodies: Map<number, { readonly own: IAutoMovieResolvedPieces | undefined; readonly links: (IFrameRates | string | undefined)[] }> = new Map();
  return read;

  function read(node: IFrameWay.INode): IFrameRates | string {
    let known = bodies.get(node.body);
    if (!known)
      bodies.set(node.body, known = { own: piecesDuring(pieces, node.body, interval), links: [] });
    return (known.links[node.link] ??= bound(node, known.own));
  }

  function bound(
    { body, link }: IFrameWay.INode,
    own: IAutoMovieResolvedPieces | undefined,
  ): IFrameRates | string {
    let before: IFrameWay.INode | null = null;
    const isOff: boolean = partedOver(own, interval).some(
      (one) => one.link === link,
    );
    if (link > 0 && !isOff)
      before = { body, link: staging.bodies[body]!.rig.links[link]!.parent };
    else if (!isOff && own !== undefined && own.holder >= 0) {
      const held = carryingFrame(staging, own.holder, body);
      if (held === null)
        return `Relation ${own.holder} names no link that carries ${staging.bodies[body]!.id}.`;
      if (held.body >= 0) before = { body: held.body, link: held.link };
    }
    const rates: IFrameRates | string = before === null
      ? { place: new Float64Array(5), turn: Float64Array.of(1, 0, 0, 0, 0) }
      : read(before);
    return typeof rates === "string"
      ? rates
      : carryRates(staging, own, interval, rates, { body, link }, null);
  }
}
