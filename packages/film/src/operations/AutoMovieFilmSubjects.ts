import { AutoMovieGeometryService } from "@automovie/geometry";
import type { IAutoMovieLowerServiceNetwork } from "@automovie/interface";

import { mergeContributions as merge } from "../internal/subject-contributions/mergeContributions";

/** Assemble ordered shot inputs from independently staged subjects. */
export namespace AutoMovieFilmSubjects {
  /** Copy nonempty lists in subject order. The entries themselves are borrowed. */
  export const mergeContributions = merge;

  /** Keep an admitted service graph beside its world-space runs for shot queries. */
  export function stageServiceNetwork(
    props: IAutoMovieLowerServiceNetwork.IProps,
  ): IAutoMovieLowerServiceNetwork.IResult {
    const staged = AutoMovieGeometryService.lowerServiceNetwork(props);
    if (!staged.success) return staged;
    return { ...staged, value: { ...staged.value, serviceNetworks: [props.network] } };
  }
}
