import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/**
 * Split the mesh into one piece per group name.
 *
 * Vertices shared by two groups are duplicated, each copy keeping the
 * normal computed on the whole mesh, so the pieces render without a
 * shading seam where they meet.
 *
 * @param context Mesh with groups.
 * @param normals Unit normals of the whole mesh, from {@link normals}.
 * @param coordinates Loft coordinates of the whole mesh, three per vertex.
 */
export function humanLoftMeshSplit(
  context: IAutoMovieHumanLoftMesh.IContext,
  normals: readonly number[],
  coordinates: readonly number[],
): IAutoMovieHumanLoftMesh.IPiece[] {
  const pieces: Map<
    string,
    ISplitPiecesEntry
  > = new Map();

  context.groups.forEach(
    (g: { name: string; start: number }, k: number): void => {
      const end: number =
        context.groups[k + 1]?.start ?? context.indices.length;

      let entry:
        | ISplitEntry
        | undefined = pieces.get(g.name);
      if (entry === undefined) {
        entry = {
          piece: {
            name: g.name,
            positions: [],
            normals: [],
            indices: [],
            coordinates: [],
          },
          remap: new Map(),
        };
        pieces.set(g.name, entry);
      }

      // Copy each referenced vertex once per piece and reindex.
      for (let t: number = g.start; t < end; t++) {
        const v: number = context.indices[t]!;
        let local: number | undefined = entry.remap.get(v);
        if (local === undefined) {
          local = entry.piece.positions.length / 3;
          entry.remap.set(v, local);
          entry.piece.positions.push(
            context.positions[3 * v]!,
            context.positions[3 * v + 1]!,
            context.positions[3 * v + 2]!,
          );
          entry.piece.normals.push(
            normals[3 * v]!,
            normals[3 * v + 1]!,
            normals[3 * v + 2]!,
          );
          entry.piece.coordinates.push(
            coordinates[3 * v] ?? Infinity,
            coordinates[3 * v + 1] ?? Infinity,
            coordinates[3 * v + 2] ?? Infinity,
          );
        }
        entry.piece.indices.push(local);
      }
    },
  );
  return [...pieces.values()].map(
    (e: {
      piece: IAutoMovieHumanLoftMesh.IPiece;
      remap: Map<number, number>;
    }): IAutoMovieHumanLoftMesh.IPiece => e.piece,
  );
}

interface ISplitPiecesEntry {
  piece: IAutoMovieHumanLoftMesh.IPiece;
  remap: Map<number, number>;
}

interface ISplitEntry {
  piece: IAutoMovieHumanLoftMesh.IPiece;
  remap: Map<number, number>;
}
