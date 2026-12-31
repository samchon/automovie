import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import { isTouch } from "../staged/isTouch";
import { prepareTouchWindow } from "../staged/prepareTouchWindow";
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
 * @param claims The result of each declared contact for the later sound pass.
 */
export function undeclaredTouches(
  reader: Pick<IShotReader, "binding" | "staged" | "eventDeclarations">,
  events: readonly IAutoMovieCompilerFilm.IEvent[],
  claims?: Map<IAutoMovieCompilerFilm.IEvent, IAutoMovieStagedEvent | string>,
): readonly IAutoMovieCompilerFilm.IEvent[] {
  const known: Set<string> = new Set();
  let declarations = reader.eventDeclarations;
  let window: ReturnType<typeof prepareTouchWindow> | undefined;
  for (const event of events) {
    if (!isDeclaredEvent(event)) continue;
    if (!declarations) {
      const first = new Map<string, NonNullable<typeof reader.binding.shot.events>[number]>();
      for (const item of reader.binding.shot.events ?? [])
        if (!first.has(item.id)) first.set(item.id, item);
      declarations = first;
    }
    const declaration = declarations.get(event.id);
    if (declaration?.kind !== "contact") continue;
    const touch: IAutoMovieStagedEvent | string = claimedTouch(
      reader,
      event,
      declaration,
      window ??= prepareTouchWindow(reader.staged.motion.events),
    );
    claims?.set(event, touch);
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
