import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

import type { IStatementAtom } from "./IStatementAtom";
import { MEASURE_FIELDS } from "./MEASURE_FIELDS";
import { PREDICATE_FIELDS } from "./PREDICATE_FIELDS";
import { STATEMENT_FIELDS } from "./STATEMENT_FIELDS";
import type { StatementField } from "./StatementField";
import type { StatementFields } from "./StatementFields";
import { isMoment } from "./isMoment";

const EMPTY_PATH: AutoMovieGeometryRigReadingOperations.ReadingPath = [];
const SCALAR_FIELD: StatementField = { type: "scalar", bounds: {} };
const BOUNDS_FIELDS: StatementFields = { least: SCALAR_FIELD, most: SCALAR_FIELD };
const MOMENT_FIELD: StatementField = { type: "moment" };
const RATE_NUMBER_FIELD: StatementField = { type: "number", bounds: {} };
const DIRECTION_KINDS: Readonly<Record<string, StatementFields>> = {
  held: { value: SCALAR_FIELD },
  bounded: { least: SCALAR_FIELD, most: SCALAR_FIELD },
  kept: { at: MOMENT_FIELD },
  rested: { at: MOMENT_FIELD },
  open: {},
};
const DIRECTION_ONE: StatementField = { type: "union", of: DIRECTION_KINDS };
const DIRECTION_FIELDS: StatementFields = {
  x: DIRECTION_ONE,
  y: DIRECTION_ONE,
  z: DIRECTION_ONE,
  turnX: DIRECTION_ONE,
  turnY: DIRECTION_ONE,
  turnZ: DIRECTION_ONE,
};
const REACH_FIELDS: StatementFields = {
  frame: { type: "frame" },
  to: { type: "frame" },
  distance: { type: "number", bounds: { above: 0 } },
  seconds: { type: "number", bounds: { above: 0 } },
  power: { type: "number", bounds: { least: 0 } },
};

/**
 * Walk over the fields of a statement in the order of its interface and write a copy with
 * what `read` makes of each. Unchanged records and lists are shared without cloning.
 *
 * A curve, a reach, the six directions and the parts of a condition are opened here, and
 * what is over at a moment or after seconds is read as one of both. So `read` never meets one.
 * An absent field is not visited. A field that the table does not know is told to `refuse`.
 */
export function mapStatement<Statement extends { readonly type: string }>(
  statement: Statement,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  read: (atom: IStatementAtom) => unknown,
  refuse?: (segments: AutoMovieGeometryRigReadingOperations.ReadingPath) => void,
): Statement {
  const place: (string | number)[] = [...segments];
  const owners: Fields[] = [];
  return mapRecord(
    STATEMENT_FIELDS[statement.type]!,
    statement as Fields,
  ) as Statement;

  function mapRecord(fields: StatementFields, value: Fields): Fields {
    owners.push(value);
    let copy: Record<string, unknown> | null = null;
    for (const name in fields) {
      if (!Object.hasOwn(fields, name)) continue;
      const prev: unknown = value[name];
      if (prev === undefined) continue;
      place.push(name);
      const next: unknown = mapField(fields[name]!, prev);
      place.pop();
      if (next !== prev) {
        if (copy === null) copy = { ...value };
        copy[name] = next;
      }
    }
    if (refuse !== undefined) {
      for (const name in value)
        if (
          Object.hasOwn(value, name) &&
          name !== "type" &&
          fields[name] === undefined &&
          value[name] !== undefined
        )
          refuse([...place, name]);
    }
    owners.pop();
    return copy ?? value;
  }

  function mapField(field: StatementField, value: unknown): unknown {
    // An exclusion without an end lasts as long as its relation.
    if (field.type === "moment" && value === null) return value;
    if (field.type === "list") {
      const list: readonly unknown[] = value as readonly unknown[];
      let copy: unknown[] | null = null;
      for (let index: number = 0; index < list.length; ++index) {
        const entry: unknown = list[index];
        place.push(index);
        const mapped: unknown = mapField(field.of, entry);
        place.pop();
        if (mapped !== entry) {
          if (copy === null) copy = list.slice();
          copy[index] = mapped;
        }
      }
      return copy ?? list;
    }
    if (field.type === "record")
      return mapRecord(field.fields, value as Fields);
    if (field.type === "union")
      return mapRecord(field.of[(value as { readonly type: string }).type]!, value as Fields);
    if (field.type === "measure")
      return mapRecord(MEASURE_FIELDS[(value as { readonly type: string }).type]!, value as Fields);
    if (field.type === "predicate")
      return mapRecord(PREDICATE_FIELDS[(value as { readonly type: string }).type]!, value as Fields);
    if (field.type === "bounds")
      return read({
        field,
        value: mapRecord(BOUNDS_FIELDS, value as Fields),
        segments: place.slice(),
        owners,
      });
    if (field.type === "directions")
      return read({
        field,
        value: mapRecord(DIRECTION_FIELDS, value as Fields),
        segments: place.slice(),
        owners,
      });
    if (field.type === "until")
      return mapField(isMoment(value) ? MOMENT_FIELD : { type: "number", bounds: field.bounds }, value);
    if (
      field.type === "number" ||
      field.type === "scalar" ||
      field.type === "duration"
    ) {
      if (typeof value === "string" || value === null) return value;
      const number: StatementField = { type: "number", bounds: field.bounds };
      if (
        field.type === "scalar" &&
        typeof value === "object" &&
        "keys" in value
      ) return mapRecord({
        keys: { type: "list", of: { type: "record", fields: { at: MOMENT_FIELD, value: number, rate: RATE_NUMBER_FIELD } } },
      }, value as Fields);
      if (
        field.type === "duration" &&
        typeof value === "object" &&
        (value as { readonly type: string }).type === "reach"
      ) return mapRecord(REACH_FIELDS, value as Fields);
      return read({ field: number, value, segments: place.slice(), owners });
    }
    return read({ field, value, segments: place.slice(), owners });
  }
}

