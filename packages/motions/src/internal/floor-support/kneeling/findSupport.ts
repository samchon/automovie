import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";

/** Check that the entered support still names the same material bearing. */
export function findSupport(
  window: IAutoMovieMotionHumanPreparedContact,
  entered: readonly IAutoMovieMotionHumanEntryState.ISupport[],
): IAutoMovieMotionHumanEntryState.ISupport | undefined {
  const { support, material }: IAutoMovieMotionHumanPreparedContact = window;
  if (support.kind !== "ground") return undefined;
  return entered.find(
    (contact): boolean =>
      contact.part === window.part &&
      contact.kind === window.kind &&
      contact.region === window.region &&
      contact.support.kind === "ground" &&
      (contact.support.height ?? 0) === (support.height ?? 0) &&
      (material === undefined ||
        (contact.material !== undefined &&
          AutoMovieEngineVector3.distance(contact.material.point, material.point) <=
            AutoMovieEngineFilmTolerance.SITE)),
  );
}
