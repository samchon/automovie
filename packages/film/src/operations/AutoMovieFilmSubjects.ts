import { AutoMovieGeometryService } from "@automovie/geometry";
import type { IAutoMovieLowerServiceNetwork } from "@automovie/interface";

import { mergeContributions as merge } from "../internal/subject-contributions/mergeContributions";

/** Assemble ordered shot inputs from independently staged subjects. */
export namespace AutoMovieFilmSubjects {
  /** Copy nonempty lists in subject order. The entries themselves are borrowed. */
  export const mergeContributions = merge;

  /** Keep a service graph beside its world-space runs for shot queries, with what is wrong in it. */
  export function stageServiceNetwork(
    props: IAutoMovieLowerServiceNetwork.IProps,
  ): IAutoMovieLowerServiceNetwork.IResult {
    const staged = AutoMovieGeometryService.lowerServiceNetwork(props);
    return {
      ...staged,
      value: { ...staged.value, serviceNetworks: [props.network] },
    };
  }
}
