import {
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  type IAutoMovieValidateExpression,
  type IAutoMovieViolationAppendRangeSink,
} from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";

/**
 * Admit intensity/weight ranges and duplicate ARKit channels.
 */
export function validateExpression<
  Sink extends IAutoMovieViolationAppendRangeSink,
>(props: IAutoMovieValidateExpression.IInjectedProps<Sink>): Sink;
export function validateExpression(
  props: IAutoMovieValidateExpression.IInput & {
    collector?: AutoMovieEngineViolationCollector;
  },
): AutoMovieEngineViolationCollector;
export function validateExpression(
  props: IAutoMovieValidateExpression.IInput & {
    collector?: IAutoMovieViolationAppendRangeSink;
  },
): IAutoMovieViolationAppendRangeSink {
  const path: string = props.path ?? "$input";
  const collector: IAutoMovieViolationAppendRangeSink =
    props.collector ?? new AutoMovieEngineViolationCollector();
  const {
    expression,
  }: {
    expression: IAutoMovieExpression;
    path?: string;
    collector?: IAutoMovieViolationAppendRangeSink;
  } = props;

  collector.range(`${path}.intensity`, expression.intensity, 0, 1, "intensity");

  const seen: Set<string> = new Set<string>();
  (expression.blendshapes ?? []).forEach(
    (c: IAutoMovieBlendshapeChannel, i: number): void => {
      const cp: string = `${path}.blendshapes[${i}]`;
      collector.range(`${cp}.weight`, c.weight, 0, 1, "weight");
      if (seen.has(c.channel))
        collector.push(
          "type",
          `${cp}.channel`,
          `ARKit channel "${c.channel}" is set more than once`,
          c.channel,
        );
      seen.add(c.channel);
    },
  );

  return collector;
}
