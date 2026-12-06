import { AutoMovieEngineCanonicalJsonError } from "../../text/AutoMovieEngineCanonicalJsonError";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { assertScalarString } from "./assertScalarString";
import { enterCanonicalContainer } from "./enterCanonicalContainer";

export function canonicalize(value: unknown): string {
  const active: Set<object> = new Set<object>();
  function encode(current: unknown, arrayItem: boolean): string | undefined {
    if (
      current === undefined ||
      typeof current === "function" ||
      typeof current === "symbol"
    )
      return arrayItem ? "null" : undefined;
    if (current === null || typeof current === "boolean")
      return JSON.stringify(current);
    if (typeof current === "string") {
      assertScalarString(current, "value");
      return JSON.stringify(current);
    }
    if (typeof current === "number") {
      return JSON.stringify(current);
    }
    if (typeof current === "bigint")
      throw new AutoMovieEngineCanonicalJsonError(
        "unsupported-value",
        "bigint has no JSON representation",
      );
    if (Array.isArray(current)) {
      enterCanonicalContainer(active, current);
      try {
        const items: string[] = [];
        for (let index: number = 0; index < current.length; ++index) {
          if (!Object.prototype.hasOwnProperty.call(current, index)) {
            items.push("null");
            continue;
          }
          const descriptor: PropertyDescriptor =
            Object.getOwnPropertyDescriptor(current, index)!;
          if ("value" in descriptor === false)
            throw new AutoMovieEngineCanonicalJsonError(
              "accessor-property",
              "array slots must be data properties",
            );
          items.push(encode(descriptor.value, true)!);
        }
        return `[${items.join(",")}]`;
      } finally {
        active.delete(current);
      }
    }
    // Every JavaScript value the branches above did not return for is an
    // object, so no further type test can fail here.
    const container: object = current as object;
    const prototype: unknown = Object.getPrototypeOf(container);
    if (prototype !== Object.prototype && prototype !== null)
      throw new AutoMovieEngineCanonicalJsonError(
        "non-plain-container",
        "only plain objects and arrays are admitted",
      );
    enterCanonicalContainer(active, container);
    const record: Record<string, unknown> = container as Record<
      string,
      unknown
    >;
    try {
      const entries: string[] = Object.keys(record)
        .sort(compareCodeUnits)
        .flatMap((key: string): string[] => {
          assertScalarString(key, "member name");
          const descriptor: PropertyDescriptor =
            Object.getOwnPropertyDescriptor(record, key)!;
          if ("value" in descriptor === false)
            throw new AutoMovieEngineCanonicalJsonError(
              "accessor-property",
              "object members must be data properties",
            );
          const encoded: string | undefined = encode(descriptor.value, false);
          return encoded === undefined
            ? []
            : [`${JSON.stringify(key)}:${encoded}`];
        });
      return `{${entries.join(",")}}`;
    } finally {
      active.delete(container);
    }
  }
  const encoded: string | undefined = encode(value, false);
  if (encoded === undefined)
    throw new AutoMovieEngineCanonicalJsonError(
      "unsupported-value",
      "the root must have a JSON representation",
    );
  return encoded;
}
