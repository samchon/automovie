import type {
  AutoMovieFacialControlChannel,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieExpressionJoint,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import { VISEMES } from "../dialogue-visemes/VISEMES";
import { FACIAL_CHANNEL_PROJECTION } from "../expression-channels/FACIAL_CHANNEL_PROJECTION";
import type { IFaceShapes } from "../expression-channels/IFaceShapes";
import { projectFacialChannels } from "../expression-channels/projectFacialChannels";
import type { IExpressionChannels } from "./IExpressionChannels";
import { visemeChannels } from "./visemeChannels";

/** What a face has to show an expression and speech with. */
interface IFace {
  readonly expressionJoints?: readonly IAutoMovieExpressionJoint[];
  readonly visemeJoints?: readonly IAutoMovieVisemeJoint[];

  /** Whether the face has a shape of its own for every sound. */
  readonly visemeTargets?: boolean;

  /** The channels past ARKit's 52 that this face has shapes of its own for. Absent: none. */
  readonly facialChannels?: readonly AutoMovieFacialControlChannel[];
}

/**
 * Prepare the reading of an expression and of speech as weights and joint turns.
 *
 * @param shapes The shapes that the face makes for expressions and sounds.
 */
export function prepareExpression({
  expressionJoints = [], visemeJoints = [], visemeTargets, facialChannels = [],
}: IFace, shapes: IFaceShapes): (
  expression: IAutoMovieExpression | null,
  visemes?: IAutoMovieHumanVisemeWeights,
  effort?: number,
) => IExpressionChannels {
  function unit(value: number): number {
    return Math.min(1, Math.max(0, value));
  }
  const owned = new Set(visemeJoints.map((row) => row.joint));
  const shared = expressionJoints.map((row) => owned.has(row.joint));
  const voiced: ReadonlySet<string> = new Set([
    "jawOpen",
    ...expressionJoints.filter((_, i) => shared[i]).map((row) => row.channel),
  ]);
  const shaped: ReadonlySet<AutoMovieFacialControlChannel> = new Set(
    facialChannels,
  );
  return (expression, visemes, effort = 1): IExpressionChannels => {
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
    let share = 0;
    if (visemes) for (const [key, value] of Object.entries(visemes))
      if (key !== "sil") share += unit(value ?? 0);
    share = Math.min(1, share);
    const joints: number[] = [];
    for (const [i, row] of expressionJoints.entries())
      joints.push((weights.get(row.channel) ?? 0) * (shared[i] ? 1 - share : 1));
    for (const row of visemeJoints)
      joints.push(unit(visemes?.[row.viseme] ?? 0) * (row.joint === "jaw" ? effort : 1));
    if (visemeTargets) for (const key of VISEMES)
      if (key !== "sil")
        weights.set("viseme_" + key, unit(visemes?.[key] ?? 0));
    // As far as a sound is spoken the voice holds the jaw and the tongue, so lips
    // that must close do close. The shapes of the lips add to the face's own.
    if (visemes && share > 0) {
      for (const channel of voiced) {
        const own = weights.get(channel);
        if (own !== undefined) weights.set(channel, own * (1 - share));
      }
      const spoken = visemeChannels(visemes, shapes);
      const open = spoken.get("jawOpen");
      if (!visemeTargets) for (const [channel, total] of spoken)
        add(channel, channel === "jawOpen" ? total * effort : total);
      else if (open !== undefined && effort !== 1 && !owned.has("jaw"))
        add("jawOpen", open * (effort - 1));
    }
    return { weights, joints, unmapped };
  };
}
