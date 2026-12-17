
import type {
  IAutoMovieHumanArmF1Lines,
} from "../../native-body/f1-contracts/IAutoMovieHumanArmF1Lines";
import { createHumanArmLineKey } from "../arm-f1-lines-data/createHumanArmLineKey";

/**
 * The hand from the wrist zero (extracted to the distal palm; the knuckles
 * and their arc drawn).
 */
export const HUMAN_ARM_F1_LINES_HAND: readonly IAutoMovieHumanArmF1Lines.IStation[] = [
  {
    site: "hand 3.4",
    along: 3.4,
    extents: [28.02, 23.81, 20.29, 21.64],
    shoulders: createHumanArmLineKey(0.5713, 0.1893, 0.5686, 0.2365),
  },
  {
    site: "hand 5.4",
    along: 5.4,
    extents: [27.97, 24.0, 20.07, 21.68],
    shoulders: createHumanArmLineKey(0.5895, 0.1817, 0.5556, 0.2294),
  },
  {
    site: "hand 19.4",
    along: 19.4,
    extents: [30.71, 26.47, 19.49, 21.95],
    shoulders: createHumanArmLineKey(0.7349, 0.1051, 0.4418, 0.1794),
  },
  {
    site: "hand 33.4",
    along: 33.4,
    extents: [35.18, 33.19, 20.19, 23.87],
    shoulders: createHumanArmLineKey(0.8256, 0.1057, 0.4219, 0.1431),
  },
  {
    site: "hand 57.4",
    along: 57.4,
    extents: [41.17, 44.29, 22.5, 24.84],
    shoulders: createHumanArmLineKey(0.8709, 0, 0.3833, 0.1134),
  },
  {
    site: "hand 65.4",
    along: 65.4,
    extents: [43.7, 47.81, 23.66, 24.68],
    shoulders: createHumanArmLineKey(0.8743, 0, 0.2695, 0.105),
  },
  {
    site: "hand 72.6 (distal palm)",
    along: 72.6,
    extents: [45.88, 49.01, 24.66, 24.82],
    shoulders: createHumanArmLineKey(0.8843, 0, 0.0719, 0.0929),
  },
  {
    site: "knuckles (drawn)",
    along: "knuckles",
    extents: [30.5, 46.0, 15.5, 15.5],
    shoulders: createHumanArmLineKey(0.43, 0.43, 0.43, 0.43),
  },
  {
    site: "knuckle arc (drawn)",
    along: 102,
    extents: [24.0, 37.0, 12.0, 12.5],
    shoulders: createHumanArmLineKey(0.4, 0.4, 0.4, 0.4),
  },
];
