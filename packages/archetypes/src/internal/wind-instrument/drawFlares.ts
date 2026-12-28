import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { drawFlare } from "./drawFlare";

/** The turned walls of a model, each drawn from the stations of its own cells. */
export function drawFlares<Id extends string, D extends string>(
  { parts }: IAutoMovieModelDeclaration<Id, D>,
  finishes: Readonly<Record<string, Parameters<typeof drawFlare<D>>[1]>>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] {
  return parts.flatMap(({ id, shape }) => {
    const finish = finishes[id];
    return finish && shape.type === "tube"
      ? [{ part: id, form: drawFlare<D>(shape.stations, finish) }]
      : [];
  });
}
