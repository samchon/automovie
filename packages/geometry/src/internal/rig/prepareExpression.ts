import type {
  AutoMovieFacialControlChannel,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMovieExpressionJoint,
} from "@automovie/interface";

import { FACIAL_CHANNEL_PROJECTION } from "../expression-channels/FACIAL_CHANNEL_PROJECTION";
import type { IFaceShapes } from "../expression-channels/IFaceShapes";
import { projectFacialChannels } from "../expression-channels/projectFacialChannels";
import type { IExpressionChannels } from "./IExpressionChannels";

/** What a face has to show an expression with. */
interface IFace {
  readonly expressionJoints?: readonly IAutoMovieExpressionJoint[];

  /** The channels past ARKit's 52 that this face has shapes of its own for. Absent: none. */
  readonly facialChannels?: readonly AutoMovieFacialControlChannel[];
}

/**
 * Prepare the reading of an expression as weights and joint turns.
 *
 * @param shapes The shapes that the face makes for expressions.
 */
export function prepareExpression({
  expressionJoints = [], facialChannels = [],
}: IFace, shapes: IFaceShapes): (
  expression: IAutoMovieExpression | null,
) => IExpressionChannels {
  function unit(value: number): number {
    return Math.min(1, Math.max(0, value));
  }
  const shaped: ReadonlySet<AutoMovieFacialControlChannel> = new Set(
    facialChannels,
  );
  return (expression): IExpressionChannels => {
    // The face's own extra shapes return to rest when nothing states them.
    const weights = new Map<string, number>(
      facialChannels.map((channel) => [channel, 0]),
    );
    let unmapped: IExpressionChannels["unmapped"] = [];
    function add(name: string, weight: number): void {
      weights.set(name, unit((weights.get(name) ?? 0) + weight));
    }
    if (expression) {
      for (const shown of [expression, expression.leaving]) {
        if (!shown || shown.preset === "neutral") continue;
        const intensity = unit(shown.intensity);
        weights.set(shown.preset, intensity);
        for (const [name, factor] of shapes.presets[shown.preset] ??
          [])
          add(name, intensity * factor);
      }
      const lacking: IAutoMovieBlendshapeChannel[] = [];
      for (const row of expression.blendshapes ?? [])
        if (
          row.channel in FACIAL_CHANNEL_PROJECTION &&
          !shaped.has(row.channel)
        )
          lacking.push({ channel: row.channel, weight: unit(row.weight) });
        else weights.set(row.channel, unit(row.weight));
      // What the face has no shape for plays on its neighbours, over what they show.
      if (lacking.length) {
        const projected = projectFacialChannels(lacking, () => false);
        for (const { channel, weight } of projected.channels)
          add(channel, weight);
        unmapped = projected.unmapped;
      }
    }
    return {
      weights,
      joints: expressionJoints.map((row) => weights.get(row.channel) ?? 0),
      unmapped,
    };
  };
}
