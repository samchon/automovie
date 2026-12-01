import type { IAutoMovieActorContext } from "@automovie/interface";

export function assertUniqueActorGaits(
  actor: string,
  gaits: IAutoMovieActorContext["gaits"],
): void {
  const seen: Set<string> = new Set<string>();
  for (const gait of gaits) {
    if (seen.has(gait.name))
      throw new Error(`duplicate actor gait name ${actor}.${gait.name}`);
    seen.add(gait.name);
  }
}
