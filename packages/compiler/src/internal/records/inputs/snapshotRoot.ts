import { AutoMovieGeometryPlainContentOperations as Plain, AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import { freezePlain } from "../freezePlain";
import type { DeclarationKinds } from "./DeclarationKinds";
import type { ICollection } from "./ICollection";
import type { IDeclarationRows } from "./IDeclarationRows";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { choiceOf } from "./choiceOf";
import { collectionKey } from "./collectionKey";
import { excludes } from "./excludes";
import { ownerOf } from "./ownerOf";
import { reviseFields } from "./reviseFields";
import { rootKey } from "./rootKey";

/** Precomputed digest of an empty source-positions list (`[]`). */
const EMPTY_POSITIONS: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
  Plain.encodePlainContent([]).bytes,
);

/**
 * Copy one declaration, take its source positions apart from its content, and find
 * what is declared inside it.
 *
 * @reference [LLVM](https://github.com/llvm/llvm-project): content-based structural equivalence independent of source locations.
 *
 * @param errors What makes the declaration unreadable.
 * @param told What is wrong and leaves the declaration standing. Of rows with one id that can
 *   stand together the first one owns the name. A row without an id or a kind is left out, and
 *   so is a source position that is none.
 */
export function snapshotRoot(
  kinds: DeclarationKinds,
  previous: ReadonlyMap<string, ICollection>,
  node: IAutoMovieDeclaration,
  segments: readonly (string | number)[],
  errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
  told: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = errors,
): IRoot {
  const beforeErrors: number = errors.length;
  const beforeTold: number = told.length;
  const rootType: IAutoMovieDeclaration["type"] = node.type;
  const rootId: string = node.id;
  let reorderedMap: boolean = false;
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

  function visit(value: unknown, held?: IHeld): unknown {
    bytes += 8;
    if (typeof value === "string") {
      bytes += 2 * value.length;
      return value;
    }
    if (typeof value === "bigint") {
      bytes += 2 * String(value).length;
      return value;
    }
    if (typeof value === "function")
      return refuse("function", null, "Declarative data", "A function cannot be stored as input.",
        "Supply a declaration or a reference.");
    if (typeof value === "symbol")
      return refuse("unsupported", String(value), "Declarative data", "A symbol has no portable identity.",
        "Supply a string identifier.");
    if (value === null || typeof value !== "object") return value;
    if (ArrayBuffer.isView(value) || isArrayBuffer(value))
      return copyBinary(value);
    if (active.has(value))
      return refuse("cycle", null, "Finite inline containment", "An inline child contains an ancestor.",
        "Use a named reference.");
    active.add(value);
    try {
      if (Array.isArray(value)) return copyList(value, held);
      if (value instanceof Map) return copyMap(value);
      return copyRecord(value as Readonly<Record<string, unknown>>, held);
    } finally {
      active.delete(value);
    }
  }

  // structuredClone keeps shared storage and copies the entire buffer behind a
  // slice. Only the visible bytes are content.
  function copyBinary(value: ArrayBuffer | ArrayBufferView): unknown {
    // Reject detached buffers (same-realm or cross-realm, including empty views
    // or views with shadowed `.buffer`) using intrinsic slot getters.
    const backing: ArrayBufferLike = ArrayBuffer.isView(value)
      ? readViewBuffer(value)
      : value;
    if (isDetachedArrayBuffer(backing))
      return refuse(
        "unsupported",
        null,
        "Readable binary data",
        "The buffer or view cannot be copied.",
        "Supply an attached buffer with a valid view.",
      );
    // A detached DataView throws on byteLength. Cloning tells a detached buffer
    // from an attached empty one.
    if (ArrayBuffer.isView(value)) {
      const slice = readViewSlice(value);
      const backingLength: number = isArrayBuffer(slice.buffer)
        ? readArrayBufferByteLength(slice.buffer)
        : -1;
      if (
        backingLength < 0 ||
        (backingLength > 0 && slice.byteLength !== backingLength)
      ) {
        const encoded = Plain.encodePlainContent(value);
        bytes += slice.byteLength;
        return Plain.decodePlainContent(encoded.bytes);
      }
    }
    try {
      const copied = structuredClone(value);
      bytes += copied.byteLength;
      return copied;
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
    value: readonly unknown[], held: IHeld | undefined,
  ): unknown[] {
    // A list inside a list holds no rows.
    const rows: IDeclarationRows | undefined = held?.row
      ? undefined
      : held?.rows;
    const ids: Map<string, ISibling[]> = held?.siblings ?? new Map();
    const result: unknown[] = new Array(value.length);
    let left: number = 0;
    for (let index: number = 0; index < value.length; ++index) {
      if (!Object.hasOwn(value, index)) continue;
      path.push(index);
      if (rows && isNameless(value[index], rows)) {
        path.pop();
        ++left;
        continue;
      }
      const copy: unknown = visit(value[index], rows && { rows, row: true });
      if (rows && copy && typeof copy === "object" && "id" in copy && typeof copy.id === "string"
          && scopes.has(copy) && !("type" in copy &&
            kinds.has(copy.type as string))) {
        const own: ISibling = {
          place: placeOf(copy),
          choice: choiceOf(rows.choice, copy as Readonly<Record<string, unknown>>),
        };
        if ([...own.choice.values()].some((admitted) => !admitted.size))
          told.push(finding("range", [...segments, ...path, rows.choice!.field], own.place, null,
            "Tests that hold together", "No choice meets this condition, so the row never stands.",
            "State tests that one choice can meet."));
        const known: ISibling[] | undefined = ids.get(copy.id);
        const first: ISibling | undefined = known?.find(({ choice }) =>
          !excludes(choice, own.choice));
        if (first !== undefined)
          told.push(finding("duplicate", [...segments, ...path, "id"], [...first.place, ...own.place], copy.id,
            "Distinct sibling ids", "Another sibling has this id.", "Rename one sibling."));
        else if (known) known.push(own);
        else ids.set(copy.id, [own]);
      }
      path.pop();
      result[index - left] = copy;
    }
    result.length -= left;
    return result;
  }

  function copyMap(
    value: ReadonlyMap<unknown, unknown>,
  ): Map<unknown, unknown> | undefined {
    // Inspect keys before sorting so that a ring or a key without a portable
    // identity cannot reach the comparator. Findings keep the author's order.
    const entries: [unknown, unknown][] = [];
    const order: number[] = [];
    const before: number = errors.length;
    for (const [key, item] of value) {
      path.push(entries.length);
      const count: number = errors.length;
      const copy: unknown = visit(key);
      if (count === errors.length && !comparable(copy))
        refuse("unsupported", null, "A scalar or path", "Object identity cannot be preserved as a map key.",
          "Use an identifier or index.");
      if (count === errors.length) order.push(entries.length);
      entries.push([copy, visit(item)]);
      path.pop();
    }
    order.sort((left, right) =>
      Plain.comparePlainKeys(entries[left]![0], entries[right]![0]),
    );
    for (let i: number = 0; i < order.length; ++i) {
      if (order[i] !== i) {
        reorderedMap = true;
        break;
      }
    }
    for (let i: number = 1; i < order.length; ++i) {
      const key: unknown = entries[order[i]!]![0];
      if (
        Array.isArray(key) &&
        Plain.comparePlainKeys(key, entries[order[i - 1]!]![0]) === 0
      )
        errors.push(finding("duplicate", [...segments, ...path, order[i]!], [...sources], key,
          "Distinct map paths", "An earlier key names the same path.", "Use a unique path."));
    }
    if (errors.length !== before) {
      const index: number = segments.length + path.length;
      errors.push(
        ...errors.splice(before).sort((a, b) => Plain.comparePlainKeys(a.segments[index], b.segments[index])),
      );
      return undefined;
    }
    return new Map(order.map((i): [unknown, unknown] => entries[i]!));
  }

  function copyRecord(
    record: Readonly<Record<string, unknown>>,
    held: IHeld | undefined,
  ): Record<string, unknown> {
    const source: unknown = record.location;
    const located: boolean = source !== null && typeof source === "object"
      && "file" in source && "line" in source && "column" in source;
    const data: Record<string, unknown> = {};
    const owner: IAutoMovieCompilerOwner | undefined = !path.length
      ? { type: node.type, id: node.id }
      : naming
        ? undefined
        : ownerOf(kinds, record, held?.row ? held.rows : undefined);
    // A declaration states its own fields, and a row those that its list states of it.
    const fields: IDeclarationRows["rows"] = owner && kinds.has(owner.type)
      ? kinds.get(owner.type)?.rows
      : held?.rows.rows;
    if (!path.length && !located && source !== undefined)
      told.push(finding("range", [...segments, "location"], [], null,
        "A file with one-based integer line and column", "The source position is invalid, so it is left out.",
        "Use the declaration's file and its one-based position, or state none."));
    if (located) {
      const { file, line, column } = source as IAutoMovieCompilerLocation;
      const location: IAutoMovieCompilerLocation = { file, line, column };
      if (typeof file !== "string" || !Number.isSafeInteger(line) || line < 1
          || !Number.isSafeInteger(column) || column < 1)
        told.push(finding("range", [...segments, ...path, "location"], [...sources], null,
          "A file with one-based integer line and column", "The source position is invalid, so it is left out.",
          "Use the declaration's file and its one-based position, or state none."));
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
    let shared: Map<string, Map<string, ISibling[]>> | undefined;
    const named: boolean = naming;
    naming ||= record.type === "reference";
    for (const name of Object.keys(record).sort(Plain.comparePlainKeys)) {
      if (name === "location" && (located || source === undefined || !path.length)) continue;
      path.push(name);
      const rows: IDeclarationRows | null | undefined = fields &&
        Object.hasOwn(fields, name)
        ? fields[name]
        : undefined;
      let siblings: Map<string, ISibling[]> | undefined;
      if (rows?.ids !== undefined) {
        shared ??= new Map();
        siblings = shared.get(rows.ids) ?? new Map();
        shared.set(rows.ids, siblings);
      }
      const copied: unknown = visit(record[name], rows ? { rows, siblings } : undefined);
      if (name === "__proto__")
        Object.defineProperty(data, name, {
          value: copied,
          enumerable: true,
          writable: true,
          configurable: true,
        });
      else data[name] = copied;
      path.pop();
    }
    naming = named;
    if (owner !== undefined) {
      scope.pop();
      if (kinds.has(owner.type) || path.length === 0)
        publish(owner as Pick<IMember, "type" | "id">, data);
    }
    if (locations.has(data)) sources.pop();
    return data;
  }

  /** Whether a row cannot be told from the others of its list. It is told and left out. */
  function isNameless(row: unknown, rows: IDeclarationRows): boolean {
    if (naming || row === null || typeof row !== "object" || Array.isArray(row)
        || row instanceof Map || row instanceof ArrayBuffer || ArrayBuffer.isView(row))
      return false;
    let nameless: boolean = false;
    ownerOf(kinds, row as Readonly<Record<string, unknown>>, rows, (field, expected): void => {
      nameless = true;
      told.push(finding("range", [...segments, ...path, field], [...sources], null, expected,
        "The row cannot be told from the others of its list, so it is left out.", "State it on the row."));
    });
    return nameless;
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
    // The first one stands, so nothing else reads the later one.
    if (first !== undefined) {
      told.push(finding("duplicate", [...segments, ...path, "id"], [...first, ...here], owner.id,
        "One declaration per scoped id", "A sibling owns this id.", "Rename one declaration."));
      return;
    }
    seen.set(address, here);
    const immutable: Set<object> = new Set();
    freezePlain(data, immutable);
    const member: IMember = {
      type: owner.type,
      id: owner.id,
      scope: [...scope],
      data,
      sources: [...sources],
      fields: reviseFields(
        previous.get(collection)?.members.get(owner.id),
        data,
      ),
      immutable,
    };
    if (path.length === 0) root = member;
    else children.push(member);
  }

  if (!kinds.has(node.type))
    errors.push(finding("unsupported", [...segments, "type"], [], node.type,
      `One of ${[...kinds.keys()].join(", ")}`, "The session knows no such kind of declaration.", "Use a kind that is registered."));
  visit(node);
  const metadata: Plain.IEncoding | null = positions.length === 0
    ? null
    : Plain.encodePlainContent(positions);
  const metadataBytes: number = metadata === null ? 0 : metadata.bytes.length;
  const written: string = metadata === null
    ? EMPTY_POSITIONS
    : AutoMovieGeometryPicture.digestAutoMovieBytes(metadata.bytes);
  const clean: boolean =
    errors.length === beforeErrors && told.length === beforeTold;
  let content: string | undefined;
  return {
    key: rootKey(kinds, node),
    node: root!,
    children,
    locations,
    scopes,
    bytes: bytes + metadataBytes,
    positions: written,
    clean,
    reorderedMap,
    get content(): string {
      if (content === undefined)
        content = Plain.digestPlainContent([
          rootType,
          rootId,
          written,
          [...root!.fields].map(([name, field]) => [name, field.digest]),
        ]);
      return content;
    },
  };
}

/** Where a declaration stands: one position, or none when neither it nor what holds it states one. */
type Place = readonly IAutoMovieCompilerLocation[];

/** A row that has an id already, and when it stands. */
interface ISibling {
  readonly place: Place;
  readonly choice: ReturnType<typeof choiceOf>;
}

/** What is stated of the field that holds a value. */
interface IHeld {
  readonly rows: IDeclarationRows;

  /** The value is a row of the list itself. */
  readonly row?: true;

  /** Rows of other fields with which the list shares its ids. */
  readonly siblings?: Map<string, ISibling[]> | undefined;
}

const ARRAY_BUFFER_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")?.get;
const ARRAY_BUFFER_DETACHED: (() => boolean) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "detached")?.get;
const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")?.get;
const TYPED_ARRAY_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteLength")?.get;
const DATA_VIEW_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "buffer")?.get;
const DATA_VIEW_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "byteLength")?.get;

