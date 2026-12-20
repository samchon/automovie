/** Installation and scale readings for the two test specimens. */
export const MIRROR_INPUTS = {
  wall: {
    location: { file: "src/executable/cases/internal/MIRROR_INPUTS.ts", line: 3, column: 3 },
    kind: "wall", bottom: 40 * 0.0254, mass: 9,
  },
  cheval: {
    location: { file: "src/executable/cases/internal/MIRROR_INPUTS.ts", line: 7, column: 3 },
    kind: "cheval", panel: 0.03, foot: 0.04, mass: 10,
  },
} as const;
