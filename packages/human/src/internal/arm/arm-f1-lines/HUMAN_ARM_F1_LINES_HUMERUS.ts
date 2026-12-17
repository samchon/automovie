
import type {
  IAutoMovieHumanArmF1Lines,
} from "../../native-body/f1-contracts/IAutoMovieHumanArmF1Lines";
import { createHumanArmLineKey } from "../arm-f1-lines-data/createHumanArmLineKey";

/** The upper arm from GH. */
export const HUMAN_ARM_F1_LINES_HUMERUS: readonly IAutoMovieHumanArmF1Lines.IStation[] = [
  {
    site: "rail (axilla level)",
    along: "axilla level",
    extents: [39.16, 56.57, 56.09, 26.57],
    shoulders: createHumanArmLineKey(0.2493, 0.2795, 0.5228, 0.42),
  },
  {
    site: "humerus 78.8",
    along: 78.8,
    extents: [39.31, 56.78, 56.31, 26.67],
    shoulders: createHumanArmLineKey(0.2493, 0.2795, 0.5228, 0.42),
  },
  {
    site: "humerus 88.8",
    along: 88.8,
    extents: [37.05, 58.08, 55.22, 26.94],
    shoulders: createHumanArmLineKey(0.2334, 0.3017, 0.5313, 0.3948),
  },
  {
    site: "humerus 112.8",
    along: 112.8,
    extents: [31.91, 59.44, 51.65, 29.23],
    shoulders: createHumanArmLineKey(0.2144, 0.3575, 0.5484, 0.4254),
  },
  {
    site: "humerus 156.8",
    along: 156.8,
    extents: [29.05, 56.24, 46.59, 34.04],
    shoulders: createHumanArmLineKey(0.244, 0.4195, 0.457, 0.4397),
  },
  {
    site: "humerus 184.8",
    along: 184.8,
    extents: [29.31, 52.99, 43.98, 35.99],
    shoulders: createHumanArmLineKey(0.2638, 0.4702, 0.376, 0.4176),
  },
  {
    site: "humerus 218.8",
    along: 218.8,
    extents: [29.46, 48.97, 37.4, 37.47],
    shoulders: createHumanArmLineKey(0.3328, 0.5133, 0.3685, 0.2485),
  },
  {
    site: "humerus 236.8",
    along: 236.8,
    extents: [30.84, 46.45, 33.18, 36.87],
    shoulders: createHumanArmLineKey(0.392, 0.5474, 0.4091, 0.076),
  },
  {
    site: "humerus 252.8",
    along: 252.8,
    extents: [34.66, 42.62, 30.49, 35.07],
    shoulders: createHumanArmLineKey(0.4182, 0.6104, 0.4504, 0.0968),
  },
  {
    site: "elbow (epicondyles, olecranon)",
    along: "elbow",
    extents: [37.18, 40.95, 28.14, 37.14],
    shoulders: createHumanArmLineKey(0.3496, 0.6274, 0.4887, 0.2297),
  },
];
