import type { IAutoMovieModelLine, IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelContext } from "./IModelContext";
import type { IModelLaidService } from "./IModelLaidService";
import type { IModelMember } from "./IModelMember";
import { layModelBar } from "./layModelBar";
import { placeModelAnchor } from "./placeModelAnchor";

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
    const from: IAutoMovieVector3 = placeModelAnchor(
      context,
      line.from,
    ).position;
    const to: IAutoMovieVector3 = placeModelAnchor(context, line.to).position;
    const along: IAutoMovieVector3 = normalize(subtract(to, from));
    return layModelBar(
      addScaled(from, along, -overhang(line.from)),
      addScaled(to, along, overhang(line.to)),
      line,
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
