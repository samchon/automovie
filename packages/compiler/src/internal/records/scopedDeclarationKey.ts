import type { IAutoMovieCompilerOwner } from "@automovie/interface";

/** Canonical record identity key for a declaration id within an owner scope. */
export function scopedDeclarationKey(
  id: string,
  scope: readonly IAutoMovieCompilerOwner[],
): string {
  return JSON.stringify([...scope.map((owner) => [owner.type, owner.id]), id]);
}
