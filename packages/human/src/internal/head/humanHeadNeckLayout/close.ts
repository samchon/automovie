import type { IAutoMovieHumanHeadNeckCurves, IAutoMovieHumanHeadNeckLayout } from "@automovie/interface";
import { AutoMovieHumanHeadNeckCurves } from "../../../generation/AutoMovieHumanHeadNeckCurves";

export function close(
  prepared: IAutoMovieHumanHeadNeckLayout.IOutput,
): IAutoMovieHumanHeadNeckLayout.IOutput {
  if (prepared.lowerClosure !== undefined) {
    if (
      prepared.lowerClosure.definition !== prepared.definition ||
      prepared.lowerClosure.curves !== prepared.layout.neck.curves
    )
      throw new Error(
        "Neck lower closure belongs to a different generating definition",
      );
    return prepared;
  }
  if (prepared.definition === null) return prepared;
  const started: number = performance.now();
  const work: IAutoMovieHumanHeadNeckCurves.IWork = {
    ...prepared.milliseconds.neckWork!,
  };
  const curves: IAutoMovieHumanHeadNeckCurves.IOutput =
    AutoMovieHumanHeadNeckCurves.close(prepared.definition, work);
  return {
    ...prepared,
    lowerClosure: { definition: prepared.definition, curves },
    layout: { ...prepared.layout, neck: { ...prepared.layout.neck, curves } },
    milliseconds: {
      ...prepared.milliseconds,
      neckOriginal:
        prepared.milliseconds.neckOriginal + performance.now() - started,
      neckWork: work,
    },
  };
}