export namespace mapStatement {
  /**
   * Read-only traversal of a statement's fields without allocating copies or checking unknown keys.
   * Pass `null` for `segments` when the visitor does not inspect `atom.segments`.
   */
  export function walk(
    statement: { readonly type: string },
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath | null,
    visit: (atom: IStatementAtom) => void,
  ): void {
    const place: (string | number)[] | null = segments === null ? null : [...segments];
    const owners: Fields[] = [];
    walkRecord(STATEMENT_FIELDS[statement.type]!, statement as Fields);

    function walkRecord(fields: StatementFields, value: Fields): void {
      owners.push(value);
      for (const name in fields) {
        if (!Object.hasOwn(fields, name)) continue;
        const entry: unknown = value[name];
        if (entry === undefined) continue;
        if (place !== null) place.push(name);
        walkField(fields[name]!, entry);
        if (place !== null) place.pop();
      }
      owners.pop();
    }

    function walkField(field: StatementField, value: unknown): void {
      if (field.type === "moment" && value === null) return;
      if (field.type === "list") {
        const list: readonly unknown[] = value as readonly unknown[];
        for (let index: number = 0; index < list.length; ++index) {
          if (place !== null) place.push(index);
          walkField(field.of, list[index]);
          if (place !== null) place.pop();
        }
        return;
      }
      if (field.type === "record") {
        walkRecord(field.fields, value as Fields);
        return;
      }
      if (field.type === "union") {
        walkRecord(field.of[(value as { readonly type: string }).type]!, value as Fields);
        return;
      }
      if (field.type === "measure") {
        walkRecord(MEASURE_FIELDS[(value as { readonly type: string }).type]!, value as Fields);
        return;
      }
      if (field.type === "predicate") {
        walkRecord(PREDICATE_FIELDS[(value as { readonly type: string }).type]!, value as Fields);
        return;
      }
      if (field.type === "bounds") {
        walkRecord(BOUNDS_FIELDS, value as Fields);
        visit({ field, value, segments: place === null ? EMPTY_PATH : place.slice(), owners });
        return;
      }
      if (field.type === "directions") {
        walkRecord(DIRECTION_FIELDS, value as Fields);
        visit({ field, value, segments: place === null ? EMPTY_PATH : place.slice(), owners });
        return;
      }
      if (field.type === "until") {
        walkField(isMoment(value) ? MOMENT_FIELD : { type: "number", bounds: field.bounds }, value);
        return;
      }
      if (
        field.type === "number" ||
        field.type === "scalar" ||
        field.type === "duration"
      ) {
        if (typeof value === "string" || value === null) return;
        const number: StatementField = { type: "number", bounds: field.bounds };
        if (
          field.type === "scalar" &&
          typeof value === "object" &&
          "keys" in value
        ) {
          walkRecord({
            keys: { type: "list", of: { type: "record", fields: { at: MOMENT_FIELD, value: number, rate: RATE_NUMBER_FIELD } } },
          }, value as Fields);
          return;
        }
        if (
          field.type === "duration" &&
          typeof value === "object" &&
          (value as { readonly type: string }).type === "reach"
        ) {
          walkRecord(REACH_FIELDS, value as Fields);
          return;
        }
        visit({ field: number, value, segments: place === null ? EMPTY_PATH : place.slice(), owners });
        return;
      }
      visit({ field, value, segments: place === null ? EMPTY_PATH : place.slice(), owners });
    }
  }
}

/** A record whose fields are only known by the table. */
type Fields = Readonly<Record<string, unknown>>;
