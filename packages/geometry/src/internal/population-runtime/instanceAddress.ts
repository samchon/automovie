import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieExplicitInstanceTransform,
} from "@automovie/interface";

export function instanceAddress(
  set: IAutoMovieCompiledInstanceSet,
  slot: number,
): string {
  const explicit: IAutoMovieExplicitInstanceTransform | undefined =
    set.layout.kind === "explicit" ? set.layout.transforms[slot] : undefined;
  return explicit === undefined
    ? `instance:${set.id}:slot:${String(slot).padStart(6, "0")}`
    : `instance:${set.id}:${explicit.id}`;
}
