import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IModelMeasure } from "../model-draw/IModelMeasure";
import type { IModelField } from "../model-fields/IModelField";
import { MODEL_FINISH_FIELD } from "../model-fields/MODEL_FINISH_FIELD";
import { MODEL_PLACE } from "../model-fields/MODEL_PLACE";
import { MODEL_SHAPE_FIELD } from "../model-fields/MODEL_SHAPE_FIELD";
import { MODEL_SURFACE_FIELD } from "../model-fields/MODEL_SURFACE_FIELD";
import { MODEL_YIELD_FIELD } from "../model-fields/MODEL_YIELD_FIELD";
import { readModelField } from "../model-fields/readModelField";
import { evaluatePartExpression } from "./evaluatePartExpression";
import { setOwnProperty } from "./setOwnProperty";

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
  declaration?: IModelField.Reference,
): T {
  const path: (string | number)[] | undefined = checkRepeat && [];
  return visit(payload, declaration) as T;

  function visit(node: unknown, at?: IModelField.Reference): unknown {
    if (node === null || typeof node !== "object") return node;
    if (ArrayBuffer.isView(node)) return node;
    const field: IModelField | undefined = at && readModelField(at);
    if (Array.isArray(node)) {
      let out: unknown[] | undefined;
      for (let i: number = 0; i < node.length; ++i) {
        const original: unknown = node[i];
        let item = original;
        path?.push(i);
        if (field === MODEL_FINISH_FIELD.bodies && item && typeof item === "object" &&
            "enabled" in item && item.enabled !== undefined) {
          path?.push("enabled");
          const enabled = visit(item.enabled, MODEL_PLACE.ratio);
          path?.pop();
          if (enabled === 0) {
            out ??= node.slice(0, i);
            path?.pop();
            continue;
          }
          if (enabled !== 1) throw new RangeError("A finish body condition must give 0 or 1.");
          if (item.enabled !== 1) item = { ...item, enabled };
        }
        const mapped: unknown = visit(item, i === 0 ? field?.head ?? field?.list : field?.list);
        path?.pop();
        if (out !== undefined) out.push(mapped);
        else if (!Object.is(mapped, original)) {
          out = node.slice(0, i);
          out[i] = mapped;
        }
      }
      return out ?? node;
    }
    const record: Readonly<Record<string, unknown>> = node as Readonly<Record<string, unknown>>;
    if (isExpressionObject(record)) {
      scope.measures ??= new Map();
      return evaluatePartExpression(
        record as unknown as IAutoMovieModelDeclaration.IExpression<string>,
        values,
        units,
        path?.at(-2) === "repeat" && path.at(-1) === "count" ? "" :
          field?.number ?? undefined,
        scope.measures,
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
    for (const key in record) {
      if (!Object.hasOwn(record, key)) continue;
      const value: unknown = record[key];
      const slot: IModelField.Reference | undefined = fields?.[key] ?? field?.entries ??
        (Object.hasOwn(PART_FIELDS, key) ? PART_FIELDS[key] : undefined);
      path?.push(key);
      const mapped: unknown = key === "location" ? value : visit(value, slot);
      if (key === "count" && path?.at(-2) === "repeat" && typeof mapped === "number")
        checkRepeat?.(path, mapped);
      path?.pop();
      if (out !== undefined) setOwnProperty(out, key, mapped);
      else if (!Object.is(mapped, value)) {
        out = {};
        for (const prevKey in record) {
          if (!Object.hasOwn(record, prevKey)) continue;
          if (prevKey === key) break;
          setOwnProperty(out, prevKey, record[prevKey]);
        }
        setOwnProperty(out, key, mapped);
      }
    }
    return out ?? node;
  }
}

/** Shape and contact declarations share their units with the model reader. */
const PART_FIELDS: IModelField.Fields = {
  shape: MODEL_SHAPE_FIELD,
  accuracy: MODEL_YIELD_FIELD.types.sheet.accuracy,
  rows: { list: { fields: { sites: { entries: { list: MODEL_PLACE.metres } } } } },
  surface: MODEL_SURFACE_FIELD,
  xyz: { list: MODEL_PLACE.metres },
  edgeRun: {
    fields: { from: { list: MODEL_PLACE.metres }, to: { list: MODEL_PLACE.metres } },
  },
  interval: { list: MODEL_PLACE.metres, fields: { fractions: { list: MODEL_PLACE.ratio } } },
  fit: {
    fields: { radius: MODEL_PLACE.metres, clearance: { list: MODEL_PLACE.metres } },
  },
  width: MODEL_PLACE.metres,
  depth: MODEL_PLACE.metres,
  height: MODEL_PLACE.metres,
  radius: MODEL_PLACE.metres,
  length: MODEL_PLACE.metres,
  projection: MODEL_PLACE.metres,
  project: {
    fields: {
      normalOffset: MODEL_PLACE.metres,
      fraction: MODEL_PLACE.ratio,
      offset: { list: MODEL_PLACE.metres },
      edge: MODEL_PLACE.ratio,
      at: MODEL_PLACE.ratio,
      arc: MODEL_PLACE.ratio,
      angle: MODEL_PLACE.degrees,
    },
  },
  bears: {
    fields: {
      rupture: MODEL_PLACE.pascals,
      root: { list: MODEL_PLACE.metres },
    },
  },
  until: {
    fields: {
      point: { list: MODEL_PLACE.metres },
      plane: {
        fields: {
          xyz: { list: MODEL_PLACE.metres },
        },
      },
      within: {
        fields: {
          min: MODEL_PLACE.degrees,
          max: MODEL_PLACE.degrees,
        },
      },
    },
  },
};

function isExpressionObject(record: Readonly<Record<string, unknown>>): boolean {
  if (typeof record.dimension === "string") return true;
  if (
    typeof record.operator === "string" &&
    "left" in record &&
    "right" in record
  )
    return true;
  return record.function === "ordered" || (typeof record.function === "string" && "of" in record);
}
