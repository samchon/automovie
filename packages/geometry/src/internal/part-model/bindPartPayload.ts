import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { evaluatePartExpression } from "./evaluatePartExpression";

/**
 * Resolve numeric `IBind` expressions within a single leaf, frame, port, site, boundary,
 * guide or band payload without recursing into typed buffers, references or nested uses.
 */
export function bindPartPayload<T>(
  payload: IAutoMovieModelDeclaration.IBind<T, string>,
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
): T {
  return visit(payload) as T;

  function visit(node: unknown): unknown {
    if (node === null || typeof node !== "object") return node;
    if (ArrayBuffer.isView(node)) return node;
    if (Array.isArray(node)) return node.map((item: unknown): unknown => visit(item));
    const record: Readonly<Record<string, unknown>> = node as Readonly<Record<string, unknown>>;
    if (isExpressionObject(record)) {
      return evaluatePartExpression(
        record as unknown as IAutoMovieModelDeclaration.IExpression<string>,
        values,
        units,
      );
    }
    // Keep compiler references and raw mesh geometry buffers opaque.
    if (
      (record.type === "reference" && typeof record.target === "string") ||
      (record.type === "mesh" && record.mesh !== undefined && typeof record.mesh === "object")
    )
      return node;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(record)) {
      if (key === "location") {
        out[key] = value;
        continue;
      }
      out[key] = visit(value);
    }
    return out;
  }
}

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
