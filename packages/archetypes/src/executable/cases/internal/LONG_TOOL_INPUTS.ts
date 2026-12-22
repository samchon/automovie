import type { AutoMovieArchetypeLongTool } from "../../../models/props/tool/AutoMovieArchetypeLongTool";

const location = { file: "src/executable/cases/internal/LONG_TOOL_INPUTS.ts", line: 6, column: 33 };

/** Independent specimen measurements in metres and kilograms. */
export const LONG_TOOL_INPUTS = {
  broom: { kind: "broom", location, width: 0.3, length: 1.56, shaftDiameter: 0.025, upperGripHeight: 1.16, lowerGripHeight: 0.86, mass: 0.7 },
  mop: { kind: "mop", location, width: 0.3, length: 1.39, shaftDiameter: 0.025, upperGripHeight: 1.02, lowerGripHeight: 0.75, mass: 0.7 },
  shovel: { kind: "shovel", location, width: 0.22, length: 1.12, crossbar: 0.11, shaftDiameter: 0.035, mass: 2.3 },
  forestAxe: { kind: "forestAxe", location, pollInset: 0.02 },
  fishingRod: { kind: "fishingRod", location, shaftDiameter: 0.035 },
  sling: { kind: "sling", location, loop: 0.025, knot: 0.015, mass: 0.075 },
  atlatl: { kind: "atlatl", location, thickness: 0.012, mass: 0.2 },
  worm: { kind: "worm", location },
  spongeRammer: { kind: "spongeRammer", location },
  trailHandspike: { kind: "trailHandspike", location },
} as const satisfies {
  [K in AutoMovieArchetypeLongTool.Kind]: Extract<AutoMovieArchetypeLongTool.IParams, { kind: K }>;
};
