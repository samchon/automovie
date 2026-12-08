import {
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
  type IAutoMovieSemanticMaskResolution,
} from "@automovie/interface";

export function resolveSemanticMask(
  mask: IAutoMovieSemanticMask,
  color: string,
): IAutoMovieSemanticMaskResolution | null {
  const normalized: string = color.toUpperCase();
  const byColor: Map<string, IAutoMovieSemanticMaskEntry> = new Map(
    mask.entries.map(
      (
        entry: IAutoMovieSemanticMaskEntry,
      ): [string, IAutoMovieSemanticMaskEntry] => [entry.color, entry],
    ),
  );
  const entry: IAutoMovieSemanticMaskEntry | undefined =
    byColor.get(normalized);
  if (entry === undefined) return null;
  const byId: Map<string, IAutoMovieSemanticMaskEntry> = new Map(
    mask.entries.map(
      (
        item: IAutoMovieSemanticMaskEntry,
      ): [string, IAutoMovieSemanticMaskEntry] => [item.id, item],
    ),
  );
  const ancestors: IAutoMovieSemanticMaskEntry[] = [];
  const seen: Set<string> = new Set<string>([entry.id]);
  let owner: string | null = entry.owner;
  while (owner !== null && !seen.has(owner)) {
    seen.add(owner);
    const next: IAutoMovieSemanticMaskEntry | undefined = byId.get(owner);
    if (next === undefined) break;
    ancestors.push(next);
    owner = next.owner;
  }
  return { entry, ancestors };
}
