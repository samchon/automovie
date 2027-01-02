import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import { TrialExhausted } from "../../job/TrialExhausted";
import { comparePairs } from "../comparePairs";
import { digestContent } from "../digestContent";
import { setOwnProperty } from "../setOwnProperty";
import type { DeclarationKinds } from "./DeclarationKinds";
import type { IBrands } from "./IBrands";
import type { ICollection } from "./ICollection";
import type { IDeclarationRows } from "./IDeclarationRows";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { bufferByteLength } from "./bufferByteLength";
import { choiceOf } from "./choiceOf";
import { collectionKey } from "./collectionKey";
import type { InputKinds } from "./InputKinds";
import { digestPositions } from "./digestPositions";
import { excludes } from "./excludes";
import { isArrayBuffer } from "./isArrayBuffer";
import type { measureEdit } from "./measureEdit";
import { ownerOf } from "./ownerOf";
import { readView } from "./readView";
import { reviseFields } from "./reviseFields";
import { rootKey } from "./rootKey";
import { samePlainValue } from "./samePlainValue";
import { slotKind } from "./slotKind";

/** Distinct from a hole, an explicit undefined and a value refused with a hard error. */
const OMITTED_ROW = Symbol("omitted row");

/**
 * Copy one declaration, take its source positions apart from its content, and find
 * what is declared inside it.
 *
 * @reference [LLVM](https://github.com/llvm/llvm-project): content-based structural equivalence independent of source locations.
 *
 * @param errors What makes the declaration unreadable.
 * @param told What is wrong and leaves the declaration standing. Of rows with one id that can
 *   stand together the first one owns the name. A declaration written again in its scope is the
 *   first one, while one that states something else under its id is told. A row without an id or
 *   a kind is left out, and so is a source position that is none.
 */
