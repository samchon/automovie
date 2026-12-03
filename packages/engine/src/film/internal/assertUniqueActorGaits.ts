import type { IAutoMovieActorContext } from "@automovie/interface";

export function assertUniqueActorGaits(
  actor: string,
  gaits: IAutoMovieActorContext["gaits"],
): void {
  const seen: string[] = [];
  for (const gait of gaits) {
    if (seen.includes(gait.name))
      throw new Error(`duplicate actor gait name ${actor}.${gait.name}`);
    seen.push(gait.name);
  }
}
