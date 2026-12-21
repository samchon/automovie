import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanTrunkFeatureProfileBump } from "../trunk/trunk-feature-profile/humanTrunkFeatureProfileBump";
import type { IHumanCage } from "./IHumanCage";
import type { IHumanCageSurface } from "./IHumanCageSurface";
import type { IHumanCageVertex } from "./IHumanCageVertex";
import { bridgeHumanCage } from "./bridgeHumanCage";
import { capHumanCage } from "./capHumanCage";
import { loftHumanCage } from "./loftHumanCage";

/**
 * The footprint describes a relief on the rib cage. Its superior and
 * inferior contacts can extend well beyond the opening in the control
 * lattice. Apply the same dome to the surrounding wall and the inset
 * rings in one chart so the footprint never doubles back through it.
 */
export function loftHumanCageChest(
  cage: IHumanCage,
  trunk: Pick<IHumanCageSurface, "at">,
  source: Pick<IHumanCageSurface, "at" | "site" | "end">,
  rim: number[],
  ribs: number[][],
): void {
  const foot = source.site("footprint");
  const tip = source.at(source.end, 0);
  const [x, y, z] = tip.point;
  const side = Math.sign(z);
  const top = source.at(foot, 0).point[1] - y;
  const bottom = y - source.at(foot, Math.PI).point[1];
  const a = source.at(foot, Math.PI / 2).point[2] - z;
  const b = source.at(foot, 3 * Math.PI / 2).point[2] - z;
  const left = Math.max(a, b);
  const right = -Math.min(a, b);
  if (!(top > 0 && bottom > 0 && left > 0 && right > 0 && side))
    throw new RangeError("Invalid chest footprint.");

  // Locate the axis of the dome on the anterior half of the trunk.
  let lo = 0;
  let hi = Math.PI / 2;
  if (side * trunk.at(y, side * hi).point[2] <= Math.abs(z))
    throw new RangeError("Bust point lies outside the chest wall.");
  while (hi - lo > Number.EPSILON * Math.PI) {
    const mid = (lo + hi) / 2;
    if (side * trunk.at(y, side * mid).point[2] < Math.abs(z)) lo = mid;
    else hi = mid;
  }
  const centre = side * (lo + hi) / 2;
  const height = x - trunk.at(y, centre).point[0];
  function raise(point: AutoMovieVector3Tuple): void {
    const dy = point[1] - y;
    const dz = point[2] - z;
    const radius = Math.hypot(dy / (dy > 0 ? top : bottom), dz / (dz > 0 ? left : right));
    point[0] += height * humanTrunkFeatureProfileBump(radius);
  }
  for (const row of ribs)
    for (const id of row) {
      if (id < 0) continue;
      const vertex = cage.vertices[id]!;
      if (side * vertex.point[2] > 0 && Math.cos(vertex.phase) > 0) raise(vertex.point);
    }

  // Contract in the material chart. The pole reduction in capHumanCage
  // divides a squared radial distance, so its half rings keep their pitch.
  function at(station: number, phase: number): IHumanCageVertex {
    const u = phase * rim.length / (2 * Math.PI);
    const edge = cage.vertices[rim[Math.round(u) % rim.length]!]!;
    const r = Math.sqrt((source.end - station) / (source.end - foot));
    const delta = edge.phase - centre;
    const point = trunk.at(y + r * (edge.station - y),
      centre + r * Math.atan2(Math.sin(delta), Math.cos(delta))).point;
    raise(point);
    return { point, station, phase, owner: tip.owner };
  }
  const stations = Array.from({ length: 8 }, (_, i) => {
    const r = (8 - i) / 9;
    return source.end - (source.end - foot) * r * r;
  });
  const rings = loftHumanCage(cage, stations, rim.length, at);
  bridgeHumanCage(cage, rim, rings[0]!, true);
  capHumanCage(cage, rings.at(-1)!, tip, at);
}