export function snapshotRoot(
  kinds: DeclarationKinds,
  previous: ReadonlyMap<string, ICollection>,
  node: IAutoMovieDeclaration,
  segments: readonly (string | number)[],
  errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[],
  told: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = errors,
  brands?: IBrands,
  known: InputKinds = new WeakMap(),
  identity: IAutoMovieCompilerOwner = { type: node.type, id: node.id },
  key: string = rootKey(kinds, identity),
  meter?: ReturnType<typeof measureEdit>,
): IRoot {
  const beforeErrors: number = errors.length;
  const beforeTold: number = told.length;
  const { type: rootType, id: rootId } = identity;
  let reorderedMap: boolean = false;
  const locations: Map<object, IAutoMovieCompilerLocation> = new Map();
  let orders: Map<object, ReadonlyMap<string, number>> | undefined;
  let orderedFields = kinds.get(rootType)?.diagnosticOrder;
  const scopes: Map<object, readonly IAutoMovieCompilerOwner[]> = new Map();
  const children: IMember[] = [];
  const immutable: Set<object> = new Set();
  /** How many mutable leaves (buffers, views, maps) have been copied so far. */
  let mutable: number = 0;
  /** What was compared with the previous version so far, for the declarations around it likewise. */
  const equal: ReturnType<typeof comparePairs> = comparePairs();
  /** The same for what is written again. It asks less than equal content, so the verdicts stay apart. */
  const stated: ReturnType<typeof comparePairs> = comparePairs();
  const seen: Map<string, IPublished> = new Map();
  const active: Set<object> = new Set();
  /** The one copy of each object that may stand at several places. */
  const copies: Map<object, object> = new Map();
  /** How many visited values belong to their place. */
  let placed: number = 0;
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
    meter?.debit("operations");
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
    if (ArrayBuffer.isView(value)) return copyBinary(value);
    // Keep the result of the slot checks. A map with a record prototype is
    // still a map, even if its own fields match the previous declaration.
    const list = Array.isArray(value);
    let kind = list ? null : known.get(value);
    const slot = kind === undefined ? slotKind(value, brands, false, false) : undefined;
    if (slot) {
      kind = slot.kind === "none" ? null : slot.kind;
      known.set(value, kind);
    }
    if (kind === "buffer") return copyBinary(value as ArrayBuffer, slot?.kind === "buffer" ? slot.length : undefined);
    const proto: unknown = list || kind !== null ? null : Object.getPrototypeOf(value);
    const local = proto === null || proto === Object.prototype;
    if (!local && brands && isArrayBuffer(value))
      return copyBinary(value);
    if (active.has(value))
      return refuse("cycle", null, "Finite inline containment", "An inline child contains an ancestor.",
        "Use a named reference.");
    active.add(value);
    try {
      if (list) return copyList(value, held);
      if (kind === "map") return copyMap(value as Map<unknown, unknown>);
      if (kind !== null || (!local && (typeof proto !== "object" || Object.getPrototypeOf(proto) !== null)))
        return refuse(
          "unsupported",
          null,
          "Plain declarative data",
          "Unsupported collection or host object cannot be stored as declaration input.",
          "Supply a plain object, array, Map, or binary buffer.",
        );
      return copyRecord(value as Readonly<Record<string, unknown>>, held);
    } finally {
      active.delete(value);
    }
  }

  /**
   * Copy what a field holds outside every list of rows. An object that stands at several
   * such fields is copied and charged once, and each further field costs its reference.
   * What holds something of its place is copied at each: a position, a row or a declaration,
   * a finding, or a map or buffer, which a holder could write to.
   */
  function copyOnce(value: unknown): unknown {
    if (value === null || typeof value !== "object") return visit(value);
    const known: object | undefined = copies.get(value);
    if (known !== undefined) {
      bytes += 8;
      return known;
    }
    const before: number = placed + errors.length + told.length;
    const copy: unknown = visit(value);
    if (!naming && copy !== null && typeof copy === "object"
        && placed + errors.length + told.length === before)
      copies.set(value, copy);
    return copy;
  }

  // Copy only the visible intrinsic bytes into a tight local-realm ArrayBuffer so
  // shadowed view properties, cross-realm buffers/views, and slices are normalized safely.
  function copyBinary(value: ArrayBuffer | ArrayBufferView, length?: number): unknown {
    ++placed;
    ++mutable;
    let copied: ArrayBuffer | ArrayBufferView | null;
    try {
      // The bytes of a buffer may have been given away, also of one that an empty view shows
      // or that says otherwise of itself.
      if (ArrayBuffer.isView(value)) {
        const view = readView(value);
        meter?.copy(view.byteLength);
        copied =
          copyViewSlice(view.brand, view.buffer, view.byteOffset, view.byteLength);
      } else {
        meter?.copy(length ?? bufferByteLength(value, "ordinary") ?? NaN);
        copied = new Uint8Array(new Uint8Array(value)).buffer;
      }
    } catch (error) {
      if (error instanceof TrialExhausted) throw error;
      return unreadable();
    }
    if (copied === null)
      return refuse(
        "unsupported",
        null,
        "Readable binary data",
        "The binary view type is not supported.",
        "Supply a standard TypedArray or DataView.",
      );
    bytes += copied.byteLength;
    return copied;
  }

  function unreadable(): undefined {
    return refuse(
      "unsupported",
      null,
      "Readable binary data",
      "The buffer or view cannot be copied.",
      "Supply an attached buffer with a valid view.",
    );
  }

  /** Lists can share immutable sublists. Keep a separate identity for every record element. */
  function element(item: unknown): unknown {
    if (Array.isArray(item)) return copyOnce(item);
    return visit(item);
  }

  function copyList(
    value: readonly unknown[], held: IHeld | undefined,
  ): unknown[] {
    const beforeMutable: number = mutable;
    // A list inside a list holds no rows.
    const rows: IDeclarationRows | undefined = held?.row
      ? undefined
      : held?.rows;
    const ids: Map<string, ISiblings> = held?.siblings ?? new Map();
    meter?.reserve(8 * value.length);
    const result: unknown[] = new Array(value.length);
    let left: number = 0;
    for (let index: number = 0; index < value.length; ++index) {
      if (!Object.hasOwn(value, index)) continue;
      meter?.debit("operations");
      path.push(index);
      const copy: unknown = rows
        ? visit(value[index], { rows, row: true })
        : element(value[index]);
      if (copy === OMITTED_ROW) {
        // No slot for this row remains in the list.
        bytes -= 8;
        path.pop();
        ++left;
        continue;
      }
      const owners = rows && copy !== null && typeof copy === "object" ? scopes.get(copy) : undefined;
      const owner = owners?.[owners.length - 1];
      if (rows && owner && !kinds.has(owner.type) && copy !== null && typeof copy === "object") {
        const own: ISibling = {
          place: placeOf(copy),
          choice: choiceOf(
            rows.choice,
            copy as Readonly<Record<string, unknown>>,
          ),
        };
        for (const admitted of own.choice.values()) {
          if (admitted.size) continue;
          told.push(finding("range", [...segments, ...path, rows.choice!.field], own.place, null,
            "Tests that hold together", "No choice meets this condition, so the row never stands.",
            "State tests that one choice can meet."));
          break;
        }
        const known: ISiblings | undefined = ids.get(owner.id);
        const first: ISibling | undefined = known && firstConflict(known, own.choice);
        if (first !== undefined)
          told.push(finding("duplicate", [...segments, ...path, rows.nameField ?? "id"], [...first.place, ...own.place], owner.id,
            "Distinct sibling ids", "Another sibling has this id.", "Rename one sibling."));
        else if (known) {
          if (!known.variables) {
            known.variables = new Map();
            indexChoices(known.variables, known.rows[0]!.choice, 0);
          }
          indexChoices(known.variables, own.choice, known.rows.length);
          known.rows.push(own);
        } else ids.set(owner.id, { rows: [own] });
      }
      path.pop();
      result[index - left] = copy;
    }
    result.length -= left;
    Object.freeze(result);
    if (mutable === beforeMutable) immutable.add(result);
    return result;
  }

  /** Store only stated tests. A gap in their positions admits every value. */
  function indexChoices(
    variables: Map<string, IAdmissions>,
    choice: ISibling["choice"],
    position: number,
  ): void {
    for (const [name, values] of choice) {
      let index: IAdmissions | undefined = variables.get(name);
      if (!index) {
        index = { allowed: new Map(), count: 0, end: 0 };
        variables.set(name, index);
      }
      if (index.end < position) (index.gaps ??= []).push([index.end, position]);
      index.end = position + 1;
      ++index.count;
      for (const value of values) {
        const positions: number[] | undefined = index.allowed.get(value);
        if (positions) positions.push(position);
        else index.allowed.set(value, [position]);
      }
    }
  }

  /** Find the earliest compatible row, independent of the order of the tests and values. */
  function firstConflict(
    { rows, variables }: ISiblings,
    choice: ISibling["choice"],
  ): ISibling | undefined {
    if (!choice.size) return rows[0];
    if (!variables) return excludes(rows[0]!.choice, choice) ? undefined : rows[0];

    // Every conflict must either omit a chosen variable or admit a common value.
    // Use the smallest upper bound on that union, counting repeated hits cheaply.
    let limit: number = rows.length;
    let selected: IAdmissions | undefined;
    let admitted: ReadonlySet<unknown> | undefined;
    for (const [name, values] of choice) {
      const index: IAdmissions | undefined = variables.get(name);
      if (choice.size === 1) {
        if (!index) return rows[0];
        let earliest: number = index.gaps?.[0]?.[0] ?? index.end;
        for (const value of values) {
          const position: number | undefined = index.allowed.get(value)?.[0];
          if (position !== undefined && position < earliest) earliest = position;
        }
        return earliest < rows.length ? rows[earliest] : undefined;
      }
      if (!index) continue;
      let count: number = rows.length - index.count;
      for (const value of values) {
        count += index.allowed.get(value)?.length ?? 0;
        if (count >= limit) break;
      }
      if (!count) return undefined;
      if (count < limit) {
        limit = count;
        selected = index;
        admitted = values;
      }
    }
    if (!selected || !admitted) {
      for (const row of rows) if (!excludes(row.choice, choice)) return row;
      return undefined;
    }

    let first: number = rows.length;
    const checked: Set<number> | undefined = admitted.size > 1 ? new Set() : undefined;
    function consider(position: number): void {
      if (checked?.has(position)) return;
      checked?.add(position);
      if (!excludes(rows[position]!.choice, choice)) first = position;
    }
    for (const value of admitted) {
      const positions: number[] | undefined = selected.allowed.get(value);
      if (!positions) continue;
      for (const position of positions) {
        if (position >= first) break;
        consider(position);
      }
    }
    if (selected.gaps)
      for (const [start, end] of selected.gaps) {
        if (start >= first) break;
        for (let i: number = start; i < end && i < first; ++i) consider(i);
      }
    for (let i: number = selected.end; i < first; ++i) consider(i);
    return first < rows.length ? rows[first] : undefined;
  }

  function copyMap(
    value: Map<unknown, unknown>,
  ): Map<unknown, unknown> | undefined {
    ++placed;
    ++mutable;
    // Inspect keys before sorting so that a ring or a key without a portable
    // identity cannot reach the comparator. Findings keep the author's order.
    const entries: [unknown, unknown][] = [];
    const order: number[] = [];
    const before: number = errors.length;
    for (const [key, item] of MAP_ENTRIES.call(value)) {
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
      AutoMovieGeometryPlainContentOperations.comparePlainKeys(entries[left]![0], entries[right]![0]),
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
        AutoMovieGeometryPlainContentOperations.comparePlainKeys(key, entries[order[i - 1]!]![0]) === 0
      )
        errors.push(finding("duplicate", [...segments, ...path, order[i]!], [...sources], key,
          "Distinct map paths", "An earlier key names the same path.", "Use a unique path."));
    }
    if (errors.length !== before) {
      const index: number = segments.length + path.length;
      errors.push(
        ...errors.splice(before).sort((a, b) => AutoMovieGeometryPlainContentOperations.comparePlainKeys(a.segments[index], b.segments[index])),
      );
      return undefined;
    }
    return new Map(order.map((i): [unknown, unknown] => entries[i]!));
  }

  function copyRecord(
    record: Readonly<Record<string, unknown>>,
    held: IHeld | undefined,
  ): Record<string, unknown> | typeof OMITTED_ROW {
    const beforeMutable: number = mutable;
    // Only a record has a row name. Maps and binary inputs have already
    // been copied by their intrinsic kind, regardless of their prototype.
    // Read a nested name and tag once. An accessor must not give the
    // published row a different identity from its scope and duplicate checks.
    const row = held?.row ? held.rows : undefined;
    const nameField = row?.nameField ?? "id";
    const namedHere = !naming && !held?.member;
    const id = !path.length ? identity.id : namedHere ? record[nameField] : undefined;
    const type = !path.length ? rootType : naming ? undefined
      : namedHere && nameField === "type" ? id : record.type;
    let nameless = false;
    let owner: IAutoMovieCompilerOwner | undefined;
    if (!path.length) owner = identity;
    else if (!naming && held?.member) owner = held.member;
    else if (!naming && row)
      owner = ownerOf(kinds, record, id, type, row, (field, expected) => {
        nameless = true;
        told.push(finding("range", [...segments, ...path, field], [...sources], null, expected,
          "The row cannot be told from the others of its list, so it is left out.",
          "State it on the row."));
      });
    else if (!naming) {
      if (typeof type === "string" && kinds.has(type) && Object.hasOwn(record, "id") && typeof id !== "string")
        errors.push(finding("range", [...segments, ...path, "id"], [...sources], null,
          "A string declaration identifier", "A nested declaration has a non-string id.",
          "Supply a literal declaration id."));
      else owner = ownerOf(kinds, record, id, type, undefined);
    }
    if (nameless) return OMITTED_ROW;
    const source: unknown = record.location;
    // A keyed dictionary has authored names, including "location". Its entries
    // may in turn name pieces called "file", "line" and "column".
    const located: boolean = path.at(-1) !== "byKey" && !held?.rows.keyed &&
      source !== null && typeof source === "object"
      && "file" in source && "line" in source && "column" in source;
    const data: Record<string, unknown> = {};
    // A declaration states its own fields, and a row those that its list states of it.
    const fields: IDeclarationRows["rows"] = owner && kinds.has(owner.type)
      ? kinds.get(owner.type)?.rows
      : held?.rows.rows;
    if (!path.length && !located && source !== undefined)
      told.push(finding("range", [...segments, "location"], [], null,
        "A file with one-based integer line and column", "The source position is invalid, so it is left out.",
        "Use the declaration's file and its one-based position, or state none."));
    if (located || owner !== undefined) ++placed;
    if (located) {
      const { file, line, column } = source as IAutoMovieCompilerLocation;
      const location: IAutoMovieCompilerLocation = { file, line, column };
      if (typeof file !== "string" || !Number.isSafeInteger(line) || line < 1
          || !Number.isSafeInteger(column) || column < 1)
        told.push(finding("range", [...segments, ...path, "location"], [...sources], null,
          "A file with one-based integer line and column", "The source position is invalid, so it is left out.",
          "Use the declaration's file and its one-based position, or state none."));
      else {
        bytes += 8 * 3 + 2 * file.length;
        locations.set(data, location);
        sources.push(location);
      }
    }
    if (owner !== undefined) {
      scope.push(owner);
      scopes.set(data, [...scope]);
    }
    // Rows of several fields of one declaration that may not share an id.
    let shared: Map<string, Map<string, ISiblings>> | undefined;
    const named: boolean = naming;
    naming ||= type === "reference";
    const outerFields = orderedFields;
    if (owner && kinds.has(owner.type)) orderedFields = kinds.get(owner.type)?.diagnosticOrder;
    const names = Object.keys(record);
    const enclosing = path.at(-1);
    if (names.length > 1 && typeof enclosing === "string" && outerFields?.includes(enclosing)) {
      ++placed;
      const order = new Map<string, number>();
      for (const [i, name] of names.entries()) order.set(name, i);
      (orders ??= new Map()).set(data, order);
      bytes += 16 * names.length;
    }
    orderStringKeys(names);
    for (let index: number = 0; index < names.length; ++index) {
      const name: string = names[index]!;
      if (
        name === "location" &&
        (located ||
        source === undefined ||
        !path.length)
      )
        continue;
      path.push(name);
      const rows: IDeclarationRows | null | undefined = fields &&
        Object.hasOwn(fields, name)
        ? fields[name]
        : undefined;
      let siblings: Map<string, ISiblings> | undefined;
      if (rows?.ids !== undefined) {
        shared ??= new Map();
        siblings = shared.get(rows.ids) ?? new Map();
        shared.set(rows.ids, siblings);
      }
      const keyed = held?.rows.keyed;
      meter?.debit("operations");
      const field = !named && name === "type" ? type
        : namedHere && name === nameField ? id
        : name === "location" ? source
        : record[name];
      const copied: unknown = keyed
        ? visit(field, { rows: keyed.fields, member: { type: keyed.type, id: name } })
        : rows
          ? visit(field, { rows, siblings })
          : orderedFields?.includes(name) ? visit(field) : copyOnce(field);
      setOwnProperty(data, name, copied);
      path.pop();
    }
    orderedFields = outerFields;
    naming = named;
    Object.freeze(data);
    if (mutable === beforeMutable) immutable.add(data);
    if (owner !== undefined) {
      scope.pop();
      if (kinds.has(owner.type) || path.length === 0)
        publish(owner as Pick<IMember, "type" | "id">, data, row !== undefined);
    }
    if (locations.has(data)) sources.pop();
    return data;
  }

  /** Its own position, or that of the nearest record around it which states one. */
  function placeOf(data: object): Place {
    const own: IAutoMovieCompilerLocation | undefined = locations.get(data);
    return own ? [own] : sources.slice(-1);
  }

  /** @param row Whether it is a row of a named list, whose ids tell its rows apart. */
  function publish(
    owner: Pick<IMember, "type" | "id">,
    data: Readonly<Record<string, unknown>>,
    row: boolean,
  ): void {
    meter?.debit("dependencies");
    const collection: string = collectionKey(owner.type, scope);
    const address: string = JSON.stringify([scope, path.length ? rootKey(kinds, owner) : key]);
    const here: Place = placeOf(data);
    const first: IPublished | undefined = seen.get(address);
    // The first one stands, so nothing else reads the later one.
    if (first !== undefined) {
      // `data` holds no source position, so where it was written does not count.
      if (!row && !first.row && statesSame(first.data, data, stated, meter)) return;
      told.push(
        finding(
          "duplicate",
          [...segments, ...path, "id"],
          [...first.place, ...here],
          owner.id,
          "One declaration per scoped id",
          "A sibling owns this id.",
          "Rename one declaration.",
        ),
      );
      return;
    }
    seen.set(address, { place: here, data, row });
    const member: IMember = {
      type: owner.type,
      id: owner.id,
      scope: [...scope],
      data,
      sources: [...sources],
      fields: reviseFields(
        previous.get(collection)?.members.get(owner.id),
        data,
        equal,
        meter,
      ),
      immutable,
    };
    if (path.length === 0) root = member;
    else children.push(member);
  }

  if (!kinds.has(rootType))
    errors.push(finding("unsupported", [...segments, "type"], [], rootType,
      `One of ${[...kinds.keys()].join(", ")}`, "The session knows no such kind of declaration.", "Use a kind that is registered."));
  visit(node);
  // `content` below lives as long as the root and would keep the author's objects.
  copies.clear();
  let written: string | undefined;
  const rootTold: readonly IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] =
    told === errors ? [] : told.slice(beforeTold);
  const clean: boolean =
    errors.length === beforeErrors && told.length === beforeTold;
  let content: string | undefined;
  return {
    key,
    node: root!,
    children,
    locations,
    ...(orders ? { orders } : {}),
    scopes,
    bytes,
    get positions(): string {
      written ??= digestPositions(root!.data, locations, orders);
      return written;
    },
    clean,
    ...(rootTold.length > 0 && { told: rootTold }),
    reorderedMap,
    get content(): string {
      if (content === undefined)
        content = digestContent([
          rootType,
          rootId,
          this.positions,
            Array.from(root!.fields, ([name, field]) => [name, field.digest]),
        ]);
      return content;
    },
  };
}

