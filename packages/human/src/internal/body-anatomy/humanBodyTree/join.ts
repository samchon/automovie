import type { IAutoMovieConstructionJoin, IAutoMovieConstructionNode, IAutoMovieHumanBodyTree } from "@automovie/interface";
import { AutoMovieHumanConstructionView } from "../../../generation/AutoMovieHumanConstructionView";

export function join(
  host: IAutoMovieConstructionNode,
  fold: IAutoMovieHumanBodyTree.IFold,
  limits: IAutoMovieHumanBodyTree.ILimits,
): IAutoMovieConstructionJoin {
  const width: IAutoMovieConstructionJoin["partWidth"] = {
    type: "fold",
    radius: fold.radius * AutoMovieHumanConstructionView.METRES,
    cap: fold.cap * AutoMovieHumanConstructionView.METRES,
  };
  return {
    type: "join",
    kind: "merge",
    name: `blend.${fold.partFace}.${fold.hostFace}`,
    host,
    part: fold.part,
    seed:
      fold.sourceSeed === undefined
        ? {
            type: "search",
            partFace: fold.partFace,
            hostFace: fold.hostFace,
            phase: fold.search.phase,
            from: fold.search.from,
            to: fold.search.to,
          }
        : {
            type: "point",
            partFace: fold.partFace,
            hostFace: fold.sourceSeed.owner,
            part: {
              station:
                fold.sourceSeed.part.station *
                AutoMovieHumanConstructionView.METRES,
              phase: fold.sourceSeed.part.phase,
            },
            host: {
              station:
                fold.sourceSeed.host.station *
                AutoMovieHumanConstructionView.METRES,
              phase: fold.sourceSeed.host.phase,
            },
          },
    parameter: { type: "phase" },
    partWidth: width,
    hostWidth: width,
    continuity: "G2",
    count: limits.count,
    rows: Math.max(1, Math.ceil((2 * fold.cap) / limits.gap)),
    tolerance: limits.tolerance * AutoMovieHumanConstructionView.METRES,
    grazing: limits.grazing,
  };
}
