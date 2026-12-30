import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentPieceRow,
  IAutoMovieEnvironmentRelation,
} from "@automovie/interface";

import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import { prepareFurnitureMembers } from "./prepareFurnitureMembers";

/**
 * Read which pieces and rows a furnishing names and how each stands, before any is
 * measured. A statement outside its range takes the nearest admitted value, and one
 * that names nothing is left out. Both are reported.
 */
export function furnitureRelations(
  { report }: Pick<IEnvironmentBuilder, "report">, entry: string, body: IAutoMovieEnvironmentFurnishing,
): {
  pieces: IAutoMovieEnvironmentPiece[];
  rows: IAutoMovieEnvironmentPieceRow[];
  /** How each of the pieces stands, by its override where it has one. */
  relations: Map<string, IAutoMovieEnvironmentRelation>;
  overrides: Map<string, IAutoMovieEnvironmentRelation>;
} {
  const relations = new Map<string, IAutoMovieEnvironmentRelation>();
  const overrides = new Map<string, IAutoMovieEnvironmentRelation>();
  const pieces: IAutoMovieEnvironmentPiece[] = [];
  const rows: IAutoMovieEnvironmentPieceRow[] = [];
  const known = new Set((body.pieces ?? []).map(({ id }) => id));
  const membersOf = prepareFurnitureMembers(body.rows ?? []);
  if (body.room.type === "size") for (const axis of ["width", "depth"] as const)
    if (body.room[axis] <= 0)
      fail(["room", axis], "A room needs positive " + axis);
  const seen = new Set<string>();
  for (const piece of body.pieces ?? []) {
    const { id } = piece;
    if (seen.has(id)) {
      fail(["pieces", id], "Duplicate piece");
      continue;
    }
    seen.add(id);
    const declared = body.overrides && Object.hasOwn(body.overrides, id)
      ? body.overrides[id]
      : undefined;
    const override = declared && !membersOf(id).length ? declared : undefined;
    // Keep ambiguous spellings for the occurrence pass, but admit the original relation.
    if (declared && !override) overrides.set(id, declared);
    const path: string[] = override ? ["overrides", id] : ["pieces", id, "relation"];
    const rel: IAutoMovieEnvironmentRelation = override ?? piece.relation;
    if (!recognized(rel, path)) continue;
    const named: boolean = rel.type === "outline"
      ? (typeof rel.of === "string" ? [rel.of] : rel.of).every((target) => known.has(target))
      : !("piece" in rel) || known.has(rel.piece);
    if (!named)
      fail(
        [...path, rel.type === "outline" ? "of" : "piece"],
        "Name another piece of this furnishing",
      );
    const stood = admitted(rel, path);
    if (override) overrides.set(id, stood);
    if (!named) continue;
    relations.set(id, stood);
    pieces.push({ ...piece, clear: clear(piece, ["pieces", id]) });
  }
  for (const [key, rel] of Object.entries(body.overrides ?? {}))
    if (!known.has(key) && recognized(rel, ["overrides", key]))
      overrides.set(key, admitted(rel, ["overrides", key]));
  for (const row of body.rows ?? []) {
    const path = ["rows", row.id];
    if (seen.has(row.id)) {
      fail(path, "Duplicate row or piece");
      continue;
    }
    seen.add(row.id);
    const hasKeys: boolean = row.keys !== undefined;
    const hasCount: boolean = row.count !== undefined;
    let validKeys: string[] | undefined;
    let count: number | undefined;
    let validSelection: boolean = true;
    let aisle: number = row.aisle ?? 0;
    let gap: number | undefined = row.gap;
    let { lead } = row;
    if (hasKeys && hasCount) {
      fail([...path, "count"], "A row cannot state both keys and count");
      validSelection = false;
    } else if (!hasKeys && !hasCount) {
      fail([...path, "count"], "A row must state either keys or count");
      validSelection = false;
    } else if (hasKeys) {
      const seenKeys = new Set<string>();
      validKeys = [];
      for (const [i, key] of row.keys!.entries()) {
        if (!key || !key.trim() || seenKeys.has(key)) {
          fail(
            [...path, "keys", i],
            !key || !key.trim() ? "A row key cannot be blank" : `Duplicate row key "${key}"`,
          );
          continue;
        }
        seenKeys.add(key);
        validKeys.push(key);
      }
    } else {
      const rawCount: number = row.count!;
      if (!Number.isSafeInteger(rawCount) || rawCount <= 0 || rawCount > 0xffffffff) {
        fail(
          [...path, "count"],
          "A row needs a positive whole count",
          Math.abs(rawCount) < Infinity ? rawCount : undefined,
        );
        validSelection = false;
      } else {
        count = rawCount;
      }
    }
    if (row.wall !== undefined) {
      if (gap !== undefined && !(gap >= 0 && gap < Infinity)) {
        fail([...path, "gap"], "Negative or non-finite gap");
        gap = 0;
      }
      if (row.aisle !== undefined && !(aisle >= 0 && aisle < Infinity)) {
        fail([...path, "aisle"], "Negative or non-finite aisle");
        aisle = 0;
      }
    } else if (!(aisle > 0 && aisle < Infinity)) {
      fail([...path, "aisle"], "A row needs a positive aisle");
      aisle = 0;
    }
    const names = new Set(row.pieces.map((p) => p.id));
    if (
      !names.size ||
      names.size !== row.pieces.length ||
      (lead &&
      !names.has(lead))
    )
      fail(path, "Invalid group members");
    if (lead && !names.has(lead)) lead = undefined;
    const members: IAutoMovieEnvironmentPiece[] = [];
    for (const piece of row.pieces) {
      if (!names.delete(piece.id)) continue;
      if (!recognized(piece.relation, [...path, "pieces", piece.id, "relation"])) continue;
      if (!["at", "on", "beside"].includes(piece.relation.type)) {
        fail(path, "Use a group-local relation");
        continue;
      }
      const at = [...path, "pieces", piece.id];
      members.push({
        ...piece,
        relation: admitted(piece.relation, [...at, "relation"]),
        clear: clear(piece, at),
      });
    }
    if (
      validSelection &&
      members.length > 0 &&
      (validKeys !== undefined ? validKeys.length > 0 : (count ?? 0) > 0)
    ) {
      const { keys: _k, count: _c, byKey, ...restRow } = row;
      rows.push({
        ...restRow,
        ...(validKeys !== undefined ? { keys: validKeys, byKey } : { count: count! }),
        ...(gap !== undefined ? { gap } : {}),
        aisle,
        lead,
        pieces: members,
      });
    }
  }
  return { pieces, rows, relations, overrides };

  function recognized(rel: IAutoMovieEnvironmentRelation, path: string[]): boolean {
    if (["at", "wall", "beside", "on", "next", "outline"].includes(rel?.type)) return true;
    fail([...path, "type"], "Unknown furniture relation");
    return false;
  }

  /** The relation with each number that is out of its range at the end of that range. */
  function admitted(
    rel: IAutoMovieEnvironmentRelation,
    path: string[],
  ): IAutoMovieEnvironmentRelation {
    let stood: IAutoMovieEnvironmentRelation = rel;
    if ("elevation" in stood && (stood.elevation ?? 0) < 0) {
      fail([...path, "elevation"], "Negative elevation");
      stood = { ...stood, elevation: 0 };
    }
    if (
      (stood.type === "next" ||
      stood.type === "beside") &&
      (stood.gap ??
      0) < (stood.minimumGap ??
      -Infinity)
    ) {
      fail([...path, "gap"], "Gap below the specified minimum");
      stood = { ...stood, gap: stood.minimumGap };
    }
    if (stood.type === "wall" && (stood.gap ?? 0) < 0) {
      fail([...path, "gap"], "Negative wall gap");
      stood = { ...stood, gap: 0 };
    }
    if (stood.type === "outline") {
      if (stood.gap < 0) {
        fail([...path, "gap"], "Negative outline gap");
        stood = { ...stood, gap: 0 };
      }
      if (stood.clearance !== undefined && stood.clearance < 0) {
        fail([...path, "clearance"], "Negative outline clearance");
        stood = { ...stood, clearance: 0 };
      }
      if (stood.spacing !== undefined && stood.spacing <= 0) {
        fail([...path, "spacing"], "Outline spacing must be positive");
        const { spacing: _, ...rest } = stood;
        stood = rest;
      }
    }
    return stood;
  }
  function clear(
    piece: IAutoMovieEnvironmentPiece,
    path: string[],
  ): NonNullable<IAutoMovieEnvironmentPiece["clear"]> {
    const used = new Set<string>();
    return (piece.clear ?? []).flatMap((c) => {
      const key = [...path, "clear", c.name];
      if (used.has(c.name)) {
        fail(key, "Duplicate clearance");
        return [];
      }
      used.add(c.name);
      if (
        (c.width !== undefined && c.minimumWidth !== undefined) || (c.width ?? c.minimumWidth ?? Infinity) <= 0
      ) {
        fail([...key, "width"], "Specify one positive width");
        // Without a positive width it is as wide as its side of the piece.
        if ((c.width ?? c.minimumWidth ?? Infinity) <= 0)
          c = { ...c, width: undefined, minimumWidth: undefined };
      }
      if (c.depth > 0) return [c];
      fail([...key, "depth"], "Expected positive clearance");
      return [];
    });
  }
  function fail(path: readonly (string | number)[], reason: string, measured?: number): void {
    report(
      new EnvironmentFault(["entries", entry, "content", ...path], reason, undefined, undefined, measured),
    );
  }
}