/** Where a declaration stands: one position, or none when neither it nor what holds it states one. */
type Place = readonly IAutoMovieCompilerLocation[];

/** The declaration that owns a scoped id. */
interface IPublished {
  readonly row: boolean;
  readonly place: Place;
  readonly data: Readonly<Record<string, unknown>>;
}

/** A row that has an id already, and when it stands. */
interface ISibling {
  readonly place: Place;
  readonly choice: ReturnType<typeof choiceOf>;
}

/** Build the index only when two rows can share the id. */
interface ISiblings {
  readonly rows: ISibling[];
  variables?: Map<string, IAdmissions>;
}

/** Positions that test one variable, including tests that admit no values. */
interface IAdmissions {
  readonly allowed: Map<unknown, number[]>;
  count: number;
  /** One past the last test. Later rows also omit this variable. */
  end: number;
  /** Half-open runs of earlier rows that omit this variable. */
  gaps?: [number, number][];
}

/** What is stated of the field that holds a value. */
interface IHeld {
  readonly rows: IDeclarationRows;
  readonly member?: IAutoMovieCompilerOwner;

  /** The value is a row of the list itself. */
  readonly row?: true;

  /** Rows of other fields with which the list shares its ids. */
  readonly siblings?: Map<string, ISiblings> | undefined;
}

