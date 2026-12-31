import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentFinish,
} from "@automovie/interface";

import { readSrgbSwatch } from "../color-transfer/srgbColor/readSrgbSwatch";
import type { IEnvironmentInput } from "./IEnvironmentInput";

const BUILT_IN_FINISH_KINDS: ReadonlySet<string> = new Set([
  "mass",
  "building",
  "terrain",
  "passage",
]);

const KNOWN_FINISH_KEYS: ReadonlySet<string> = new Set([
  "color",
  "material",
  "metallic",
  "roughness",
]);

/** The finish of a built-in content that can be painted without laying the content out again. */
export function readEnvironmentFinish(
  content: IEnvironmentInput["source"]["entries"][number]["content"],
): IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish> | null {
  if (!BUILT_IN_FINISH_KINDS.has(content.type)) return null;
  if (!("finish" in content)) return null;
  const finish: unknown = content.finish;
  if (typeof finish !== "object" || finish === null || !("color" in finish) || typeof finish.color !== "string") {
    return null;
  }
  // If any unrecognized field sits on `finish`, treat it as structural so no field is ever discarded (#8827).
  for (const key of Object.keys(finish)) {
    if (!KNOWN_FINISH_KEYS.has(key)) return null;
  }
  // No material can be made of an unreadable color. The layout tells of it where it is stated.
  if (readSrgbSwatch(finish.color) === null) return null;
  return finish as IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentFinish>;
}
