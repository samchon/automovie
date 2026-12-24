import type { handCase } from "./handCase";

/** Strokes that go from near to far and back as often as stated, and stand near at the end. */
export function swung(near: Omit<handCase.IStroke, "arrives" | "lasts">, far: Omit<handCase.IStroke, "arrives" | "lasts">, { arrives, count, cycle, rests = 0 }: swung.ITimes): handCase.IShown["strokes"] {
  return [
    { ...near, arrives },
    ...Array.from({ length: count }, (_, index): readonly handCase.IStroke[] => [
      { ...far, arrives: cycle / 2 }, { ...near, arrives: cycle / 2, lasts: index === count - 1 ? rests : 0 },
    ]).flat(),
  ];
}
export namespace swung {
  /** When and how often. */
  export interface ITimes {
    /** Seconds until it is near for the first time. */
    readonly arrives: number;

    /** How often it goes to the far place. */
    readonly count: number;

    /** Seconds there and back. */
    readonly cycle: number;

    /** Seconds for which it stands near at last. */
    readonly rests?: number;
  }
}
