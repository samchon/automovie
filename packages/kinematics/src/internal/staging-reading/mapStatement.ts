import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";

import type { IStatementAtom } from "./IStatementAtom";
import { MEASURE_FIELDS } from "./MEASURE_FIELDS";
import { PREDICATE_FIELDS } from "./PREDICATE_FIELDS";
import { STATEMENT_FIELDS } from "./STATEMENT_FIELDS";
import type { StatementField } from "./StatementField";
import type { StatementFields } from "./StatementFields";
import { isMoment } from "./isMoment";

/**
 * Walk over the fields of a statement in the order of its interface and write a copy with
 * what `read` makes of each.
 *
 * A curve, a reach, the six directions and the parts of a condition are opened here, and
 * what is over at a moment or after seconds is read as one of both. So `read` never meets one. An absent field is not visited. A field that the table does not
 * know is told to `refuse`.
 */
export function mapStatement<Statement extends { readonly type: string }>(
  statement: Statement,
  segments: Reading.ReadingPath,
  read: (atom: IStatementAtom) => unknown,
  refuse: (segments: Reading.ReadingPath) => void = (): void => {},
): Statement {
  return mapRecord(
    STATEMENT_FIELDS[statement.type]!,
    statement as Fields,
    segments,
    [],
  ) as Statement;

  function mapRecord(
    fields: StatementFields,
    value: Fields,
    place: Reading.ReadingPath,
    around: readonly Fields[],
  ): Fields {
    const owners: readonly Fields[] = [...around, value];
    const copy: Record<string, unknown> = { ...value };
    for (const [name, field] of Object.entries(fields))
      if (value[name] !== undefined)
        copy[name] = mapField(field, value[name], [...place, name], owners);
    for (const name of Object.keys(value))
      if (
        name !== "type" &&
        fields[name] === undefined &&
        value[name] !== undefined
      )
        refuse([...place, name]);
    return copy;
  }

  function mapField(
    field: StatementField,
    value: unknown,
    place: Reading.ReadingPath,
    owners: readonly Fields[],
  ): unknown {
    // An exclusion without an end lasts as long as its relation.
    if (field.type === "moment" && value === null) return value;
    if (field.type === "list")
      return (value as readonly unknown[]).map((
        entry: unknown,
        index: number,
      ): unknown => mapField(field.of, entry, [...place, index], owners));
    if (field.type === "record")
      return mapRecord(field.fields, value as Fields, place, owners);
    if (field.type === "union")
      return mapRecord(field.of[(value as { readonly type: string }).type]!, value as Fields, place, owners);
    if (field.type === "measure")
      return mapRecord(MEASURE_FIELDS[(value as { readonly type: string }).type]!, value as Fields, place, owners);
    if (field.type === "predicate")
      return mapRecord(PREDICATE_FIELDS[(value as { readonly type: string }).type]!, value as Fields, place, owners);
    if (field.type === "bounds") {
      const scalar: StatementField = { type: "scalar", bounds: {} };
      return read({
        field,
        value: mapRecord(
          { least: scalar, most: scalar },
          value as Fields,
          place,
          owners,
        ),
        segments: place,
        owners,
      });
    }
    if (field.type === "directions")
      return mapDirections(field, value as Fields, place, owners);
    if (field.type === "until")
      return mapField(isMoment(value) ? { type: "moment" } : { type: "number", bounds: field.bounds }, value, place, owners);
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
        keys: { type: "list", of: { type: "record", fields: { at: { type: "moment" }, value: number, rate: { type: "number", bounds: {} } } } },
      }, value as Fields, place, owners);
      if (
        field.type === "duration" &&
        typeof value === "object" &&
        (value as { readonly type: string }).type === "reach"
      ) return mapRecord({
        frame: { type: "frame" }, to: { type: "frame" }, distance: { type: "number", bounds: { above: 0 } },
        seconds: { type: "number", bounds: { above: 0 } }, power: { type: "number", bounds: { least: 0 } },
      }, value as Fields, place, owners);
      return read({ field: number, value, segments: place, owners });
    }
    return read({ field, value, segments: place, owners });
  }

  function mapDirections(
    field: StatementField,
    value: Fields,
    place: Reading.ReadingPath,
    owners: readonly Fields[],
  ): unknown {
    const scalar: StatementField = { type: "scalar", bounds: {} };
    const kinds: Readonly<Record<string, StatementFields>> = {
      held: { value: scalar },
      bounded: { least: scalar, most: scalar },
      kept: { at: { type: "moment" } },
      rested: { at: { type: "moment" } },
      open: {},
    };
    const one: StatementField = { type: "union", of: kinds };
    const read6: unknown = mapRecord(
      { x: one, y: one, z: one, turnX: one, turnY: one, turnZ: one },
      value,
      place,
      owners,
    );
    return read({ field, value: read6, segments: place, owners });
  }
}

/** A record whose fields are only known by the table. */
type Fields = Readonly<Record<string, unknown>>;
