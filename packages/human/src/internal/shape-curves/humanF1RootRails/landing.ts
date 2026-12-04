import type { AutoMovieHumanF1RootRails } from "../../../generation/AutoMovieHumanF1RootRails";

import { arm } from "./arm";
import { nose } from "./nose";

type ILanding = AutoMovieHumanF1RootRails.ILanding;

export const landing: ILanding = {
  get arm(): number {
    return Math.max(...arm);
  },
  leg: 6,
  breast: 1,
  get nose(): number {
    return Math.min(...nose);
  },
};
