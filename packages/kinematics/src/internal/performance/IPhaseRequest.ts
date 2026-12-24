import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPhases,
  IAutoMovieProficiency,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { readDefence } from "../human-strike/readDefence";
import type { IPhaseInputs } from "../phase-clock/IPhaseInputs";

export interface IPhaseRequest {
  readonly entered?: IPhaseInputs["entered"];
  readonly defender?: readDefence.IDefender;
  readonly proficiency?: Context.IData<IAutoMovieProficiency>;
  readonly stimuli?: readonly (readDefence.IStimulus & { performer: string; action: string })[];
  readonly contacts?: readonly { readonly performer: string; readonly action: string; readonly time: number }[];
  readonly sizes?: IPhaseInputs["sizes"];
  readonly sequence: Context.IData<IAutoMovieMotionHumanPhases.ISequence<string, string>>;
  readonly parameters: Readonly<Record<string, number>>;
  readonly start: number;
  readonly cues: readonly Reader.ICue[];
  readonly prior: readonly Reader.IAction[];
}
