import { digest } from "../content";

const MAX_INLINE_STRING: number = 128;

/**
 * Bijective length-framed memo key helpers shared by query dispatch and
 * `context.specify()`, avoiding redundant canonical encoding and SHA-256
 * passes for primitive inputs and query/namespace envelopes.
 */
export namespace memoKey {
  /** Encode a primitive query input bijectively, or return `undefined` to fall back to `encode()`. */
  export function primitiveInput(value: unknown): string | undefined {
    if (value === null) return "0";
    switch (typeof value) {
      case "undefined":
        return "u";
      case "boolean":
        return value ? "b:1" : "b:0";
      case "number":
        if (Number.isNaN(value)) return "n:NaN";
        return Object.is(value, -0) ? "n:-0" : `n:${value}`;
      case "string":
        return value.length <= MAX_INLINE_STRING ? `s:${value}` : undefined;
      case "bigint":
        return `i:${value}`;
      case "object":
      case "function":
      case "symbol":
        return undefined;
    }
  }

  /** Wrap an encoded or interned non-primitive input digest in a tag disjoint from primitives. */
  export function objectInput(rawDigest: string): string {
    return `o:${rawDigest}`;
  }

  /** Build a collision-free shared content memo key (`c:...`). */
  export function content(
    name: string,
    type: "content" | "occurrence",
    input: string,
    occurrence: unknown,
  ): string {
    const mode: string = type === "content" ? "c" : "o";
    const base: string = `c:${name.length}:${name}|${mode}|${input.length}:${input}`;
    return occurrence === undefined ? base : `${base}|${digest(occurrence)}`;
  }

  /** Build a collision-free namespace-scoped local memo key (`l:...`), disjoint from `c:...`. */
  export function local(namespace: string, contentId: string): string {
    return `l:${namespace.length}:${namespace}|${contentId}`;
  }
}
