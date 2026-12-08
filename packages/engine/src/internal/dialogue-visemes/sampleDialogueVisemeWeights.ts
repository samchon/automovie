import type {
  AutoMovieViseme,
  IAutoMovieDialogueMouthRange,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import type { AutoMovieEngineSound } from "../../sound/AutoMovieEngineSound";
import { COARTICULATION } from "./COARTICULATION";

export function sampleDialogueVisemeWeights(
  props: AutoMovieEngineSound.IVisemeFrame,
): IAutoMovieHumanVisemeWeights {
  if (props.fps <= 0)
    throw new Error("dialogue viseme frame and rate must be positive");
  const { ranges }: typeof props.timeline = props.timeline;

  // Time constants in frames, so distances in frames divide them directly.
  function tau(viseme: AutoMovieViseme): number {
    return (
      (COARTICULATION.timeConstantSeconds[viseme] ??
        COARTICULATION.defaultTimeConstantSeconds) * props.fps
    );
  }
  function magnitude(viseme: AutoMovieViseme): number {
    return (
      COARTICULATION.magnitude[viseme] ??
      COARTICULATION.defaultMagnitude
    );
  }
  const dominance: Map<AutoMovieViseme, number> = new Map();
  function add(viseme: AutoMovieViseme, distance: number): void {
    dominance.set(
      viseme,
      (dominance.get(viseme) ?? 0) +
        magnitude(viseme) * Math.exp(-distance / tau(viseme)),
    );
  }

  const first: IAutoMovieDialogueMouthRange | undefined = ranges[0];
  const last: IAutoMovieDialogueMouthRange | undefined = ranges.at(-1);
  if (first === undefined || last === undefined) return { sil: 1 };
  add("sil", Math.max(0, props.frame - first.startFrame));
  add("sil", Math.max(0, last.endFrame - props.frame));
  for (const range of ranges)
    add(
      range.viseme,
      Math.abs(props.frame - (range.startFrame + range.endFrame) / 2),
    );

  let total: number = 0;
  for (const value of dominance.values()) total += value;
  const weights: IAutoMovieHumanVisemeWeights = {};
  for (const [viseme, value] of dominance) weights[viseme] = value / total;
  return weights;
}
