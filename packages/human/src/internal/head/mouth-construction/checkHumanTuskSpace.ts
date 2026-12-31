import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanTusk,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanSurface } from "../../profile-loft/IHumanSurface";
import type { IHumanMouth } from "../../profile-loft/face/IHumanMouth";
import { prepareHumanTuskOpening } from "./prepareHumanTuskOpening";

/**
 * Inspect closed crowns in the rest frame, fit requested openings in the
 * supplied skin coordinates and check the achieved space before binding.
 * Crossing the median plane is allowed, so neither side can be culled by
 * its name. The root deliberately enters the gum of its own jaw.
 */
export function checkHumanTuskSpace(
  selected: readonly ICrown[],
  pieces: readonly IPiece[],
  surface: (Omit<IHumanSurface, "normals"> & { readonly mouth?: IHumanMouth }) | undefined,
  notes: IAutoMovieConstructionDiagnostic[],
): void {
  const mesh = (positions: number[], indices: number[]): IAutoMovieMesh =>
    ({ positions, indices, normals: null, uvs: null, skin: null });
  const targets = selected.map(({ tusk, crowns, start, end }) => {
    const indices = crowns.indices.slice(start, end);
    const base: number = indices[0]!;
    // Each replacement starts at its buried pole and ends at its tip.
    const last: number = indices.at(-2)!;
    const positions = crowns.positions.slice(3 * base, 3 * (last + 1));
    for (let i = 0; i < indices.length; ++i) indices[i] -= base;
    const query = AutoMovieGeometryMeshCrossingQuery.prepare(mesh(positions, indices));
    return { tusk, crowns, start, end, positions, indices, query };
  });
  let nearby = surface && surroundingSkin(surface, targets);
  const requests = surface?.mouth && nearby?.mesh.indices?.length
    ? targets.flatMap(({ tusk, query }) =>
        tusk.opening === "part"
          ? [{ tusk, hits: query.measure(nearby!.mesh) }]
          : [],
      )
    : [];
  const opened = surface?.mouth && nearby && requests.length
    ? prepareHumanTuskOpening(surface.mouth, surface, nearby, requests, (tusk, reason) => {
        notes.push({
          node: "mouth.teeth." + tusk.root,
          contract: "directed lip margins for a crown opening",
          detail: `${reason} Kept the original walls and checked the crown against them.`,
        });
      })
    : undefined;
  // Re-read the changed geometry only. If no wall could move, the first
  // witnesses remain valid and each selected crown is queried just once.
  if (opened?.size && surface) nearby = surroundingSkin(surface, targets);
  for (const { tusk, crowns, start, end, indices, query } of targets) {
    const node: string = "mouth.teeth." + tusk.root;
    const blocked: string[] = [];
    for (const piece of pieces) {
      if (piece.joint === crowns.joint && piece.name.startsWith("mouth.gum.")) {
        // Only the fan from the buried pole to the cervical ring belongs
        // inside the gum. A long crown can turn into the same jaw again.
        const hits = query.measure(mesh(piece.positions, piece.indices), {
          allPairs: true,
        });
        if (hits.some(({ other }) => indices[3 * other] !== 0))
          blocked.push(piece.name);
        continue;
      }
      const other = piece === crowns
        ? [...piece.indices.slice(0, start), ...piece.indices.slice(end)]
        : piece.indices;
      if (other.length && query.crosses(mesh(piece.positions, other)))
        blocked.push(piece.name);
    }
    const crossed = new Set<string>();
    if (nearby?.mesh.indices?.length) {
      const prior = opened?.size
        ? undefined
        : requests.find((entry) => entry.tusk === tusk);
      for (const hit of prior?.hits ?? query.measure(nearby.mesh))
        for (const owner of nearby.owners[hit.triangle]!) crossed.add(owner);
    }
    const lips: boolean = crossed.delete("lips");
    const slit: boolean = crossed.delete("lipSlit");
    if (lips || slit || (tusk.opening === "part" && !opened?.has(tusk)))
      notes.push({
        node,
        contract: tusk.opening === "part" ? "room between the lips for the crown" : "a closed lip seal",
        detail: lips || slit
          ? `The ${tusk.exposedLength} mm crown crosses the resting lip surface. The requested ${tusk.opening === "part" ? "opening" : "seal"} is obstructed.`
          : `The requested opening is absent. The resting lips remain together around the ${tusk.exposedLength} mm crown.`,
      });
    blocked.push(...crossed);
    if (blocked.length)
      notes.push({
        node,
        contract: "a clear crown at the start of jaw motion",
        detail: `Kept the ${tusk.exposedLength} mm arc. Motion starts obstructed by ${blocked.join(", ")}.`,
      });
  }
}

interface IPiece {
  readonly name: string;
  readonly joint: string;
  readonly positions: number[];
  readonly indices: number[];
}

interface ICrown {
  readonly tusk: IAutoMovieHumanTusk;
  readonly crowns: IPiece;
  /** Half-open range in the assembled row's index buffer. */
  readonly start: number;
  readonly end: number;
}

/** Extract only skin triangles in the combined bounds of the replacements. */
function surroundingSkin(
  source: Omit<IHumanSurface, "normals">,
  targets: readonly { readonly positions: number[] }[],
): { mesh: IAutoMovieMesh; owners: string[][] } {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (const target of targets)
    for (const [i, value] of target.positions.entries()) {
      const axis: number = i % 3;
      low[axis] = Math.min(low[axis]!, value);
      high[axis] = Math.max(high[axis]!, value);
    }
  const positions: number[] = [];
  const indices: number[] = [];
  const owners: string[][] = [];
  const { positions: p, indices: ids } = source;
  const remap = new Map<number, number>();
  triangles: for (let i: number = 0; i < ids.length; i += 3) {
    for (let k = 0; k < 3; ++k) {
      const a: number = p[3 * ids[i]! + k]!;
      const b: number = p[3 * ids[i + 1]! + k]!;
      const c: number = p[3 * ids[i + 2]! + k]!;
      if (Math.max(a, b, c) < low[k]! || Math.min(a, b, c) > high[k]!)
        continue triangles;
    }
    const names: string[] = [];
    for (let k = i; k < i + 3; ++k) {
      const id: number = ids[k]!;
      let vertex = remap.get(id);
      if (vertex === undefined) {
        vertex = positions.length / 3;
        positions.push(p[3 * id]!, p[3 * id + 1]!, p[3 * id + 2]!);
        remap.set(id, vertex);
      }
      indices.push(vertex);
      names.push(source.parts[source.owners[id]!]!);
    }
    owners.push(names);
  }
  return {
    mesh: { positions, indices, normals: null, uvs: null, skin: null },
    owners,
  };
}
