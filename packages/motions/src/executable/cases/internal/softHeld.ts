import type { AutoMovieHumanSide } from "@automovie/interface";

import { actingAt, actingDuring } from "../feature/actingCase";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

/** A hand has a soft thing between two events, and neither before nor at the end. */
export function softHeld(side: AutoMovieHumanSide, prop: string, from: string, to: string): readonly IMotionFeaturePromise[] {
  const held = { type: "contact", part: `${side}Hand`, kind: "grip", with: prop } as const;
  return [
    { ...held, open: true, during: actingDuring(from, to) },
    { ...held, open: false, during: actingAt("start", "end") },
  ];
}
