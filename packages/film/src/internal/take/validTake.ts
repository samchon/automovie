import type { IAutoMovieMotionTake } from "@automovie/interface";

export function validTake(value: unknown): value is IAutoMovieMotionTake {
  function record(
    input: unknown,
    keys: readonly string[],
  ): input is Record<string, unknown> {
    return typeof input === "object" && input !== null && !Array.isArray(input) &&
      Object.keys(input).every((key: string): boolean => keys.includes(key));
  }
  function id(input: unknown): input is string {
    return typeof input === "string" && input.trim().length > 0;
  }
  function path(input: unknown): input is string {
    return id(input) && !/[\\:\u0000]/u.test(input) &&
      input.split("/").every((part: string): boolean => !!part && part !== "." && part !== "..");
  }
  function file(input: unknown): boolean {
    return record(input, ["path", "sha256"]) &&
      path(input.path) &&
      id(input.sha256) &&
      /^[0-9a-f]{64}$/u.test(input.sha256);
  }
  function second(input: unknown): boolean {
    return typeof input === "number" && input >= 0;
  }
  function list(
    input: unknown,
    key: string,
    accept: (item: unknown) => boolean,
  ): boolean {
    if (!Array.isArray(input)) return false;
    const ids: Set<string> = new Set();
    for (const item of input) {
      if (!accept(item) || !id(item[key]) || ids.has(item[key])) return false;
      ids.add(item[key]);
    }
    return true;
  }
  if (!record(value, ["version", "production", "take", "source", "replay", "anchor", "provenance", "parent"]) ||
    value.version !== 1 || !id(value.production) || !id(value.take) || value.replay !== "authored" ||
    !record(value.source, ["module", "export"]) || !path(value.source.module) || !id(value.source.export) ||
    ("parent" in value && !file(value.parent))) return false;
  const { anchor, provenance } = value;
  return record(anchor, ["entry", "sequence", "shot", "outputSeconds", "sourceSeconds", "side"]) &&
    id(anchor.sequence) && id(anchor.shot) && typeof anchor.entry === "number" &&
    Number.isSafeInteger(anchor.entry) && anchor.entry >= 0 &&
    second(anchor.outputSeconds) && second(anchor.sourceSeconds) && (anchor.side === "before" ||
      anchor.side === "after") &&
    record(provenance, ["files", "providers", "seeds"]) && list(provenance.files, "path", file) &&
    list(provenance.providers, "id", (item: unknown): boolean => record(item, ["id", "version"]) && id(item.version)) &&
    list(provenance.seeds, "id", (item: unknown): boolean => record(item, ["id", "value"]) && typeof item.value === "string");
}
