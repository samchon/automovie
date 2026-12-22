import type { IHumanAction } from "../human-action/IHumanAction";
import type { ILayerSpan } from "../human-layers/ILayerSpan";
import type { ISpokenLine } from "../human-speech/ISpokenLine";
import type { IFaceSource } from "./IFaceSource";

/**
 * Part the actions into what moves the body and what shows on the face, so that
 * no body law meets a part that moves no bone. A performer who speaks, or whose
 * layers blink, has a face without any action that shows one.
 */
export function separateFaces(
  actions: readonly IHumanAction[],
  performers: readonly separateFaces.IPerformer[],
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
  for (const { id, layers, ...own } of performers) {
    const eyes: IFaceSource.IEyes[] = [];
    const cadences: IFaceSource.ICadence[] = [];
    for (const { index, layer, start, end, fade } of layers) {
      if (layer.type === "speechCadence")
        cadences.push({ start, end, fade, brow: layer.browScale ?? 0, waiting: layer.pauseBlinks ?? 0 });
      if (layer.type !== "eyes") continue;
      const { blinkRate: rate, saccadeBlinkCoupling: coupled = false } = layer;
      if (rate !== undefined || coupled) eyes.push({ index, start, end, rate, coupled });
    }
    const expressions: readonly IFaceSource.IExpression[] = shown.get(id) ?? [];
    const speech: readonly ISpokenLine[] = lines.filter((line) => line.performer === id);
    if (expressions.length || eyes.length || speech.length)
      faces.push({ ...own, performer: id, expressions, eyes, speech, cadences });
  }
  return { bodies, faces };
}

export namespace separateFaces {
  export interface IPerformer extends Pick<IFaceSource, "seed" | "mix" | "led"> {
    readonly id: string;
    readonly layers: readonly ILayerSpan[];
  }
  export interface IOutput {
    readonly bodies: readonly IHumanAction[];
    readonly faces: readonly IFaceSource[];
  }
}
