import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionHumanVariationProfiled,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareVariationProfile } from "../internal/motion-compiler/variation/prepareVariationProfile";
import { defaultsValue } from "../internal/defaults/defaultsValue";
import { varyCoordination } from "../internal/motion-compiler/variation/varyCoordination";

/** Compile a variation request before the performer is known. */
export namespace AutoMovieMotionVariationCompiler {
  /** Select a service now and read the body or skill only at binding. */
  export function compile(
    query: IAutoMovieMotionHumanVariation.IProfileQuery,
  ): IBinder<IAutoMovieMotionHumanVariationProfiled>;
  export function compile(
    query: IAutoMovieMotionHumanVariation.ICoordinationQuery,
  ): IBinder<IAutoMovieMotionHumanVariation.ICoordinated>;
  /**
   * Read a default for the occurrence: its override, else the entry scaled by
   * the body or the load, else the entry as stated, with the use to report.
   */
  export function compile(
    query: IAutoMovieMotionHumanVariation.IDefaultQuery,
  ): IBinder<IAutoMovieMotionHumanDefault.IValued>;
  export function compile(
    query: IAutoMovieMotionHumanVariation.IQuery,
  ): IBinder<
    | IAutoMovieMotionHumanVariationProfiled
    | IAutoMovieMotionHumanVariation.ICoordinated
    | IAutoMovieMotionHumanDefault.IValued
  >;
  export function compile(
    query: IAutoMovieMotionHumanVariation.IQuery,
  ): IBinder<
    | IAutoMovieMotionHumanVariationProfiled
    | IAutoMovieMotionHumanVariation.ICoordinated
    | IAutoMovieMotionHumanDefault.IValued
  > {
    switch (query.type) {
      case "profile":
        return (context) => prepareVariationProfile(context.body, query.props);
      case "coordination":
        return (context) => varyCoordination(context, query.props);
      case "default":
        return (context) => ({ success: true, value: defaultsValue(context, query.props) });
    }
  }

  type IBinder<T> = (
    context: IAutoMovieMotionHumanActionContext,
  ) => IAutoMovieResult<T, IAutoMovieMotionError, null>;
}
