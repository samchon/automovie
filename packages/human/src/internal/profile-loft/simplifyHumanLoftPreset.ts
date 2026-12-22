import { AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLoftPart } from "./IHumanLoftPart";
import type { IHumanLoftPreset } from "./IHumanLoftPreset";
import type { IHumanProfile } from "./IHumanProfile";
import { frameHumanLoftPart } from "./frameHumanLoftPart";
import { placeHumanLoftPart } from "./placeHumanLoftPart";

/**
 * Deviation of a reduced sketch in cells of its part. A chord across a cell
 * leaves an arc with a radius of two cells by a sixteenth of a cell, so the
 * removed points stay within what the mesh shows of its tightest curves.
 */
const DEVIATION: number = 1 / 16;

/** Surfaces closer than half a cell of the finer one are one skin to the mesh that is cut from them. */
const SAME_SKIN: number = 1 / 2;

/**
 * Redraw a preset with the fewest sketches and points that hold its curves.
 *
 * Every part first gives up the sketches at its ends that the other parts
 * cover, so a joint is drawn once and the union makes the join. The sketches
 * and points at the turns of the body stay. Knot removal drops every other one
 * that the curves do not need, and the ones that stay settle on the skin.
 */
export function simplifyHumanLoftPreset(
  { parts, joints, assembly }: Pick<IHumanLoftPreset, "parts" | "joints" | "assembly">,
  /** Deviation of a reduced sketch in cells of its part. A wider one leaves fewer points. */
  deviation: number = DEVIATION,
): Record<string, IHumanLoftPart> {
  const own: Record<string, IHumanLoftPart> = { ...parts };
  const added: string[] = listAdded(assembly).filter((name) => parts[name]);
  const read = (name: string): IRead =>
    AutoMovieGeometryLoftAssembly.prepareDistance(placeHumanLoftPart(own[name]!, joints));
  const reads: Map<string, IRead> = new Map(added.map((name) => [name, read(name)]));
  // The finest parts go first: a digit gives way to the hand, and a limb to the trunk.
  for (const name of [...added].reverse()) {
    const part: IHumanLoftPart = own[name]!;
    if (part.symmetric || !part.ends) continue;
    const { rows } = placeHumanLoftPart(part, joints);
    const covered: boolean[] = rows.map((row) => row.every((point) => added.some((other) =>
      other !== name && reads.get(other)!(point) < SAME_SKIN * Math.min(part.detail, parts[other]!.detail))));
    // The last covered sketch at an end stays and carries the part into its neighbour.
    const first: number = Math.max(0, covered.indexOf(false) - 1);
    const last: number = Math.min(rows.length, covered.lastIndexOf(false) + 2);
    if (covered.every(Boolean) || last - first === rows.length) continue;
    own[name] = { ...part, profiles: part.profiles.slice(first, last) };
    reads.set(name, read(name));
  }
  return Object.fromEntries(Object.entries(own).map(([name, part]) => [name, reduce(part, joints, deviation)]));
}

type IRead = ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareDistance>;

/** Parts that add skin. Nails lie on their digits and share no skin with them. */
function listAdded(node: IHumanLoftPreset.INode): string[] {
  if (typeof node === "string") return node.endsWith("Nail") ? [] : [node];
  if (node.type === "pair") return listAdded(node.child);
  return (node.type === "difference" ? node.children.slice(0, 1) : node.children).flatMap(listAdded);
}

function reduce(part: IHumanLoftPart, joints: IHumanLoftPreset["joints"], deviation: number): IHumanLoftPart {
  const { profiles, symmetric, corners = [], detail } = part;
  const kept: ReturnType<typeof AutoMovieGeometryLoftAssembly.reduce> = AutoMovieGeometryLoftAssembly.reduce(
    placeHumanLoftPart(part, joints), deviation * detail, {
      mirror: symmetric === "around" ? "points" : symmetric === "along" ? "rows" : undefined,
      // The border of the lips on the midline is a landmark.
      pinned: profiles[0]!.vermilion,
      // A turn of the body counts where the mesh shows it.
      prominence: SAME_SKIN * detail,
    });
  // The placed sketches of a part that is reflected along its path begin with the reflected ones.
  const before: number = symmetric === "along" ? profiles.length - 1 : 0;
  const round: number[] = kept.points.filter((j) => j < profiles[0]!.points.length);
  const frame: ReturnType<typeof frameHumanLoftPart> = frameHumanLoftPart(part, joints);
  const raised: boolean = profiles.some(({ points }) => points.some((point) => point.length > 2));
  return {
    ...part,
    ...(corners.length > 0 && { corners: corners.map((corner) => round.indexOf(corner)) }),
    profiles: kept.rows.flatMap((r, k): IHumanProfile[] => {
      if (r < before) return [];
      const { plane, points, vermilion } = profiles[r - before]!;
      const { origin, side, front, along } = frame.sketch(plane);
      return [{
        plane,
        points: round.map((_, j): IHumanProfile.IPoint => {
          const from: AutoMovieVector3Tuple = V.sub(kept.places[k]![j]!, origin);
          const [s, f] = [V.dot(from, side), V.dot(from, front)];
          // A sketch that was drawn flat stays flat.
          return raised ? [s, f, V.dot(from, along)] : [s, f];
        }),
        ...(vermilion && { vermilion: [renumber(points, round, vermilion[0]), renumber(points, round, vermilion[1])] }),
      }];
    }),
  };
}

/** Number among the kept points of a place on a sketch, by the way along the sketch. */
function renumber(points: readonly IHumanProfile.IPoint[], round: readonly number[], place: number): number {
  const after: number = round.findIndex((j) => j > place);
  const way = (to: number): number => {
    let sum: number = 0;
    for (let j = round[after - 1]!; j < to; ++j) {
      const [a, b] = [points[j]!, points[j + 1]!];
      sum += Math.min(1, to - j) * Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    return sum;
  };
  return after - 1 + Math.round(100 * way(place) / way(round[after]!)) / 100;
}
