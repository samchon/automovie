import type {
  IAutoMovieConstructionJoin,
  IAutoMovieConstructionNode,
  IAutoMovieConstructionParameter,
  IAutoMovieHumanBodyTree,
} from "@automovie/interface";

import { HUMAN_CONSTRUCTION_VIEW_METRES } from "../../construction/construction-view/HUMAN_CONSTRUCTION_VIEW_METRES";

/**
 * A fold's join node on a host subtree.
 *
 * @param host The subtree built so far.
 * @param fold The joined subtree and its fold.
 * @param limits The trace limits.
 * @param parameter The coordinate along the closed intersection.
 * @returns The join node, metres.
 */
export function humanBodyTreeJoin(
  host: IAutoMovieConstructionNode,
  fold: IAutoMovieHumanBodyTree.IFold,
  limits: IAutoMovieHumanBodyTree.ILimits,
  parameter: IAutoMovieConstructionParameter = { type: "phase" },
): IAutoMovieConstructionJoin {
  const width: IAutoMovieConstructionJoin["partWidth"] = {
    type: "fold",
    radius: fold.radius * HUMAN_CONSTRUCTION_VIEW_METRES,
    cap: fold.cap * HUMAN_CONSTRUCTION_VIEW_METRES,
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
            ...(fold.search.phases === undefined ? {} : { phases: fold.search.phases }),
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
                HUMAN_CONSTRUCTION_VIEW_METRES,
              phase: fold.sourceSeed.part.phase,
            },
            host: {
              station:
                fold.sourceSeed.host.station *
                HUMAN_CONSTRUCTION_VIEW_METRES,
              phase: fold.sourceSeed.host.phase,
            },
          },
    parameter,
    partWidth: width,
    hostWidth: width,
    continuity: "G2",
    count: limits.count,
    rows: Math.max(1, Math.ceil((2 * fold.cap) / limits.gap)),
    tolerance: limits.tolerance * HUMAN_CONSTRUCTION_VIEW_METRES,
    grazing: limits.grazing,
  };
}
