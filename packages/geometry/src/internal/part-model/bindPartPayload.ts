import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IModelMeasure } from "../model-draw/IModelMeasure";
import type { IModelField } from "../model-fields/IModelField";
import { MODEL_PLACE } from "../model-fields/MODEL_PLACE";
import { MODEL_SHAPE_FIELD } from "../model-fields/MODEL_SHAPE_FIELD";
import { MODEL_SURFACE_FIELD } from "../model-fields/MODEL_SURFACE_FIELD";
import { readModelField } from "../model-fields/readModelField";
import { evaluatePartExpression } from "./evaluatePartExpression";

/**
 * Resolve numeric `IBind` expressions within a single leaf, frame, port, site, boundary,
 * guide or band payload without recursing into typed buffers, references or nested uses.
 *
 * @param scope Shared only by payloads with the same values and units. Literal payloads need no table.
 */
export function bindPartPayload<T>(
  payload: IAutoMovieModelDeclaration.IBind<T, string>,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  scope: { measures?: Map<object, IModelMeasure> } = {},
  checkRepeat?: (path: readonly (string | number)[], count: number) => void,
): T {
  const path: (string | number)[] | undefined = checkRepeat && [];
  return visit(payload) as T;

  function visit(node: unknown, at?: IModelField.Reference): unknown {
    if (node === null || typeof node !== "object") return node;
    if (ArrayBuffer.isView(node)) return node;
    const field: IModelField | undefined = at && readModelField(at);
    if (Array.isArray(node)) {
      let out: unknown[] | undefined;
      for (let i: number = 0; i < node.length; ++i) {
        const item: unknown = node[i];
        path?.push(i);
        const mapped: unknown = visit(item, i === 0 ? field?.head ?? field?.list : field?.list);
        path?.pop();
        if (out !== undefined) out[i] = mapped;
        else if (!Object.is(mapped, item)) {
          out = node.slice(0, i);
          out[i] = mapped;
        }
      }
      return out ?? node;
    }
    const record: Readonly<Record<string, unknown>> = node as Readonly<Record<string, unknown>>;
    if (isExpressionObject(record)) {
      return evaluatePartExpression(
        record as unknown as IAutoMovieModelDeclaration.IExpression<string>,
        values,
        units,
        path?.at(-2) === "repeat" && path.at(-1) === "count" ? "" :
          field?.number === "m" || field?.number === "degrees" ? field.number : undefined,
        scope.measures ??= new Map(),
      );
    }
    // Keep compiler references and raw mesh geometry buffers opaque.
    if (
      (record.type === "reference" && typeof record.target === "string") ||
      (record.type === "mesh" && record.mesh !== undefined && typeof record.mesh === "object")
    )
      return node;
    const fields: IModelField.Fields | undefined =
      typeof record.type === "string" && field?.types ? field.types[record.type] : field?.fields;
    let out: Record<string, unknown> | undefined;
    const entries: readonly (readonly [string, unknown])[] = Object.entries(record);
    for (let i: number = 0; i < entries.length; ++i) {
      const [key, value] = entries[i]!;
      const slot: IModelField.Reference | undefined = fields?.[key] ?? field?.entries ??
        (Object.hasOwn(PART_FIELDS, key) ? PART_FIELDS[key] : undefined);
      path?.push(key);
      const mapped: unknown = key === "location" ? value : visit(value, slot);
      if (key === "count" && path?.at(-2) === "repeat" && typeof mapped === "number")
        checkRepeat?.(path, mapped);
      path?.pop();
      if (out !== undefined) out[key] = mapped;
      else if (!Object.is(mapped, value)) {
        out = {};
        for (let j: number = 0; j < i; ++j) {
          const [prevKey, prevVal] = entries[j]!;
          out[prevKey] = prevVal;
        }
        out[key] = mapped;
      }
    }
    return out ?? node;
  }
}

/** Shape and contact declarations share their units with the model reader. */
const PART_FIELDS: IModelField.Fields = {
  shape: MODEL_SHAPE_FIELD,
  rows: { list: { fields: { sites: { entries: { list: MODEL_PLACE.metres } } } } },
  surface: MODEL_SURFACE_FIELD,
  xyz: { list: MODEL_PLACE.metres },
  interval: { list: MODEL_PLACE.metres },
  width: MODEL_PLACE.metres,
  depth: MODEL_PLACE.metres,
  height: MODEL_PLACE.metres,
  radius: MODEL_PLACE.metres,
  length: MODEL_PLACE.metres,
};

function isExpressionObject(record: Readonly<Record<string, unknown>>): boolean {
  if (typeof record.dimension === "string") return true;
  if (
    typeof record.operator === "string" &&
    "left" in record &&
    "right" in record
  )
    return true;
  if (typeof record.function === "string" && "of" in record) return true;
  return false;
}