function readArrayBufferByteLength(buffer: ArrayBuffer): number {
  return ARRAY_BUFFER_BYTE_LENGTH !== undefined
    ? ARRAY_BUFFER_BYTE_LENGTH.call(buffer)
    : buffer.byteLength;
}

function readViewBuffer(view: ArrayBufferView): ArrayBufferLike {
  if (DATA_VIEW_BUFFER !== undefined) {
    try {
      return DATA_VIEW_BUFFER.call(view);
    } catch {
      // Not a DataView; fall through to %TypedArray%.prototype.buffer.
    }
  }
  if (TYPED_ARRAY_BUFFER !== undefined) return TYPED_ARRAY_BUFFER.call(view);
  return view.buffer;
}

function readViewSlice(view: ArrayBufferView): {
  readonly buffer: ArrayBufferLike;
  readonly byteLength: number;
} {
  if (DATA_VIEW_BUFFER !== undefined && DATA_VIEW_BYTE_LENGTH !== undefined) {
    try {
      const buffer: ArrayBufferLike = DATA_VIEW_BUFFER.call(view);
      return { buffer, byteLength: DATA_VIEW_BYTE_LENGTH.call(view) };
    } catch {
      // Not a DataView; fall through to %TypedArray% getters.
    }
  }
  if (
    TYPED_ARRAY_BUFFER !== undefined &&
    TYPED_ARRAY_BYTE_LENGTH !== undefined
  )
    return {
      buffer: TYPED_ARRAY_BUFFER.call(view),
      byteLength: TYPED_ARRAY_BYTE_LENGTH.call(view),
    };
  return { buffer: view.buffer, byteLength: view.byteLength };
}

function isArrayBuffer(value: unknown): value is ArrayBuffer {
  if (value === null || typeof value !== "object") return false;
  if (ARRAY_BUFFER_BYTE_LENGTH === undefined)
    return Object.prototype.toString.call(value) === "[object ArrayBuffer]";
  try {
    ARRAY_BUFFER_BYTE_LENGTH.call(value);
    return true;
  } catch {
    return false;
  }
}

function isDetachedArrayBuffer(buffer: ArrayBufferLike): boolean {
  if (!isArrayBuffer(buffer)) return false;
  if (ARRAY_BUFFER_DETACHED !== undefined)
    return Boolean(ARRAY_BUFFER_DETACHED.call(buffer));
  try {
    new Uint8Array(buffer, 0, 0);
    return false;
  } catch {
    return true;
  }
}

function comparable(key: unknown): boolean {
  if (Array.isArray(key)) return key.every(comparable);
  return key === null ||
    (typeof key !== "object" &&
    typeof key !== "symbol" &&
    typeof key !== "function");
}
