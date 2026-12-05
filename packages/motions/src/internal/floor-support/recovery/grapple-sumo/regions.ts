import type { AutoMovieHumanSide, AutoMovieHumanoidRegion } from "@automovie/interface";

import type { Kind as GrappleSumoKind } from "./Kind";

/**
 * The partner's regions each of the initiator's hands takes: the sides of the
 * chest for a push, the belt at the hips for a belt grip. A push is the hazu
 * grip, the thumb and index spread in a V that pushes up under the armpit
 * (hazu-oshi, the Japan Sumo Association's glossary), the hands on the
 * chest's two sides; two palms on the chest regions beside the sternum lay a
 * palm's breadth apart, 74 mm on the small body, and the two hands met.
 */
export function regions(
  kind: GrappleSumoKind,
): Readonly<Partial<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>> {
  return kind === "oshiDashi"
    ? { left: "ribsRight", right: "ribsLeft" }
    : { left: "hipRight", right: "hipLeft" };
}
