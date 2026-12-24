import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { isTouch } from "../staged/isTouch";
import { touchKey } from "../staged/touchKey";
import type { IShotReader } from "./IShotReader";
import { claimedTouch } from "./claimedTouch";
import { isDeclaredEvent } from "./isDeclaredEvent";

/**
 * The touches of a play that sound although its shot declares none of them: a
 * step, a hoof, a crate that is set down or falls.
 *
 * A touch that a declared contact claims sounds as that contact alone. Of
 * several between the same bodies at one second the first sounds. What holds
 * from the first second of the motion on has met before it and makes no sound.
 *
 * @param events The events of the play, in their order.
 */
export function undeclaredTouches(
  reader: Pick<IShotReader.IShot & IShotReader.IStaged, "binding" | "staged">, events: readonly IAutoMovieCompilerFilm.IEvent[],
): readonly IAutoMovieCompilerFilm.IEvent[] {
  const known: Set<string> = new Set();
  for (const event of events) {
    if (!isDeclaredEvent(event)) continue;
    const declaration: NonNullable<IBinding["shot"]["events"]>[number] | undefined =
      reader.binding.shot.events?.find((item): boolean => item.id === event.id);
    if (declaration?.kind !== "contact") continue;
    const touch: IAutoMovieStagedEvent | string = claimedTouch(
      reader,
      event,
      declaration,
    );
    if (typeof touch !== "string") known.add(touchKey(touch));
  }
  const { start } = reader.staged.motion.interval;
  return events.filter(({ staged }): boolean => {
    if (
      !staged || !isTouch(staged) || (staged.kind === "begin" && staged.second <= start)
    )
      return false;
    const key: string = touchKey(staged);
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });
}
