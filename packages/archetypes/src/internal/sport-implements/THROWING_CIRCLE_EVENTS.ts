import type { AutoMovieArchetypeThrowingCircle } from "../../models/sport/field/AutoMovieArchetypeThrowingCircle";

/** What the place of each throwing event is made of. */
export const THROWING_CIRCLE_EVENTS: Readonly<
  Record<
    AutoMovieArchetypeThrowingCircle.Event,
    Readonly<Required<Pick<AutoMovieArchetypeThrowingCircle.IParams, "runway" | "stopBoard">>>
  >
> = {
  shot: { runway: false, stopBoard: true },
  hammer: { runway: false, stopBoard: false },
  discus: { runway: false, stopBoard: false },
  javelin: { runway: true, stopBoard: false },
};
