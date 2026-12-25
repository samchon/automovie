import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/**
 * The evidence of the sound tracks of a file whose streams were never listed:
 * each ordered one, or one of an unknown number, is uncovered and not missing.
 */
export function createUnlistedAudio({
  sounds,
}: Pick<
  IAutoMovieDeliveryContentAudit.IPropsExpected,
  "sounds"
>): IAutoMovieDeliveryContentAudit.IStream[] {
  return Array.from(
    { length: Math.max(1, sounds?.length ?? 1) },
    (): IAutoMovieDeliveryContentAudit.IStream => ({
      success: false,
      type: "uncovered",
      reason: "The delivery input stream listing was incomplete",
    }),
  );
}
