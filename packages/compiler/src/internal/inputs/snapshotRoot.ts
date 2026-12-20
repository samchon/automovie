import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { compareKeys, decode, encode, type IEncoding } from "../content";
import { finding } from "../diagnostics";
import type { IForest } from "./IForest";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { collectionKey } from "./collectionKey";
import { declarationType } from "./declarationType";
import { inlineOwner } from "./inlineOwner";
import { reviseMember } from "./reviseMember";
import { rootKey } from "./rootKey";

// MLIR 7d9aa87dfaff mlir/lib/Transforms/Utils/CSE.cpp:31–47 ignores
// locations for equivalence. Keep a separate source map per occurrence.
export function snapshotRoot(
  previous: IForest,
  node: IAutoMovieDeclaration,
  segments: readonly (string | number)[],
  errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
  revision: number = previous.revision + 1,
): IRoot {
  const locations: WeakMap<object, IAutoMovieCompilerLocation> = new WeakMap();
  const scopes: WeakMap<object, readonly IAutoMovieCompilerOwner[]> = new WeakMap();
  const children: IMember[] = [];
  const positions: unknown[] = [];
  const seen: Map<string, IAutoMovieCompilerLocation> = new Map();
  const active: Set<object> = new Set();
  const path: (string | number)[] = [];
  const sources: IAutoMovieCompilerLocation[] = [];
  const scope: IAutoMovieCompilerOwner[] = [];
  let bytes: number = 0;
  let root: IMember | undefined;
  function visit(value: unknown, field: string, siblings?: Map<string, IAutoMovieCompilerLocation>): unknown {
    if (typeof value === "function") {
      errors.push(finding("function", [...segments, ...path], [...sources], null,
        "Declarative data", "A function cannot be stored as input.", "Supply a declaration or a reference."));
      return;
    }
    if (value === null || typeof value !== "object") return value;
    // structuredClone preserves shared storage and copies the entire backing
    // allocation for a slice. Only visible bytes participate in input identity.
    if (ArrayBuffer.isView(value)
        && (!(value.buffer instanceof ArrayBuffer) || value.byteLength !== value.buffer.byteLength))
      return decode(encode(value).bytes);
    if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return structuredClone(value);
    if (active.has(value)) {
      errors.push(finding("cycle", [...segments, ...path], [...sources], null,
        "Finite inline containment", "An inline child contains an ancestor.", "Use a named reference."));
      return;
    }
    active.add(value);
    try {
      if (Array.isArray(value)) {
        const ids: Map<string, IAutoMovieCompilerLocation> = siblings ?? new Map();
        return value.map((child: unknown, index: number): unknown => {
          path.push(index);
          const copy: unknown = visit(child, field);
          if (copy && typeof copy === "object" && "id" in copy && typeof copy.id === "string"
              && scopes.has(copy) && !("type" in copy && declarationType(copy.type))) {
            const location: IAutoMovieCompilerLocation = locations.get(copy) ?? sources[sources.length - 1];
            const first: IAutoMovieCompilerLocation | undefined = ids.get(copy.id);
            if (first !== undefined)
              errors.push(finding("duplicate", [...segments, ...path, "id"], [first, location], copy.id,
                "Distinct sibling ids", "Another sibling has this id.", "Rename one sibling."));
            else ids.set(copy.id, location);
          }
          path.pop();
          return copy;
        });
      }
      if (value instanceof Map) {
        const map: Map<unknown, unknown> = new Map();
        for (const key of [...value.keys()].sort(compareKeys)) {
          path.push(map.size);
          map.set(visit(key, field), visit(value.get(key), field));
          path.pop();
        }
        return map;
      }
      const record: Readonly<Record<string, unknown>> = value as Readonly<Record<string, unknown>>;
      const source: unknown = record.location;
      const located: boolean = source !== null && typeof source === "object"
        && "file" in source && "line" in source && "column" in source;
      const data: Record<string, unknown> = Object.create(null);
      const owner: IAutoMovieCompilerOwner | undefined = path.length
        ? inlineOwner(record, field, located) : { type: node.type, id: node.id };
      if (!path.length && !located)
        errors.push(finding("range", [...segments, "location"], [], null,
          "An authored file, line and column", "The root has no source position.", "Supply the declaration location."));
      if (located) {
        const { file, line, column } = source as IAutoMovieCompilerLocation;
        const location: IAutoMovieCompilerLocation = { file, line, column };
        if (typeof file !== "string" || !Number.isSafeInteger(line) || line < 1
            || !Number.isSafeInteger(column) || column < 1)
          errors.push(finding("range", [...segments, ...path, "location"], [...sources], null,
            "A file with one-based integer line and column", "The source position is invalid.",
            "Use the declaration's file and its one-based position."));
        else {
          positions.push([[...path], location]);
          locations.set(data, location);
          sources.push(location);
        }
      }
      if (owner !== undefined) {
        scope.push(owner);
        scopes.set(data, [...scope]);
      }
      // Props and performers address the same subjects within one performance.
      const subjects: Map<string, IAutoMovieCompilerLocation> | undefined =
        owner?.type === "performance" ? new Map() : undefined;
      for (const name of Object.keys(record).sort(compareKeys)) {
        if (name === "location" && (located || source === undefined)) continue;
        path.push(name);
        data[name] = visit(record[name], name, name === "performers" || name === "props" ? subjects : undefined);
        path.pop();
      }
      if (owner !== undefined) {
        scope.pop();
        if (declarationType(owner.type)) {
          const address: string = JSON.stringify([scope, rootKey(owner)]);
          const first: IAutoMovieCompilerLocation | undefined = seen.get(address);
          if (first !== undefined)
            errors.push(finding("duplicate", [...segments, ...path, "id"], [first, sources[sources.length - 1]], owner.id,
              "One declaration per scoped id", "A sibling owns this id.", "Rename one declaration."));
          else seen.set(address, sources[sources.length - 1]);
          const prior: IMember | undefined = previous.collections.get(collectionKey(owner.type, scope))?.members.get(owner.id);
          const keys: Map<string, string> = new Map();
          for (const [name, item] of Object.entries(data)) {
            const encoded: IEncoding = encode(item);
            keys.set(name, AutoMovieGeometryPicture.digestAutoMovieBytes(encoded.bytes));
            if (path.length === 0) {
              bytes += encoded.overhead + encode(name).bytes.length;
              for (const size of encoded.owners.values()) bytes += size;
            }
          }
          const member: IMember = reviseMember(prior, revision, { type: owner.type, id: owner.id },
            [...scope], [...sources], data, keys);
          if (path.length === 0) root = member;
          else children.push(member);
        }
      }
      if (locations.has(data)) sources.pop();
      return data;
    } finally {
      active.delete(value);
    }
  }
  visit(node, "");
  const metadata: IEncoding = encode(positions);
  return {
    node: root!, children, locations, scopes, bytes: bytes + metadata.bytes.length,
    positions: AutoMovieGeometryPicture.digestAutoMovieBytes(metadata.bytes),
  };
}
