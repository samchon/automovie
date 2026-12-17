
import type {
  IAutoMovieHumanArmF1Lines,
} from "../../native-body/f1-contracts/IAutoMovieHumanArmF1Lines";
import { createHumanArmLineKey } from "../arm-f1-lines-data/createHumanArmLineKey";

/** The forearm from the elbow centre, supinated. */
export const HUMAN_ARM_F1_LINES_FOREARM: readonly IAutoMovieHumanArmF1Lines.IStation[] = [
  {
    site: "forearm 8.7",
    along: 8.7,
    extents: [38.25, 41.49, 25.85, 39.45],
    shoulders: createHumanArmLineKey(0.2987, 0.4933, 0.4871, 0.351),
  },
  {
    site: "forearm 22.7",
    along: 22.7,
    extents: [38.6, 42.99, 22.28, 43.4],
    shoulders: createHumanArmLineKey(0.2764, 0.4399, 0.4078, 0.5027),
  },
  {
    site: "forearm 30.7",
    along: 30.7,
    extents: [38.77, 43.38, 22.72, 45.22],
    shoulders: createHumanArmLineKey(0.292, 0.4739, 0.2871, 0.5009),
  },
  {
    site: "forearm 52.7",
    along: 52.7,
    extents: [38.91, 41.21, 24.59, 46.69],
    shoulders: createHumanArmLineKey(0.3643, 0.5716, 0.1029, 0.4497),
  },
  {
    site: "forearm 60.7",
    along: 60.7,
    extents: [38.77, 39.65, 24.69, 47.18],
    shoulders: createHumanArmLineKey(0.3841, 0.5919, 0.0733, 0.4392),
  },
  {
    site: "forearm 88.7",
    along: 88.7,
    extents: [37.25, 32.92, 23.72, 48.46],
    shoulders: createHumanArmLineKey(0.4319, 0.5958, 0.0181, 0.4392),
  },
  {
    site: "forearm 118.7",
    along: 118.7,
    extents: [36.01, 24.62, 21.73, 45.95],
    shoulders: createHumanArmLineKey(0.4531, 0.5464, 0.0177, 0.4146),
  },
  {
    site: "forearm 174.7",
    along: 174.7,
    extents: [31.95, 16.54, 23.76, 35.06],
    shoulders: createHumanArmLineKey(0.5427, 0.3123, 0.3609, 0.2931),
  },
  {
    site: "forearm 178.7",
    along: 178.7,
    extents: [31.76, 16.49, 23.72, 34.19],
    shoulders: createHumanArmLineKey(0.5451, 0.2857, 0.3949, 0.2851),
  },
  {
    site: "forearm 202.7",
    along: 202.7,
    extents: [30.27, 17.98, 23.22, 27.83],
    shoulders: createHumanArmLineKey(0.5498, 0.154, 0.5846, 0.2332),
  },
  {
    site: "wrist (styloids)",
    along: "wrist",
    extents: [28.57, 23.35, 20.71, 21.94],
    shoulders: createHumanArmLineKey(0.536, 0.1924, 0.5929, 0.2419),
  },
];
