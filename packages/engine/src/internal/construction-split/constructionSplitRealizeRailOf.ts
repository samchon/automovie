import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type {
  IAutoMovieResult,
  IAutoMovieConstructionSkinCut,
  IAutoMovieConstructionSplit,
  IAutoMovieConstructionSplitCompose,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineLoftChain } from "../../geometry/AutoMovieEngineLoftChain";
import { CONSTRUCTION_VIEWS_SCALE } from "../solid-construction/CONSTRUCTION_VIEWS_SCALE";
import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";
import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";
import { cutConstructionSplitCompose } from "./cutConstructionSplitCompose";

/*
 * A child's rail from its declaration: its own cut, else the composed end's,
 * else its one station; or the refusal.
 */
export function constructionSplitRealizeRailOf(
  child: IAutoMovieConstructionSplit.IChild,
  face: IConstructionSplitRealizeFace,
  derived: IAutoMovieConstructionSkinCut.ICut | undefined,
  hostBasis: IAutoMovieConstructionSplitCompose.IBasis | null,
  count: number,
): IAutoMovieResult<IConstructionSplitRealizeRail, IAutoMovieGeometryError, null> {
  const [first, last]: [number, number] = face.domain;
  if (child.cut === undefined && derived === undefined) {
    const station: number =
      AutoMovieEngineLoftChain.station(face.chain, child.partEnd) +
      face.into * child.rail * CONSTRUCTION_VIEWS_SCALE;
    if (station <= first || station >= last)
      return refuseGeometry("construction", `the child face ${child.partFace}'s rail at station ${station} mm lies outside its domain [${first}, ${last}] mm`);
    return { success: true, value: { station, at: (): number => station } };
  }
  let made: IAutoMovieConstructionSkinCut.ICut | undefined = derived;
  if (child.cut !== undefined) {
    if (hostBasis === null || face.read === null)
      return refuseGeometry("construction", `the child face ${child.partFace}'s cut has no frame to stand in`);
    const own = cutConstructionSplitCompose(
      child.cut,
      hostBasis,
      face.read,
      count,
    );
    if (!own.success) return own;
    made = own.value;
  }
  const rail: IAutoMovieConstructionSkinCut.ICut = made!;
  if (rail.reach[0] <= first || rail.reach[1] >= last)
    return refuseGeometry("construction", `the child face ${child.partFace}'s rail at stations ${rail.reach[0]} to ${rail.reach[1]} mm leaves its domain [${first}, ${last}] mm`);
  return {
    success: true,
    value: {
      station: (rail.reach[0] + rail.reach[1]) / 2,
      at: (psi: number): number => rail.at(psi)[0],
      cut: rail,
    },
  };
}
