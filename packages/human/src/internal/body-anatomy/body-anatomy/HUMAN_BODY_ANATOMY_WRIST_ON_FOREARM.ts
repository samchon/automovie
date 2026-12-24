/**
 * The wrist's skin breadth and depth at stylion, as shares of the forearm tape.
 *
 * Twice the half axes of Perry et al. 2021 (Front. Robot. AI 8:576783, Table 3,
 * supination) at the distal end of the radiale-to-stylion run, `x = 1`. They
 * scanned six subjects and taped the forearm at the elbow crease.
 */
export const HUMAN_BODY_ANATOMY_WRIST_ON_FOREARM: {
  readonly breadth: number;
  readonly depth: number;
} = {
  breadth: 2 * (0.1713 - 0.199 - 0.0535 + 0.1922),
  depth: 2 * (0.3329 - 0.5798 + 0.2068 + 0.1156),
};
