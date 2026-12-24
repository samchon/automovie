import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { humanEyelidPortBand } from "../head/eyelid-port/humanEyelidPortBand";
import type { IPrepareHumanSkinOptions } from "../skin-rig/IPrepareHumanSkinOptions";
import { splitHumanOpeningRim } from "../skin-rig/splitHumanOpeningRim";
import { traceHumanOpeningRim } from "../skin-rig/traceHumanOpeningRim";
import type { IHumanLidBoundaries } from "./IHumanLidBoundaries";

/**
 * Recover the posterior edges of the lids.
 *
 * On a skin with a tarsal shelf, a triangle joining a pocket edge to the
 * eyelid port identifies the common boundary, independent of the four skin
 * weights kept at either corner. Without a shelf the boundary is the rim of
 * the pocket. Split that cycle at its canthi, the lateral extrema in the
 * seated head. Both paths run towards +Z.
 *
 * @param mesh Realized skin and owner charts before weight truncation.
 * @param stations Generated lids keep both sides on one chart. Its contact
 *   station separates the two regions even after unused vertices disappear.
 * @param notes Takes an entry for each eye whose rim gives no two paths. Its
 *   paths are absent then.
 * @returns The posterior paths and the strip's fixed boundary for the face.
 */
export function deriveHumanLidMargins(
  mesh: {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly coordinates: ArrayLike<number>;
    readonly owners: readonly string[];
  },
  stations?: IPrepareHumanSkinOptions["lidMargins"],
  notes: IAutoMovieConstructionDiagnostic[] = [],
): IHumanLidBoundaries {
  const { indices, coordinates, positions } = mesh;
  const kind: number[] = mesh.owners.map((owner: string): number =>
    owner === "eye.pocket" || owner === "eye.pocket.mirror"
      ? 1
      : owner === humanEyelidPortBand("eye.pocket") ||
          owner === humanEyelidPortBand("eye.pocket.mirror")
        ? 2
        : 0,
  );
  const paths: Map<number, [number[], number[]]> = new Map();
  const influence: Map<number, number> = new Map();
  const boundaries: IHumanLidBoundaries = { margins: paths, influence };
  const limits = new Map<number, number>();
  for (const [name, { posterior: station }] of Object.entries(stations ?? {})) {
    const owner: number = mesh.owners.indexOf(name);
    if (owner < 0 || station <= 0)
      throw new Error("Invalid eyelid margin chart");
    limits.set(owner, station);
  }
  const charted: boolean = kind.includes(2) || limits.size !== 0;
  if (!charted && !kind.includes(1)) return boundaries;
  const links: Map<number, number[]> = charted
    ? new Map()
    : traceHumanOpeningRim(indices, (v) => kind[coordinates[3 * v]!] === 1);
  function connect(a: number, b: number): void {
    const neighbours: number[] = links.get(a) ?? [];
    neighbours.push(b);
    links.set(a, neighbours);
  }
  function type(v: number): number {
    const owner: number = coordinates[3 * v]!;
    const limit: number | undefined = limits.get(owner);
    return limit === undefined
      ? kind[owner]!
      : coordinates[3 * v + 1]! >= limit
        ? 1
        : 2;
  }
  // The rim of a pocket cut from the skin is the margin itself.
  if (!charted) for (const v of links.keys()) influence.set(v, 1);
  else for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    const first: number = type(a);
    const second: number = type(b);
    const third: number = type(c);
    if (first !== 2 && second !== 2 && third !== 2) continue;
    // Include the skin-side edge, stored in the host chart. These vertices
    // are fixed data for the harmonic solve, even at zero lid coverage.
    influence.set(a, 1);
    influence.set(b, 1);
    influence.set(c, 1);
    if (first === 1 && second === 1) {
      connect(a, b);
      connect(b, a);
    } else if (second === 1 && third === 1) {
      connect(b, c);
      connect(c, b);
    } else if (third === 1 && first === 1) {
      connect(c, a);
      connect(a, c);
    }
  }
  if (limits.size !== 0 && stations !== undefined) {
    // The continuous chart includes the orbital skin above and below
    // the moving shelf. Return expression control to it by meridian
    // length, matching the decrease in blink rotation. A fully masked
    // outer ring pins the brow against the descending forehead.
    for (const v of influence.keys()) {
      const owner = mesh.owners[coordinates[3 * v]!]!;
      const edge = stations[owner]?.anterior;
      influence.set(
        v,
        edge === undefined ? 0 : Math.min(1, coordinates[3 * v + 1]! / edge),
      );
    }
  }
  for (const sign of [-1, 1]) {
    const cycle: number[] = [...links.keys()].filter((v: number): boolean =>
      Math.sign(positions[3 * v + 2]!) === sign,
    );
    const split: [number[], number[]] | null = cycle.length === 0
      ? null
      : splitHumanOpeningRim(positions, links, cycle);
    if (split) paths.set(sign, split);
    else if (cycle.length || limits.size > 1) notes.push({
      node: sign > 0 ? "eye.right" : "eye.left",
      contract: "the edges of the lids form one loop",
      detail: `The rim of the ${sign > 0 ? "right" : "left"} eye with its ${cycle.length} vertices is no single closed loop, so its lids have no edges to follow.`,
    });
  }
  return boundaries;
}
