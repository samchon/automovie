import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { subtract } from "./subtract";
import { dot } from "./dot";
import type { V } from "./V";

/*
 * The original caliper-frame construction clock, with no anatomical
 * interpretation.
 */
export function readHumanF1RootPolarPhase(frame: IAutoMovieLoftSectionFrame, point: V): number {
  const q: V = subtract(point, frame.origin);
  const u: number = dot(q, frame.u);
  const v: number = dot(q, frame.v);
  if (Math.abs(u) === Infinity || Math.abs(v) === Infinity || u * u + v * v <= 0)
    throw new Error("original caliper polar binding is singular");
  return Math.atan2(v, u);
}
