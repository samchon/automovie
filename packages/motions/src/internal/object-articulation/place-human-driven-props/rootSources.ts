import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

/** Identify the only live dependencies an independent prop course can read. */
export function rootSources(
  target: IAutoMovieMotionFrameTarget,
  actor: string,
): readonly string[] | undefined {
  switch (target.type) {
    case "world":
      return [];
    case "root":
      return [target.entity ?? actor];
    case "offset":
      return rootSources(target.of, actor);
    case "between": {
      const a: readonly string[] | undefined = rootSources(target.a, actor);
      const b: readonly string[] | undefined = rootSources(target.b, actor);
      return a === undefined || b === undefined
        ? undefined
        : [...a, ...b, ...(target.axes === "root" ? [actor] : [])];
    }
    case "against":
    case "aimed":
    case "held":
    case "link":
    case "mirror":
    case "place":
    case "ring":
    case "segment":
    case "site":
    case "surface":
    case "surfacePatch":
    case "turn":
    case "worn":
      return undefined;
    case "centre":
    case "extended":
    case "kept":
    case "meeting":
    case "proportional":
    case "scattered":
    case "station":
    case "string":
    case "within":
      break;
  }
}
