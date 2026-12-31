import type { IAutoMovieClipContact, IAutoMovieClipMap, IAutoMovieQuaternion } from "@automovie/interface";

import type { IWalk } from "./IWalk";

/**
 * The map from a walker to a rig that stands on straight legs in the compared pose.
 *
 * @param root Root link of the rig.
 * @param height Height of that link in the compared pose, metres.
 * @param name Links of the rig for a leg, from its first joint, and the end of the leg.
 * @param when Spans of the contacts. Absent, they are found.
 */
export function mapWalk(
  walk: IWalk,
  root: string,
  height: number,
  name: (leg: string) => { readonly links: readonly string[]; readonly end: string },
  when: IAutoMovieClipContact["when"] = { type: "found", speed: 0.05, distance: 0.005, gap: 0.02, least: 0.1 },
): IAutoMovieClipMap {
  const names = walk.legs.map(({ id }) => name(id));
  const still: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  return {
    place: { in: { type: "world" }, turn: still, root: { position: { x: 0, y: height, z: 0 }, rotation: still } },
    pairs: [
      { from: "carrier", to: root, align: "attitude" },
      ...walk.legs.flatMap(({ id }, i) => names[i]!.links.map((to, index) => ({
        from: `${id}-${["upper", "lower", "foot"][index]!}`, to, align: "attitude" as const,
      }))),
    ],
    chains: [], slides: [], channels: [], ends: [],
    contacts: walk.legs.map((leg, i) => ({
      id: `${leg.id}-stands`,
      point: {
        link: leg.sole ? `${leg.id}-foot` : `${leg.id}-lower`,
        at: { position: leg.sole ?? { x: 0, y: -leg.lower, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
      },
      chain: names[i]!.end, carrier: "carrier",
      support: { link: null, at: { position: { x: 0, y: 0, z: 0 }, rotation: still } },
      stands: { position: { x: 0, y: 0, z: 0 }, rotation: still },
      a: { type: "body", body: "ground", frame: "top" }, meet: "surfaces",
      hold: { x: { type: "rested" }, z: { type: "rested" }, turnX: { type: "open" }, turnY: { type: "rested" }, turnZ: { type: "open" } },
      when,
    })),
    scale: null, pace: null,
  };
}
