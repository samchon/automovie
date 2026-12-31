import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { standingFrame } from "../least-work/standingFrame";
import type { IBoundChain } from "../staged-motion/IBoundChain";
import { takeRelationSide } from "./takeRelationSide";

/**
 * List the bodies from the world to one link, each with the links on the way and its curves over a stretch.
 *
 * It is `null` where a body on the way has no place all along the stretch, or where a frame that moves by a
 * rule holds one.
 */
export function listBoundChain(
  staging: IAutoMovieResolvedStaging,
  placement: (body: number, second: number) => IAutoMovieResolvedPieces | undefined,
  target: { readonly body: number; readonly link: number },
  stretch: IAutoMovieMotionInterval,
): readonly IBoundChain[] | null {
  const chain: IBoundChain[] = [];
  const seen = new Set<number>();
  let body = target.body;
  let link = target.link;
  while (body >= 0) {
    if (link < 0 || seen.has(body)) return null;
    seen.add(body);
    const own = placement(body, stretch.start);
    if (!own || own.interval.end < stretch.end) return null;
    let { place, attitude } = own;
    if (!place || !attitude) {
      // A keyed joint on a fixed body need not repeat its root curves.
      // Use the same world placement as poseBody and keep the joint curves.
      if (own.holder >= 0 || place || attitude) return null;
      const fixed = standingFrame(staging, {
        type: "fixed", body, link: 0, site: -1,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      });
      if (!fixed) return null;
      const { position: p, rotation: q } = fixed;
      place = standCurve("place", [p.x, p.y, p.z], stretch);
      attitude = standCurve("attitude", [q.x, q.y, q.z, q.w], stretch);
    }
    const rig = staging.bodies[body]!.rig;
    const links: number[] = [];
    let detached = false;
    for (let at = link; at >= 0; at = rig.links[at]!.parent) {
      links.push(at);
      if (own.parted?.some((one) => one.link === at)) {
        detached = true;
        break;
      }
    }
    let carrier = -1;
    let parent = -1;
    if (!detached && own.holder >= 0)
      for (const frame of staging.statements[own.holder]!.frames.slice(0, 2)) {
        const held = takeRelationSide(staging, frame);
        if (!held.success) return null;
        if (held.value.slides || held.value.body === body) continue;
        carrier = held.value.body;
        parent = held.value.link;
        break;
      }
    chain.push({
      rig,
      links: links.reverse(),
      curves: {
        body, interval: own.interval, holder: own.holder, place, attitude,
        coordinates: own.coordinates, ...(own.parted && { parted: own.parted }), carrier, link: parent,
        // A bound on a root alone needs no values of the joints.
        get still() { return own.still; },
      },
    });
    body = carrier;
    link = parent;
  }
  return chain.reverse();
}
