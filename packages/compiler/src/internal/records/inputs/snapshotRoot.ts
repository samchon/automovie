import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import {
  compareKeys,
  decode,
  digest,
  encode,
  type IEncoding,
} from "../../content";
import { finding } from "../../diagnostics/finding";
import type { DeclarationKinds } from "./DeclarationKinds";
import type { ICollection } from "./ICollection";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { collectionKey } from "./collectionKey";
import { inlineOwner } from "./inlineOwner";
import { reviseFields } from "./reviseFields";
import { rootKey } from "./rootKey";
import { rowsOf } from "./rowsOf";

/**
 * Copy one declaration, take its source positions apart from its content, and find
 * what is declared inside it.
 *
 * @reference llvm/llvm-project 7d9aa87dfaff (Apache-2.0 with LLVM exceptions),
 *   `mlir/lib/Transforms/Utils/CSE.cpp` lines 31 to 47. The rule is taken: two things are
 *   equal without regard to where they were written.
 */
export function snapshotRoot(
  kinds: DeclarationKinds,
  previous: ReadonlyMap<string, ICollection>,
  node: IAutoMovieDeclaration,
  segments: readonly (string | number)[],
  errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
): IRoot {
  const locations: WeakMap<object, IAutoMovieCompilerLocation> = new WeakMap();
  const scopes: WeakMap<object, readonly IAutoMovieCompilerOwner[]> = new WeakMap();
  const children: IMember[] = [];
  const positions: unknown[] = [];
  const seen: Map<string, Place> = new Map();
  const active: Set<object> = new Set();
  const path: (string | number)[] = [];
  const sources: IAutoMovieCompilerLocation[] = [];
  const scope: IAutoMovieCompilerOwner[] = [];
  let bytes: number = 0;
  let root: IMember | undefined;
  // Inside a reference stand only names, the owners of its scope among them.
  let naming: boolean = false;

  function refuse(
    kind: AutoMovieCompilerFindingKind, value: unknown, expected: string, reason: string, fix: string,
  ): undefined {
    errors.push(
      finding(
        kind,
        [...segments, ...path],
        [...sources],
        value,
        expected,
        reason,
        fix,
      ),
    );
    return undefined;
  }

  function visit(
    value: unknown,
    field: string,
    siblings?: Map<string, Place>,
  ): unknown {
    if (typeof value === "function")
      return refuse("function", null, "Declarative data", "A function cannot be stored as input.",
        "Supply a declaration or a reference.");
    if (typeof value === "symbol")
      return refuse("unsupported", String(value), "Declarative data", "A symbol has no portable identity.",
        "Supply a string identifier.");
    if (value === null || typeof value !== "object") return value;
    if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer)
      return copyBinary(value);
    if (active.has(value))
      return refuse("cycle", null, "Finite inline containment", "An inline child contains an ancestor.",
        "Use a named reference.");
    active.add(value);
    try {
      if (Array.isArray(value)) return copyList(value, field, siblings);
      if (value instanceof Map) return copyMap(value, field);
      return copyRecord(value as Readonly<Record<string, unknown>>, field);
    } finally {
      active.delete(value);
    }
  }

  // structuredClone keeps shared storage and copies the entire buffer behind a
  // slice. Only the visible bytes are content.
  function copyBinary(value: ArrayBuffer | ArrayBufferView): unknown {
    // A detached DataView throws on byteLength. Cloning tells a detached buffer
    // from an attached empty one.
    if (ArrayBuffer.isView(value) && (!(value.buffer instanceof ArrayBuffer)
        || (value.buffer.byteLength > 0 &&
          value.byteLength !== value.buffer.byteLength)))
      return decode(encode(value).bytes);
    try {
      return structuredClone(value);
    } catch (error) {
      if (!(error instanceof DOMException &&
        error.name === "DataCloneError"))
        throw error;
      return refuse(
        "unsupported",
        null,
        "Readable binary data",
        "The buffer or view cannot be copied.",
        "Supply an attached buffer with a valid view.",
      );
    }
  }

  function copyList(
    value: readonly unknown[], field: string, siblings: Map<string, Place> | undefined,
  ): unknown[] {
    let ids: Map<string, Place> | undefined = siblings;
    const holder: string | undefined = scope.at(-1)?.type;
    const choice: string | undefined = holder === undefined
      ? undefined
      : rowsOf(kinds, holder, field)?.choice;
    // Only one option of an axis can contribute a given row.
    let variants: Map<string, { axis: string; options: Map<string, Place> }> | undefined;
    const result: unknown[] = new Array(value.length);
    for (let index: number = 0; index < value.length; ++index) {
      if (!Object.hasOwn(value, index)) continue;
      path.push(index);
      const copy: unknown = visit(value[index], field);
      if (copy && typeof copy === "object" && "id" in copy && typeof copy.id === "string"
          && scopes.has(copy) && !("type" in copy &&
            kinds.has(copy.type as string))) {
        ids ??= new Map();
        const place: Place = placeOf(copy);
        const known: Place | undefined = ids.get(copy.id);
        let first: Place | undefined = known;
        const chosen: unknown = choice !== undefined && Object.hasOwn(copy, choice)
          ? (copy as Readonly<Record<string, unknown>>)[choice]
          : undefined;
        if (chosen && typeof chosen === "object"
            && "axis" in chosen && typeof chosen.axis === "string"
            && "option" in chosen && typeof chosen.option === "string") {
          const { axis, option } = chosen;
          if (!first) {
            variants ??= new Map();
            variants.set(copy.id, {
              axis,
              options: new Map([[option, place]]),
            });
          } else {
            const group = variants?.get(copy.id);
            if (group?.axis === axis) {
              first = group.options.get(option);
              if (!first) group.options.set(option, place);
            }
          }
        }
        if (first !== undefined)
          errors.push(finding("duplicate", [...segments, ...path, "id"], [...first, ...place], copy.id,
            "Distinct sibling ids", "Another sibling has this id.", "Rename one sibling."));
        else if (!known) ids.set(copy.id, place);
      }
      path.pop();
      result[index] = copy;
    }
    return result;
  }

  function copyMap(
    value: ReadonlyMap<unknown, unknown>,
    field: string,
  ): Map<unknown, unknown> | undefined {
    // Inspect keys before sorting so that a ring or a key without a portable
    // identity cannot reach the comparator. Findings keep the author's order.
    const entries: [unknown, unknown][] = [];
    const order: number[] = [];
    const before: number = errors.length;
    for (const [key, item] of value) {
      path.push(entries.length);
      const count: number = errors.length;
      const copy: unknown = visit(key, field);
      if (count === errors.length && !comparable(copy))
        refuse("unsupported", null, "A scalar or path", "Object identity cannot be preserved as a map key.",
          "Use an identifier or index.");
      if (count === errors.length) order.push(entries.length);
      entries.push([copy, visit(item, field)]);
      path.pop();
    }
    order.sort((left, right) =>
      compareKeys(entries[left]![0], entries[right]![0]),
    );
    for (let i: number = 1; i < order.length; ++i) {
      const key: unknown = entries[order[i]!]![0];
      if (
        Array.isArray(key) &&
        compareKeys(key, entries[order[i - 1]!]![0]) === 0
      )
        errors.push(finding("duplicate", [...segments, ...path, order[i]!], [...sources], key,
          "Distinct map paths", "An earlier key names the same path.", "Use a unique path."));
    }
    if (errors.length !== before) {
      const index: number = segments.length + path.length;
      errors.push(
        ...errors.splice(before).sort((a, b) => compareKeys(a.segments[index], b.segments[index])),
      );
      return undefined;
    }
    return new Map(order.map((i): [unknown, unknown] => entries[i]!));
  }

  function copyRecord(
    record: Readonly<Record<string, unknown>>,
    field: string,
  ): Record<string, unknown> {
    const source: unknown = record.location;
    const located: boolean = source !== null && typeof source === "object"
      && "file" in source && "line" in source && "column" in source;
    const data: Record<string, unknown> = Object.create(null);
    const owner: IAutoMovieCompilerOwner | undefined = !path.length
      ? { type: node.type, id: node.id }
      : naming ? undefined : inlineOwner(kinds, record, { scope, field });
    if (!path.length && !located && source !== undefined)
      errors.push(finding("range", [...segments, "location"], [], null,
        "A file with one-based integer line and column", "The source position is invalid.",
        "Use the declaration's file and its one-based position, or state none."));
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
    // Rows of several fields of one declaration that may not share an id.
    let shared: Map<string, Map<string, Place>> | undefined;
    const named: boolean = naming;
    naming ||= record.type === "reference";
    for (const name of Object.keys(record).sort(compareKeys)) {
      if (name === "location" && (located || source === undefined)) continue;
      path.push(name);
      const ids: string | undefined = owner &&
        rowsOf(kinds, owner.type, name)?.ids;
      let siblings: Map<string, Place> | undefined;
      if (ids !== undefined) {
        shared ??= new Map();
        const known: Map<string, Place> = shared.get(ids) ?? new Map();
        shared.set(ids, known);
        siblings = known;
      }
      data[name] = visit(record[name], name, siblings);
      path.pop();
    }
    naming = named;
    if (owner !== undefined) {
      scope.pop();
      if (kinds.has(owner.type))
        publish(owner as Pick<IMember, "type" | "id">, data);
    }
    if (locations.has(data)) sources.pop();
    return data;
  }

  /** Its own position, or that of the nearest record around it which states one. */
  function placeOf(data: object): Place {
    const own: IAutoMovieCompilerLocation | undefined = locations.get(data);
    return own ? [own] : sources.slice(-1);
  }

  function publish(
    owner: Pick<IMember, "type" | "id">,
    data: Readonly<Record<string, unknown>>,
  ): void {
    const collection: string = collectionKey(owner.type, scope);
    const address: string = JSON.stringify([scope, rootKey(kinds, owner)]);
    const here: Place = placeOf(data);
    const first: Place | undefined = seen.get(address);
    if (first !== undefined)
      errors.push(finding("duplicate", [...segments, ...path, "id"], [...first, ...here], owner.id,
        "One declaration per scoped id", "A sibling owns this id.", "Rename one declaration."));
    else seen.set(address, here);
    const digests: Map<string, string> = new Map();
    for (const [name, value] of Object.entries(data)) {
      const encoded: IEncoding = encode(value);
      digests.set(
        name,
        AutoMovieGeometryPicture.digestAutoMovieBytes(encoded.bytes),
      );
      if (path.length === 0) {
        bytes += encoded.overhead + 9 + name.length * 2;
        for (const size of encoded.owners.values()) bytes += size;
      }
    }
    const member: IMember = {
      type: owner.type,
      id: owner.id,
      scope: [...scope],
      data,
      sources: [...sources],
      fields: reviseFields(
        previous.get(collection)?.members.get(owner.id),
        digests,
      ),
    };
    if (path.length === 0) root = member;
    else children.push(member);
  }

  visit(node, "");
  const metadata: IEncoding = encode(positions);
  const written: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
    metadata.bytes,
  );
  return {
    key: rootKey(kinds, node),
    node: root!,
    children,
    locations,
    scopes,
    bytes: bytes + metadata.bytes.length,
    positions: written,
    content: digest([
      node.type,
      node.id,
      written,
      [...root!.fields].map(([name, field]) => [name, field.digest]),
    ]),
  };
}

/** Where a declaration stands: one position, or none when neither it nor what holds it states one. */
type Place = readonly IAutoMovieCompilerLocation[];

function comparable(key: unknown): boolean {
  if (Array.isArray(key)) return key.every(comparable);
  return key === null ||
    (typeof key !== "object" &&
    typeof key !== "symbol" &&
    typeof key !== "function");
}
