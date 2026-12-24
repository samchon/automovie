import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionInterval,
  IAutoMovieMotionHumanPosturalMood as Mood,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ILayerSpan } from "../human-layers/ILayerSpan";
import type { ISpokenLine } from "../human-speech/ISpokenLine";
import type { IFaceSource } from "./IFaceSource";

/**
 * Part the actions into what moves the body and what shows on the face, so that
 * no body law meets a part that moves no bone. A performer who speaks, whose
 * layers blink or whose carriage is tense has a face without any action that
 * shows one.
 *
 * @param interval The film's interval.
 */
export function separateFaces(
  actions: readonly IHumanAction[],
  performers: readonly separateFaces.IPerformer[],
  interval: IAutoMovieMotionInterval,
  lines: readonly ISpokenLine[] = [],
): separateFaces.IOutput {
  const shown: Map<string, IFaceSource.IExpression[]> = new Map();
  const bodies: IHumanAction[] = actions.map((action): IHumanAction => {
    const { row, parts } = action;
    const body: IHumanAction.Part[] = [];
    for (const [index, part] of parts.entries()) {
      if (part.type === "speak") continue;
      if (part.type !== "expression") {
        body.push(part);
        continue;
      }
      const expressions: IFaceSource.IExpression[] = shown.get(row.performer) ?? [];
      expressions.push({ row, index, part });
      shown.set(row.performer, expressions);
    }
    return body.length === parts.length ? action : { ...action, parts: body };
  });
  const faces: IFaceSource[] = [];
  for (const { id, layers, mood, ...own } of performers) {
    const eyes: IFaceSource.IEyes[] = [];
    const cadences: IFaceSource.ICadence[] = [];
    const tensions: IFaceSource.ITension[] = [];
    function wear(
      { facialTension: activation = 0, blend }: Pick<Mood, "facialTension" | "blend">,
      { start, end, fade }: Pick<ILayerSpan, "start" | "end" | "fade">,
    ): void {
      if (activation > 0)
        tensions.push({ start, end, fade, activation, blend });
    }
    if (mood) wear(mood, { ...interval, fade: 0 });
    for (const span of layers) {
      const { index, layer, start, end, fade } = span;
      if (layer.type === "posturalMood") wear(layer.mood, span);
      if (layer.type === "speechCadence")
        cadences.push({ start, end, fade, brow: layer.browScale ?? 0, waiting: layer.pauseBlinks ?? 0 });
      if (layer.type !== "eyes") continue;
      const { blinkRate: rate, saccadeBlinkCoupling: coupled = false, doubleBlinks: doubled = 0, cognitiveLoad: held = 0 } = layer;
      if (rate !== undefined || coupled)
        eyes.push({ index, start, end, rate, coupled, doubled, held });
    }
    const expressions: readonly IFaceSource.IExpression[] = shown.get(id) ?? [];
    const speech: readonly ISpokenLine[] = lines.filter(
      (line) => line.performer === id,
    );
    if (expressions.length || eyes.length || speech.length || tensions.length)
      faces.push({ ...own, performer: id, expressions, eyes, speech, cadences, tensions });
  }
  return { bodies, faces };
}

export namespace separateFaces {
  export interface IPerformer extends Pick<
    IFaceSource,
    "seed" | "mix" | "led"
  > {
    readonly id: string;

    /** The carriage of the performer's style, worn over the whole film. */
    readonly mood?: Context.IData<Mood>;
    readonly layers: readonly ILayerSpan[];
  }
  export interface IOutput {
    readonly bodies: readonly IHumanAction[];
    readonly faces: readonly IFaceSource[];
  }
}
