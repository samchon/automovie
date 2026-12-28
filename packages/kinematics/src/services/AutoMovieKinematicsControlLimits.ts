import { exclusiveControls } from "../internal/staged-motion/exclusiveControls";

/**
 * Concurrency-limit interval evaluation over played controls (B10).
 */
export namespace AutoMovieKinematicsControlLimits {
  export const check = exclusiveControls;
  export type IProps = exclusiveControls.IProps;
  export type IResult = exclusiveControls.IResult;
  export type IBreach = exclusiveControls.IBreach;
  export type IUnresolved = exclusiveControls.IUnresolved;
}
