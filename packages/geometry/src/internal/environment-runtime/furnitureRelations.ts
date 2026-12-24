import type {
  IAutoMovieEnvironmentFurnishing, IAutoMovieEnvironmentPiece, IAutoMovieEnvironmentRelation,
} from "@automovie/interface";
import { EnvironmentFault } from "./EnvironmentFault";

export function furnitureRelations(entry: string, body: IAutoMovieEnvironmentFurnishing): Map<string, IAutoMovieEnvironmentRelation> {
  const errors: EnvironmentFault[] = [];
  const field: string[] = ["entries", entry, "content"];
  const relations = new Map<string, IAutoMovieEnvironmentRelation>();
  const known = new Set((body.pieces ?? []).map(({ id }) => id));
  if (body.room.type === "size") for (const axis of ["width", "depth"] as const)
    if (body.room[axis] <= 0) fail(["room", axis], "A room needs positive " + axis);
  for (const piece of body.pieces ?? []) {
    const { id } = piece;
    if (relations.has(id)) fail(["pieces", id], "Duplicate piece");
    const path: string[] = ["pieces", id, "relation"];
    const rel = body.overrides?.[id] ?? piece.relation;
    if ("piece" in rel && !known.has(rel.piece)) fail([...path, "piece"], "Name another piece of this furnishing");
    if ("elevation" in rel && (rel.elevation ?? 0) < 0) fail([...path, "elevation"], "Negative elevation");
    if ((rel.type === "next" || rel.type === "beside") && (rel.gap ?? 0) < (rel.minimumGap ?? -Infinity))
      fail([...path, "gap"], "Gap below the specified minimum");
    if (rel.type === "wall" && (rel.gap ?? 0) < 0) fail([...path, "gap"], "Negative wall gap");
    relations.set(id, rel);
    clear(piece, ["pieces", id]);
  }
  const rows = new Set<string>();
  for (const row of body.rows ?? []) {
    const path = ["rows", row.id];
    if (rows.has(row.id) || relations.has(row.id)) fail(path, "Duplicate row or piece");
    rows.add(row.id);
    if (!Number.isSafeInteger(row.count) || row.count <= 0 || row.count > 0xffffffff)
      fail([...path, "count"], "A row needs a positive whole count");
    if (row.aisle <= 0) fail([...path, "aisle"], "A row needs a positive aisle");
    if (!row.pieces.length || new Set(row.pieces.map((p) => p.id)).size !== row.pieces.length ||
      (row.lead && !row.pieces.some((p) => p.id === row.lead))) fail(path, "Invalid group members");
    for (const piece of row.pieces) {
      if (!["at", "on", "beside"].includes(piece.relation.type)) fail(path, "Use a group-local relation");
      clear(piece, [...path, "pieces", piece.id]);
    }
  }
  if (errors.length) throw new AggregateError(errors);
  return relations;

  function clear(piece: IAutoMovieEnvironmentPiece, path: string[]): void {
    const used = new Set<string>();
    for (const c of piece.clear ?? []) {
      const key = [...path, "clear", c.name];
      if (used.has(c.name)) fail(key, "Duplicate clearance");
      used.add(c.name);
      if (c.depth <= 0) fail([...key, "depth"], "Expected positive clearance");
      if ((c.width !== undefined && c.minimumWidth !== undefined) || (c.width ?? c.minimumWidth ?? Infinity) <= 0)
        fail([...key, "width"], "Specify one positive width");
    }
  }
  function fail(path: string[], reason: string): void {
    errors.push(new EnvironmentFault([...field, ...path], reason));
  }
}
