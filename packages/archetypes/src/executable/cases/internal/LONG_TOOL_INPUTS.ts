import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import type { LongImplementDrawKind } from "../../../internal/hand-tool-geometry/LongImplementDrawKind";

/** Independent specimen measurements in metres and kilograms. */
export const LONG_TOOL_INPUTS = {
  broom: { kind: "broom", width: 0.3, length: 1.56, shaftDiameter: 0.025, upperGripHeight: 1.16, lowerGripHeight: 0.86, mass: 0.7 },
  mop: { kind: "mop", width: 0.3, length: 1.39, shaftDiameter: 0.025, upperGripHeight: 1.02, lowerGripHeight: 0.75, mass: 0.7 },
  shovel: { kind: "shovel", width: 0.22, length: 1.12, crossbar: 0.11, shaftDiameter: 0.035, mass: 2.3 },
  forestAxe: { kind: "forestAxe", pollInset: 0.02 },
  fishingRod: { kind: "fishingRod", shaftDiameter: 0.035 },
  sling: { kind: "sling", loop: 0.025, knot: 0.015, mass: 0.075 },
  atlatl: { kind: "atlatl", thickness: 0.012, mass: 0.2 },
  worm: { kind: "worm" },
  spongeRammer: { kind: "spongeRammer" },
  trailHandspike: { kind: "trailHandspike" },
} as const satisfies {
  [K in LongImplementDrawKind]: Extract<ILongImplementDrawParams, { kind: K }>;
};
