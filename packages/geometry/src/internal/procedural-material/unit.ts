import { unit as tupleUnit } from "../vectors/tuple3/unit";

/** The vector scaled to unit length with overflow/underflow-safe normalization. */
export function unit(v: [number, number, number]): [number, number, number] {
  return tupleUnit(v) ?? [Number.NaN, Number.NaN, Number.NaN];
}