const MAP_ENTRIES: (
  this: Map<unknown, unknown>,
) => IterableIterator<[unknown, unknown]> =
  Map.prototype.entries;

function copyViewSlice(
  brand: string,
  buffer: ArrayBufferLike,
  byteOffset: number,
  byteLength: number,
): ArrayBufferView | null {
  const copyBuf = new ArrayBuffer(byteLength);
  // Constructing the source view also rejects detached storage at length zero.
  new Uint8Array(copyBuf).set(new Uint8Array(buffer, byteOffset, byteLength));
  switch (brand) {
    case "DataView":
      return new DataView(copyBuf);
    case "Int8Array":
      return new Int8Array(copyBuf);
    case "Uint8Array":
      return new Uint8Array(copyBuf);
    case "Uint8ClampedArray":
      return new Uint8ClampedArray(copyBuf);
    case "Int16Array":
      return new Int16Array(copyBuf);
    case "Uint16Array":
      return new Uint16Array(copyBuf);
    case "Int32Array":
      return new Int32Array(copyBuf);
    case "Uint32Array":
      return new Uint32Array(copyBuf);
    case "Float32Array":
      return new Float32Array(copyBuf);
    case "Float64Array":
      return new Float64Array(copyBuf);
    case "BigInt64Array":
      return new BigInt64Array(copyBuf);
    case "BigUint64Array":
      return new BigUint64Array(copyBuf);
    case "Float16Array": {
      const Ctor = (
        globalThis as {
          readonly Float16Array?: new (buf: ArrayBuffer) => ArrayBufferView;
        }
      ).Float16Array;
      return Ctor !== undefined ? new Ctor(copyBuf) : null;
    }
    default:
      return null;
  }
}

