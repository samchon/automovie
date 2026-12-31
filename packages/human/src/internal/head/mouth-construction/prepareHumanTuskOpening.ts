import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanTusk,
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
} from "@automovie/interface";

import type { IHumanSurface } from "../../profile-loft/IHumanSurface";
import type { IHumanMouth } from "../../profile-loft/face/IHumanMouth";
import { resolveHumanRim } from "../../skin-net/resolveHumanRim";

/**
 * Part both walls once. Share the larger displacement where requests
 * overlap, so their order cannot affect the result. At each lateral and
 * depth station, the linear falloff has positive final slope since every
 * displacement is strictly smaller than the breadth of its support.
 */
export function prepareHumanTuskOpening(
  mouth: IHumanMouth,
  { positions, parts, owners, net, pairedLipMargins }: Pick<
    IHumanSurface, "positions" | "parts" | "owners" | "net" | "pairedLipMargins"
  >,
  skin: { mesh: IAutoMovieMesh; owners: string[][] },
  requests: readonly { tusk: IAutoMovieHumanTusk; hits: readonly IAutoMovieMeshCrossing[] }[],
  rejected?: (tusk: IAutoMovieHumanTusk, reason: string) => void,
): ReadonlySet<IAutoMovieHumanTusk> {
  const openings: IOpening[] = [];
  const parted = new Set<IAutoMovieHumanTusk>();
  for (const { tusk, hits } of requests) {
    if (tusk.opening !== "part") continue;
    const span = contactSpan(mouth, skin, hits);
    if (span) {
      openings.push(span);
      parted.add(tusk);
    }
  }
  if (!parted.size) return parted;
  // The seal may have exactly the same height on both walls. Resolve
  // their material sides before moving any row, including refined ones.
  const walls = new Map<number, number>();
  const unavailable = (reason: string): ReadonlySet<IAutoMovieHumanTusk> => {
    for (const tusk of parted) rejected?.(tusk, reason);
    return new Set<IAutoMovieHumanTusk>();
  };
  if (net && (pairedLipMargins || net.rims.lip || net.rims.slit)) for (const name of ["lip", "slit"]) {
    if (!net.rims[name] && !parts.includes(name === "lip" ? "lips" : "lipSlit")) continue;
    const rim = resolveHumanRim(net, name, owners.length);
    if (!rim) return unavailable(`Missing or ambiguous ${name} paths.`);
    for (const [line, sign] of [[rim.upper, 1], [rim.lower, -1]] as const)
      for (const [i, v] of line.entries()) {
        const direction = i === 0 || i === line.length - 1 ? 0 : sign;
        if (walls.has(v) && walls.get(v) !== direction)
          return unavailable(`Conflicting wall directions at ${name} row ${v}.`);
        walls.set(v, direction);
      }
  }
  const { half, breadth, lap, slit } = mouth;
  const { from, to } = slit.open;
  const low = Math.min(...openings.map(({ left }) => left)) - lap;
  const high = Math.max(...openings.map(({ right }) => right)) + lap;
  for (let i = 0; i < positions.length; i += 3) {
    const z = 1000 * positions[i + 2]!;
    if (z <= low || z >= high || Math.abs(z) >= half) continue;
    const part = parts[owners[i / 3]!]!;
    if (part !== "lips" && part !== "lipSlit") continue;
    const side = Math.abs(z) / half;
    const off = 1000 * positions[i + 1]! - mouth.middle(side);
    if (Math.abs(off) >= breadth) continue;
    const direction = walls.get(i / 3) ?? Math.sign(off);
    if (!direction) continue;
    let gap = 0;
    for (const { left, right, upper, lower } of openings) {
      const span = 1 - Math.max(
        0, (left - z) / Math.min(lap, half + left), (z - right) / Math.min(lap, half - right),
      );
      if (span > 0)
        gap =
          Math.max(gap, (direction > 0 ? upper : lower) * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, span));
    }
    if (gap === 0) continue;
    const behind = (mouth.contact(side)[1] -
      1000 * positions[i]!) /
      slit.behind(side);
    if (behind >= to) continue;
    const depth = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (to - behind) / (to - from));
    positions[i +
      1]! +=
      direction * gap * (1 -
      Math.abs(off) / breadth) * depth / 1000;
  }
  return parted;
}

/** Extents of the crossing in millimetres, rightward from the midline and away from the seam. */
interface IOpening {
  readonly left: number;
  readonly right: number;
  readonly upper: number;
  readonly lower: number;
}

/**
 * Read the affected lip triangles, including crossings along a long edge
 * whose endpoints both lie outside the lip. The triangles provide the
 * entire local span to clear, even on a coarse drawing.
 */
function contactSpan(
  mouth: IHumanMouth,
  skin: { mesh: IAutoMovieMesh; owners: string[][] },
  hits: readonly IAutoMovieMeshCrossing[],
): IOpening | undefined {
  const { positions, indices } = skin.mesh;
  if (!indices) return undefined;
  let left = Infinity;
  let right = -Infinity;
  let lower = -Infinity;
  let upper = -Infinity;
  const read = new Set<number>();
  for (const { triangle } of hits) {
    const owners = skin.owners[triangle]!;
    if (!owners.includes("lips") && !owners.includes("lipSlit")) continue;
    for (let j = 0; j < 3; ++j) {
      const vertex = indices[3 * triangle + j]!;
      if (read.has(vertex)) continue;
      read.add(vertex);
      const z = 1000 * positions[3 * vertex + 2]!;
      if (Math.abs(z) >= mouth.half) return undefined;
      const off = 1000 * positions[3 * vertex +
        1]! -
        mouth.middle(Math.abs(z) / mouth.half);
      left = Math.min(left, z);
      right = Math.max(right, z);
      upper = Math.max(upper, off);
      lower = Math.max(lower, -off);
    }
  }
  // A crossing through one wall alone is not a passage between the lips.
  // Moving a wall through its whole support would fold or flatten the skin.
  if (upper <= 0 || lower <= 0 || Math.max(upper, lower) >= mouth.breadth)
    return undefined;
  return { left, right, upper, lower };
}
