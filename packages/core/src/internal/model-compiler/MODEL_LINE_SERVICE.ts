import type { IAutoMovieModelLine } from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelLaidService } from "./IModelLaidService";
import type { IModelMember } from "./IModelMember";
import { formModelBar } from "./formModelBar";
import { layModelBar } from "./layModelBar";
import { placeModelAnchor } from "./placeModelAnchor";
import { reuseModelForm } from "./reuseModelForm";
import { spanModelLine } from "./spanModelLine";

/** Builds a taut line at rest, with what it runs on beyond a holding site. */
export const MODEL_LINE_SERVICE: IModelLaidService<IAutoMovieModelLine> = {
  reads: (line: IAutoMovieModelLine): IModelLaidService.IReads => ({
    anchors: [line.from, line.to],
  }),
  lay: (
    context: IModelContext,
    _: IModelMember,
    line: IAutoMovieModelLine,
  ): IModelLaidService.ILaid => {
    if (
      line.length !== undefined &&
      !(line.length >= 0 && line.length < Infinity)
    )
      throw new Error(`its rest length of ${line.length} is no length`);
    const [from, to] = spanModelLine(
      placeModelAnchor(context, line.from).position,
      placeModelAnchor(context, line.to).position,
      [overhang(line.from), overhang(line.to)],
    );
    return layModelBar(from, to, line, (length: number) =>
      reuseModelForm(context, "line", { line, length }, () =>
        formModelBar(line, length),
      ),
    );
  },
};

function overhang(end: IAutoMovieModelLine.IEnd): number {
  if (end.overhang === undefined) return 0;
  if (!(end.overhang >= 0 && end.overhang < Infinity))
    throw new Error(`its overhang of ${end.overhang} is no length`);
  if (end.contact === undefined)
    throw new Error("only a joint or site holds a line short of its end");
  return end.overhang;
}
