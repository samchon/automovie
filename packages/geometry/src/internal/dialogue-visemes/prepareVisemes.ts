import type {
  AutoMovieViseme,
  IAutoMovieDialogueMouthRange,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import { COARTICULATION } from "./COARTICULATION";

/**
 * Prepare a line's mouth: a reader of the coarticulated viseme weights, which
 * sum to 1, at any frame of the line's clock. The mouth is silent before the
 * first range and after the last.
 *
 * @param ranges The timed visemes, in order and without overlap.
 * @param fps Frames per second of the line's clock.
 */
export function prepareVisemes(
  ranges: readonly Readonly<IAutoMovieDialogueMouthRange>[],
  fps: number,
): (frame: number) => IAutoMovieHumanVisemeWeights {
  const first: Readonly<IAutoMovieDialogueMouthRange> | undefined = ranges[0];
  const last: Readonly<IAutoMovieDialogueMouthRange> | undefined = ranges.at(-1);
  if (first === undefined || last === undefined) return (): IAutoMovieHumanVisemeWeights => ({ sil: 1 });

  // Time constants in frames, so distances in frames divide them directly.
  function tau(viseme: AutoMovieViseme): number {
    return (COARTICULATION.timeConstantSeconds[viseme] ?? COARTICULATION.defaultTimeConstantSeconds) * fps;
  }
  const silence: number = tau("sil");
  const targets: readonly {
    readonly viseme: AutoMovieViseme;
    /** The stretch over which the mouth holds the viseme's whole dominance. */
    readonly from: number;
    readonly until: number;
    readonly tau: number;
    readonly magnitude: number;
  }[] = ranges.map(({ viseme, startFrame, endFrame }) => {
    const middle: number = (startFrame + endFrame) / 2;
    // A pause is silent over its whole length, as the time around the line is.
    const settling: number = viseme === "sil" ? 0 : COARTICULATION.settlingTimeConstants * tau(viseme);
    return {
      viseme,
      from: Math.min(middle, startFrame + settling),
      until: Math.max(middle, endFrame - settling),
      tau: tau(viseme),
      magnitude: COARTICULATION.magnitude[viseme] ?? COARTICULATION.defaultMagnitude,
    };
  });
  return (frame): IAutoMovieHumanVisemeWeights => {
    const dominance: Map<AutoMovieViseme, number> = new Map();
    function add(viseme: AutoMovieViseme, value: number): void {
      dominance.set(viseme, (dominance.get(viseme) ?? 0) + value);
    }
    add("sil", Math.exp(-Math.max(0, frame - first.startFrame) / silence));
    add("sil", Math.exp(-Math.max(0, last.endFrame - frame) / silence));
    for (const { viseme, from, until, tau: decay, magnitude } of targets)
      add(viseme, magnitude * Math.exp(-Math.max(0, from - frame, frame - until) / decay));

    let total: number = 0;
    for (const value of dominance.values()) total += value;
    const weights: IAutoMovieHumanVisemeWeights = {};
    for (const [viseme, value] of dominance) weights[viseme] = value / total;
    return weights;
  };
}
