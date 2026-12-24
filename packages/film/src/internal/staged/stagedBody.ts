import type { IStagedScene } from "./IStagedScene";

/** Number of the body with an id, or of the one that stands for the placement with that id. Null for none. */
export function stagedBody(
  { names, placed }: Pick<IStagedScene, "names" | "placed">,
  id: string,
): number | null {
  const own: number | undefined = names.bodies.get(id);
  if (own !== undefined) return own;
  for (const [body, placement] of placed)
    if (placement.id === id) return names.bodies.get(body)!;
  return null;
}