/**
 * Whether two copies state the same declaration.
 *
 * Equal content tells an option set to undefined from none, as a revision must. The author
 * states nothing by either, so here they are the same. A list keeps its holes and its slots.
 *
 * @param stated Pairs that were found the same already, each compared once wherever they stand.
 */
function statesSame(
  a: unknown,
  b: unknown,
  stated: ReturnType<typeof comparePairs>,
  meter?: ReturnType<typeof measureEdit>,
): boolean {
  meter?.debit("operations");
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
  return stated(a, b, () => {
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      for (let i: number = 0; i < a.length; ++i) {
        meter?.debit("operations");
        const present = Object.hasOwn(a, i);
        if (present !== Object.hasOwn(b, i) || (present && !statesSame(a[i], b[i], stated, meter))) return false;
      }
      return true;
    }
    if (a instanceof Map && b instanceof Map) {
      if (a.size !== b.size) return false;
      // Both copies are in canonical key order. Stop at the first difference.
      const other = MAP_ENTRIES.call(b);
      for (const [key, value] of MAP_ENTRIES.call(a)) {
        const next = other.next().value!;
        if (!statesSame(key, next[0], stated, meter) || !statesSame(value, next[1], stated, meter)) return false;
      }
      return true;
    }
    if (!isRecord(a) || !isRecord(b)) {
      return samePlainValue(a, b, undefined, meter);
    }
    const left = Object.keys(a);
    meter?.debit("operations", left.length);
    for (const name of left)
      if (a[name] !== undefined &&
          (!Object.hasOwn(b, name) || !statesSame(a[name], b[name], stated, meter))) return false;
    const right = Object.keys(b);
    meter?.debit("operations", right.length);
    for (const name of right)
      if (b[name] !== undefined && (!Object.hasOwn(a, name) || a[name] === undefined)) return false;
    return true;
  });
}

/** Whether a copy is a record. Every copied record has the local prototype. */
function isRecord(value: object): value is Readonly<Record<string, unknown>> {
  return Object.getPrototypeOf(value) === Object.prototype;
}

function comparable(key: unknown): boolean {
  if (Array.isArray(key)) return key.every(comparable);
  return key === null ||
    (typeof key !== "object" &&
    typeof key !== "symbol" &&
    typeof key !== "function");
}

function orderStringKeys(names: string[]): void {
  if (names.length > 24) {
    names.sort((a: string, b: string): number => (a < b ? -1 : 1));
    return;
  }
  for (let index: number = 1; index < names.length; ++index) {
    const name: string = names[index]!;
    let at: number = index;
    for (; at > 0; --at) {
      if (names[at - 1]! <= name) break;
      names[at] = names[at - 1]!;
    }
    names[at] = name;
  }
}
