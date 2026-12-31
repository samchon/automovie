import type { IAutoMovieCountedGroup } from "@automovie/interface";

/** The damper stands at the right. The soft and middle pedals complete the larger sets. */
const PIANO_PEDALS = [
  { name: "damper", side: 1, beside: [] },
  { name: "soft", side: -1, beside: ["damper"] },
  { name: "middle", side: 0, beside: ["damper", "soft"] },
] as const;

/** A single count selects the plates, hinges and their slots. */
export function pianoPedals<Body>(
  value: number,
  declare: (pedal: (typeof PIANO_PEDALS)[number]) => Body,
): IAutoMovieCountedGroup<Body> {
  return {
    index: "pedal",
    count: {
      name: "pedals",
      value,
      least: 1,
      most: 3,
      reason: "An upright has a damper pedal and up to two other pedals.",
    },
    cycle: PIANO_PEDALS.map(declare),
  };
}
