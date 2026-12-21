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

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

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
  function comparable(key: unknown): boolean {
    if (Array.isArray(key)) return key.every(comparable);
    return key === null || (typeof key !== "object" && typeof key !== "symbol" && typeof key !== "function");
  }
  function visit(value: unknown, field: string, siblings?: Map<string, IAutoMovieCompilerLocation>): unknown {
    if (typeof value === "function") {
      errors.push(finding("function", [...segments, ...path], [...sources], null,
        "Declarative data", "A function cannot be stored as input.", "Supply a declaration or a reference."));
      return;
    }
    if (typeof value === "symbol") {
      errors.push(finding("unsupported", [...segments, ...path], [...sources], String(value),
        "Declarative data", "A symbol has no portable identity.", "Supply a string identifier."));
      return;
    }
    if (value === null || typeof value !== "object") return value;
    // structuredClone preserves shared storage and copies the entire backing
    // allocation for a slice. Only visible bytes participate in input identity.
    if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) {
      // A detached DataView throws on byteLength. Let cloning distinguish a
      // detached buffer from an attached empty one before reading the view.
      if (ArrayBuffer.isView(value)
          && (!(value.buffer instanceof ArrayBuffer)
            || (value.buffer.byteLength > 0 && value.byteLength !== value.buffer.byteLength)))
        return decode(encode(value).bytes);
      try {
        return structuredClone(value);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "DataCloneError")) throw error;
        errors.push(finding("unsupported", [...segments, ...path], [...sources], null,
          "Readable binary data", "The buffer or view cannot be copied.", "Supply an attached buffer with a valid view."));
        return;
      }
    }
    if (active.has(value)) {
      errors.push(finding("cycle", [...segments, ...path], [...sources], null,
        "Finite inline containment", "An inline child contains an ancestor.", "Use a named reference."));
      return;
    }
    active.add(value);
    try {
      if (Array.isArray(value)) {
        let ids: Map<string, IAutoMovieCompilerLocation> | undefined = siblings;
        // Only one option of a model axis can contribute a given part.
        let variants: Map<string, { axis: string; options: Map<string, IAutoMovieCompilerLocation> }> | undefined;
        const result: unknown[] = new Array(value.length);
        for (let index = 0; index < value.length; ++index) {
          if (!Object.hasOwn(value, index)) continue;
          path.push(index);
          const copy: unknown = visit(value[index], field);
          if (copy && typeof copy === "object" && "id" in copy && typeof copy.id === "string"
              && scopes.has(copy) && !("type" in copy && declarationType(copy.type))) {
            ids ??= new Map();
            const location: IAutoMovieCompilerLocation = locations.get(copy) ?? sources[sources.length - 1];
            const previousLocation = ids.get(copy.id);
            let first: IAutoMovieCompilerLocation | undefined = previousLocation;
            if (field === "parts" && scope.at(-1)?.type === "model" && "when" in copy
                && copy.when && typeof copy.when === "object"
                && "axis" in copy.when && typeof copy.when.axis === "string"
                && "option" in copy.when && typeof copy.when.option === "string") {
              const { axis, option } = copy.when;
              if (!first) {
                variants ??= new Map();
                variants.set(copy.id, { axis, options: new Map([[option, location]]) });
              } else {
                const group = variants?.get(copy.id);
                if (group?.axis === axis) {
                  first = group.options.get(option);
                  if (!first) group.options.set(option, location);
                }
              }
            }
            if (first !== undefined)
              errors.push(finding("duplicate", [...segments, ...path, "id"], [first, location], copy.id,
                "Distinct sibling ids", "Another sibling has this id.", "Rename one sibling."));
            else if (!previousLocation) ids.set(copy.id, location);
          }
          path.pop();
          result[index] = copy;
        }
        return result;
      }
      if (value instanceof Map) {
        // Inspect keys before sorting so a cycle or a nonportable key cannot
        // reach the comparator. Keep findings in the author's insertion order.
        const entries: [unknown, unknown][] = [];
        const order: number[] = [];
        const before: number = errors.length;
        for (const [key, item] of value) {
          path.push(entries.length);
          const count: number = errors.length;
          const copy: unknown = visit(key, field);
          if (count === errors.length && !comparable(copy))
            errors.push(finding("unsupported", [...segments, ...path], [...sources], null,
              "A scalar or path", "Object identity cannot be preserved as a map key.", "Use an identifier or index."));
          if (count === errors.length) order.push(entries.length);
          entries.push([copy, visit(item, field)]);
          path.pop();
        }
        order.sort((left, right) => compareKeys(entries[left][0], entries[right][0]));
        for (let i: number = 1; i < order.length; ++i) {
          const key: unknown = entries[order[i]][0];
          if (Array.isArray(key) && compareKeys(key, entries[order[i - 1]][0]) === 0)
            errors.push(finding("duplicate", [...segments, ...path, order[i]], [...sources], key,
              "Distinct map paths", "An earlier key names the same path.", "Use a unique path."));
        }
        if (errors.length !== before) {
          const index: number = segments.length + path.length;
          errors.push(...errors.splice(before).sort((a, b) => compareKeys(a.segments[index], b.segments[index])));
          return;
        }
        const ordered = new Map<unknown, unknown>();
        for (let i: number = 0; i < order.length; ++i) {
          const pair = entries[order[i]!]!;
          ordered.set(pair[0], pair[1]);
        }
        return ordered;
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
      const recordKeys: string[] = Object.keys(record);
      if (recordKeys.length > 1) {
        let sorted: boolean = true;
        for (let i: number = 1; i < recordKeys.length; ++i) {
          if (recordKeys[i - 1]! > recordKeys[i]!) {
            sorted = false;
            break;
          }
        }
        if (!sorted) recordKeys.sort(compareStrings);
      }
      for (let i: number = 0; i < recordKeys.length; ++i) {
        const name: string = recordKeys[i]!;
        if (name === "location" && (located || source === undefined)) continue;
        path.push(name);
        data[name] = visit(record[name], name, name === "performers" || name === "props" ? subjects : undefined);
        path.pop();
      }
      if (owner !== undefined) {
        scope.pop();
        if (declarationType(owner.type)) {
          let scopeKey: string = "";
          for (let i: number = 0; i < scope.length; ++i) {
            const item = scope[i]!;
            const segment = `${item.type.length}:${item.type}:${item.id.length}:${item.id}`;
            scopeKey = i === 0 ? segment : `${scopeKey}|${segment}`;
          }
          const address: string = `${scopeKey.length}:${scopeKey}:${rootKey(owner)}`;
          const first: IAutoMovieCompilerLocation | undefined = seen.get(address);
          if (first !== undefined)
            errors.push(finding("duplicate", [...segments, ...path, "id"], [first, sources[sources.length - 1]], owner.id,
              "One declaration per scoped id", "A sibling owns this id.", "Rename one declaration."));
          else seen.set(address, sources[sources.length - 1]);
          const prior: IMember | undefined = previous.collections.get(collectionKey(owner.type, scope))?.members.get(owner.id);
          const keys: Map<string, string> = new Map();
          const dataKeys: string[] = Object.keys(data);
          for (let i: number = 0; i < dataKeys.length; ++i) {
            const name: string = dataKeys[i]!;
            const encoded: IEncoding = encode(data[name]);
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
