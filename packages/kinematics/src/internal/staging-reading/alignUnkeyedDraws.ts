import type {
  IAutoMovieNumberSum,
  IAutoMovieStagingNumber,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import { canonicalValue } from "./canonicalValue";

/**
 * Align unkeyed `drawn` operands inside `most` with the draw keys of an equal `least`
 * expression so exact `{ least: p, most: p }` bounds draw one value even for sum-wrapped
 * or cloned ASTs, while keeping distinct explicit keys independent.
 */
export function alignUnkeyedDraws(
  reading: IReading,
  least: unknown,
  most: IAutoMovieStagingNumber,
  leastPrefix: readonly (string | number)[],
): IAutoMovieStagingNumber {
  if (!hasUnkeyedDraw(most)) return most;
  if (canonicalValue(reading, least) !== canonicalValue(reading, most))
    return most;
  return rewriteNumber(most, []);

  function rewriteNumber(
    node: IAutoMovieStagingNumber,
    rel: readonly (string | number)[],
  ): IAutoMovieStagingNumber {
    if (typeof node === "number") return node;
    switch (node.type) {
      case "drawn":
        return node.key === undefined
          ? { ...node, key: [...leastPrefix, ...rel].join(".") }
          : node;
      case "sum":
        return rewriteSum(node as IAutoMovieNumberSum<IAutoMovieStagingNumber>, rel);
      case "range":
        return {
          ...node,
          share: rewriteNumber(node.share as IAutoMovieStagingNumber, [...rel, "share"]),
        };
      case "length":
        return {
          ...node,
          share: rewriteNumber(node.share as IAutoMovieStagingNumber, [...rel, "share"]),
        };
      case "pendulum":
        return {
          ...node,
          length: rewriteNumber(node.length, [...rel, "length"]),
          share: rewriteNumber(node.share as IAutoMovieStagingNumber, [...rel, "share"]),
        };
      case "table":
        return node;
    }
  }

  function rewriteSum(
    sum: IAutoMovieNumberSum<IAutoMovieStagingNumber>,
    rel: readonly (string | number)[],
  ): IAutoMovieNumberSum<IAutoMovieStagingNumber> {
    const base = rewriteGroup(sum, rel);
    return sum.by === undefined
      ? { type: "sum", ...base }
      : {
          type: "sum",
          ...base,
          by: sum.by.map((group, index) => rewriteGroup(group, [...rel, "by", index])),
        };
  }

  function rewriteGroup(
    group: IAutoMovieNumberSum.IGroup<IAutoMovieStagingNumber>,
    rel: readonly (string | number)[],
  ): IAutoMovieNumberSum.IGroup<IAutoMovieStagingNumber> {
    return {
      ...group,
      terms: group.terms.map((term, index) => rewriteTerm(term, [...rel, "terms", index])),
      ...(group.factor === undefined
        ? {}
        : { factor: rewriteFactor(group.factor, [...rel, "factor"]) }),
    };
  }

  function rewriteTerm(
    term: IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>,
    rel: readonly (string | number)[],
  ): IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber> {
    const val = term.value;
    const rewriteScaled = (
      one: IAutoMovieNumberSum.IScaled<IAutoMovieStagingNumber>,
      index: number,
    ): IAutoMovieNumberSum.IScaled<IAutoMovieStagingNumber> => ({
      ...one,
      value: rewriteNumber(one.value, [...rel, "value", "terms", index, "value"]),
      ...(one.factor === undefined
        ? {}
        : { factor: rewriteFactor(one.factor, [...rel, "value", "terms", index, "factor"]) }),
    });
    const nextValue: IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>["value"] = isExtremum(val)
      ? {
          ...val,
          terms: [
            rewriteScaled(val.terms[0], 0),
            ...val.terms.slice(1).map((one, index) => rewriteScaled(one, index + 1)),
          ],
        }
      : rewriteNumber(val, [...rel, "value"]);
    return {
      ...term,
      value: nextValue,
      ...(term.factor === undefined
        ? {}
        : { factor: rewriteFactor(term.factor, [...rel, "factor"]) }),
    };
  }

  function rewriteFactor(
    factor: NonNullable<IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>["factor"]>,
    rel: readonly (string | number)[],
  ): NonNullable<IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>["factor"]> {
    return Array.isArray(factor)
      ? factor.map((one, index) => rewriteNumber(one as IAutoMovieStagingNumber, [...rel, index]))
      : rewriteNumber(factor as IAutoMovieStagingNumber, rel);
  }
}

function hasUnkeyedDraw(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  if (Array.isArray(value)) return value.some(hasUnkeyedDraw);
  const record = value as Readonly<Record<string, unknown>>;
  if (record["type"] === "drawn") return record["key"] === undefined;
  if (record["type"] === "table") return false;
  for (const key of Object.keys(record))
    if (hasUnkeyedDraw(record[key])) return true;
  return false;
}

function isExtremum(
  value: IAutoMovieNumberSum.ITerm<IAutoMovieStagingNumber>["value"],
): value is IAutoMovieNumberSum.IExtremum<IAutoMovieStagingNumber> {
  if (typeof value !== "object" || value === null || !("type" in value))
    return false;
  const kind: unknown = (value as { readonly type?: unknown }).type;
  return kind === "least" || kind === "greatest";
}
