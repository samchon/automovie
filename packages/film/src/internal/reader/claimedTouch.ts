import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { displayTime } from "../edit-clock/displayTime";
import { declaredContact } from "../staged/declaredContact";
import type { prepareTouchWindow } from "../staged/prepareTouchWindow";
import { stagedBody } from "../staged/stagedBody";
import type { IShotReader } from "./IShotReader";

/**
 * The touch of the motion that a declared contact of a shot claims, or the
 * reason why there is none.
 *
 * Without a window the touch may miss the declared second by the tolerance of
 * the staging.
 */
export function claimedTouch(
  { binding, staged }: Pick<IShotReader, "binding" | "staged">,
  { filmSecond }: Pick<IAutoMovieCompilerFilm.IEvent, "filmSecond">,
  { subjects, window }: Pick<NonNullable<IBinding["shot"]["events"]>[number], "window"> & { readonly subjects: readonly string[] },
  touches?: ReturnType<typeof prepareTouchWindow>,
): IAutoMovieStagedEvent | string {
  const { motion, report, tolerance } = staged;
  const start: number = displayTime(binding.range.start);
  return declaredContact(
    motion,
    report,
    subjects.map((id) => ({ id, body: stagedBody(staged, id) })),
    filmSecond,
    window
      ? { start: start + window.from, end: start + window.to }
      : { start: filmSecond - tolerance.time, end: filmSecond + tolerance.time },
    touches,
  );
}
