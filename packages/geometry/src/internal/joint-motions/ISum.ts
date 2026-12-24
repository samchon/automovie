import type {
  IAutoMovieHelperBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerm } from "./ITerm";

export interface ISum {
  joint: string;
  helper: IAutoMovieHelperBone | null;
  terms: ITerm[];
  moved: boolean;
  flexion: number;
  abduction: number;
  twist: number;
  translation: IAutoMovieVector3;
}
