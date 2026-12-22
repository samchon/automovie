import type { IAutoMovieMotionFacialMixPolicy } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IFaceSource } from "./IFaceSource";

/**
 * Part the actions into what moves the body and what shows on the face, so that
 * no body law meets a part that moves no bone.
 */
export function separateFaces(
  actions: readonly IHumanAction[],
  mix: (performer: string) => IAutoMovieMotionFacialMixPolicy | undefined,
): separateFaces.IOutput {
  const shown: Map<string, IFaceSource.IExpression[]> = new Map();
  const bodies: IHumanAction[] = actions.map((action): IHumanAction => {
    const { row, parts } = action;
    const body: IHumanAction.Part[] = [];
    for (const [index, part] of parts.entries()) {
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
  return {
    bodies,
    faces: Array.from(shown, ([performer, expressions]): IFaceSource =>
      ({ performer, mix: mix(performer), expressions })),
  };
}

export namespace separateFaces {
  export interface IOutput {
    readonly bodies: readonly IHumanAction[];
    readonly faces: readonly IFaceSource[];
  }
}
