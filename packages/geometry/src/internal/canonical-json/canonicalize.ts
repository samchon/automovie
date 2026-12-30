import { AutoMovieGeometryCanonicalJsonError } from "../../text/AutoMovieGeometryCanonicalJsonError";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { assertScalarString } from "./assertScalarString";
import { enterCanonicalContainer } from "./enterCanonicalContainer";

/**
 * Deterministic canonical JSON serialization with UTF-16 code-unit key order,
 * scalar Unicode string validation, and cycle rejection.
 *
 * @reference RFC 8785 (JSON Canonicalization Scheme, JCS) §§3.2.3–3.2.4;
 *   RFC 8259 (JSON).
 */
export function canonicalize(value: unknown): string {
  const active: Set<object> = new Set<object>();
  function encode(current: unknown, arrayItem: boolean): string | undefined {
    if (
      current === undefined ||
      typeof current === "function" ||
      typeof current === "symbol"
    )
      return arrayItem ? "null" : undefined;
    if (current === null) return "null";
    if (typeof current === "boolean") return current ? "true" : "false";
    if (typeof current === "string") {
      assertScalarString(current, "value");
      return JSON.stringify(current);
    }
    if (typeof current === "number")
      return current - current === 0 ? String(current) : "null";
    if (typeof current === "bigint")
      throw new AutoMovieGeometryCanonicalJsonError(
        "unsupported-value",
        "bigint has no JSON representation",
      );
    if (Array.isArray(current)) {
      enterCanonicalContainer(active, current);
      try {
        const len: number = current.length;
        const items: string[] = new Array<string>(len);
        for (let index: number = 0; index < len; ++index) {
          if (!Object.prototype.hasOwnProperty.call(current, index)) {
            items[index] = "null";
            continue;
          }
          const descriptor: PropertyDescriptor =
            Object.getOwnPropertyDescriptor(current, index)!;
          if ("value" in descriptor === false)
            throw new AutoMovieGeometryCanonicalJsonError(
              "accessor-property",
              "array slots must be data properties",
            );
          items[index] = encode(descriptor.value, true)!;
        }
        return `[${items.join(",")}]`;
      } finally {
        active.delete(current);
      }
    }
    // The streams of a mesh hold numbers alone, so they need no slot checks.
    if (
      current instanceof Float32Array ||
      current instanceof Uint16Array ||
      current instanceof Uint32Array
    ) {
      const len: number = current.length;
      const items: string[] = new Array<string>(len);
      for (let index: number = 0; index < len; ++index) {
        const item: number = current[index]!;
        items[index] = item - item === 0 ? String(item) : "null";
      }
      return `[${items.join(",")}]`;
    }
    // Every JavaScript value the branches above did not return for is an
    // object, so no further type test can fail here.
    const container: object = current as object;
    const prototype: unknown = Object.getPrototypeOf(container);
    if (prototype !== Object.prototype && prototype !== null)
      throw new AutoMovieGeometryCanonicalJsonError(
        "non-plain-container",
        "only plain objects and arrays are admitted",
      );
    enterCanonicalContainer(active, container);
    const record: Record<string, unknown> = container as Record<
      string,
      unknown
    >;
    try {
      const keys: string[] = Object.keys(record).sort(compareCodeUnits);
      const entries: string[] = [];
      for (let i: number = 0; i < keys.length; ++i) {
        const key: string = keys[i]!;
        assertScalarString(key, "member name");
        const descriptor: PropertyDescriptor =
          Object.getOwnPropertyDescriptor(record, key)!;
        if ("value" in descriptor === false)
          throw new AutoMovieGeometryCanonicalJsonError(
            "accessor-property",
            "object members must be data properties",
          );
        const encoded: string | undefined = encode(descriptor.value, false);
        if (encoded !== undefined)
          entries.push(`${JSON.stringify(key)}:${encoded}`);
      }
      return `{${entries.join(",")}}`;
    } finally {
      active.delete(container);
    }
  }
  const encoded: string | undefined = encode(value, false);
  if (encoded === undefined)
    throw new AutoMovieGeometryCanonicalJsonError(
      "unsupported-value",
      "the root must have a JSON representation",
    );
  return encoded;
}
