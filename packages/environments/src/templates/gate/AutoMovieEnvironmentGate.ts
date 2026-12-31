import type {
  IAutoMovieEnvironmentControlLimit,
  IAutoMoviePartPlacement,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import { declareGate } from "../../internal/templates/declareGate";

export namespace AutoMovieEnvironmentGate {
  export interface IThreshold extends Omit<IAutoMovieEnvironmentControlLimit.IMember, "thing"> {
    /** Name individual thresholds or use keyed copies for a repeated threshold. */
    readonly placement: IAutoMoviePartPlacement.IFramed & {
      readonly use: { readonly course?: never };
    };
  }

  export interface IProps {
    readonly id: string;
    readonly thresholds: readonly [IThreshold, IThreshold, ...IThreshold[]];
    readonly maxActive: number;
  }

  /** Limit the number of supplied thresholds that can be open together. */
  export function compose(props: IProps): IAutoMoviePartSpace {
    return declareGate(props);
  }
}
