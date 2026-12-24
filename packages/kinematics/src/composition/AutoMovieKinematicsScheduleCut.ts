import type { IAutoMovieIntent } from "@automovie/interface";

/** Normalization of intent schedule cuts. */
export namespace AutoMovieKinematicsScheduleCut {
  /**
   * Read a saved cut, admitting only its exact tagged form.
   *
   * @param value A saved cut.
   * @returns The same cut.
   * @throws {TypeError} When the value is malformed, mixed, or ambiguous.
   */
  export function normalize(value: unknown): IAutoMovieIntent.IUntil {
    if (isCut(value)) return value;
    throw new TypeError(
      "Invalid schedule cut: expected one exact tagged variant",
    );
  }

  function isCut(value: unknown): value is IAutoMovieIntent.IUntil {
    function hasKeys(
      props: Record<string, unknown>,
      required: readonly string[],
      optional: readonly string[] = [],
      allowAdditional: boolean = false,
    ): boolean {

      return (
        required.every((key: string): boolean => Object.hasOwn(props, key)) &&
        Reflect.ownKeys(props).every(
          (key: string | symbol): boolean =>
            typeof key === "string" && (allowAdditional || required.includes(key) || optional.includes(key)),
        )
      );
    }
    function isRecord(input: unknown): input is Record<string, unknown> {
      return typeof input === "object" &&
        input !== null &&
        !Array.isArray(input);
    }
    function isVector(input: unknown): boolean {
      return (
        isRecord(input) &&
        hasKeys(input, ["x", "y", "z"], [], true) &&
        typeof input.x === "number" &&
        typeof input.y === "number" &&
        typeof input.z === "number"
      );
    }
    function isLine(line: unknown): boolean {
      return line === "low" || line === "middle" || line === "high";
    }
    function isTarget(input: unknown): boolean {
      if (!isRecord(input)) return false;
      switch (input.kind) {
        case "person":
          return (
            hasKeys(input, ["kind", "region", "subject"]) &&
            typeof input.region === "string" &&
            typeof input.subject === "string"
          );
        case "self":
          return (
            hasKeys(input, ["kind", "region"]) &&
              typeof input.region === "string"
          );
        case "prop":
          return (
            hasKeys(input, ["kind", "point", "subject"]) &&
            typeof input.point === "string" &&
            typeof input.subject === "string"
          );
        case "point":
          return (
            hasKeys(input, ["at", "frame", "kind"], ["normal"]) &&
            isVector(input.at) &&
            (input.frame === "world" ||
              input.frame === "performer" ||
              input.frame === "stature") &&
            (input.normal === undefined || isVector(input.normal))
          );
        case "none":
          return (
            hasKeys(input, ["kind"], ["line", "range"]) &&
            (input.line === undefined || isLine(input.line)) &&
            (input.range === undefined || typeof input.range === "number")
          );
        default:
          return false;
      }
    }
    function isProximity(input: unknown): boolean {
      if (!isRecord(input)) return false;
      return (
        hasKeys(input, ["distance", "effector", "target"]) &&
        typeof input.distance === "number" &&
        typeof input.effector === "string" &&
        isTarget(input.target)
      );
    }
    if (!isRecord(value)) return false;
    const record = value;
    switch (record.type) {
      case undefined:
        break;
      case "share":
        if (
          hasKeys(record, ["type", "ratio"]) &&
          typeof record.ratio === "number"
        )
          return true;
        break;
      case "event":
        if (
          hasKeys(record, ["type", "event"]) &&
          typeof record.event === "string"
        )
          return true;
        break;
      case "anchor-event":
        if (
          hasKeys(record, ["type", "event", "of"], ["index"]) &&
          typeof record.event === "string" &&
          typeof record.of === "string" &&
          (record.index === undefined || typeof record.index === "number")
        )
          return true;
        break;
      case "proximity":
        if (
          hasKeys(record, ["type", "proximity"]) &&
          isProximity(record.proximity)
        )
          return true;
    }
    return false;
  }
}
