import type {
  IAutoMovieConstructionSplit,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type {
  IAutoMovieConstructionSkinCut,
} from "../../geometry/construction/IAutoMovieConstructionSkinCut";
import type {
  IAutoMovieConstructionSplitCompose,
} from "../../geometry/construction/IAutoMovieConstructionSplitCompose";
import { AutoMovieGeometryLoftChain } from "../../geometry/loft/AutoMovieGeometryLoftChain";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IPreparedConstructionSkinCut } from "../construction-skin/IPreparedConstructionSkinCut";
import type { IConstructionSplitRealizeFace } from "./IConstructionSplitRealizeFace";
import type { IConstructionSplitRealizeRail } from "./IConstructionSplitRealizeRail";
import { cutConstructionSplitCompose } from "./cutConstructionSplitCompose";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;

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
  preparedDerived?: IPreparedConstructionSkinCut,
): IAutoMovieResult<IConstructionSplitRealizeRail, IAutoMovieGeometryError, null> {
  const [first, last]: IConstructionSplitRealizeFace["domain"] = face.domain;
  if (child.cut === undefined && derived === undefined) {
    const station: number =
      AutoMovieGeometryLoftChain.station(face.chain, child.partEnd) +
      face.into * child.rail * CONSTRUCTION_VIEWS_SCALE;
    if (station <= first || station >= last)
      return refuseGeometry("construction", `the child face ${child.partFace}'s rail at station ${station} mm lies outside its domain [${first}, ${last}] mm`, {
        path: "$input.child.rail",
        value: child.rail,
        expected: `A rail whose station lies strictly inside (${first}, ${last}) mm.`,
        fix: "Choose a rail distance inside the child face.",
      });
    return {
      success: true,
      value: {
        station,
        at: (): ReturnType<IConstructionSplitRealizeRail["at"]> => ({
          success: true,
          value: station,
        }),
      },
    };
  }
  let made: IAutoMovieConstructionSkinCut.ICut | undefined = derived;
  let preparedCut: IPreparedConstructionSkinCut | undefined = preparedDerived;
  let warnings: readonly IAutoMovieGeometryError[] | undefined;
  if (child.cut !== undefined) {
    if (hostBasis === null || face.read === null)
      return refuseGeometry("construction", `the child face ${child.partFace}'s cut has no frame to stand in`, {
        path: "$input.child.cut.frame",
        value: child.cut.frame,
        expected: "The admitted host and child frames.",
        fix: "Supply the end frames for the declared cut.",
      });
    const preparedSlot: { value: IPreparedConstructionSkinCut | null } = {
      value: null,
    };
    const own: ReturnType<typeof cutConstructionSplitCompose> = cutConstructionSplitCompose(
      child.cut,
      hostBasis,
      face.read,
      count,
      preparedSlot,
    );
    if (!own.success) return own;
    warnings = own.warnings;
    made = own.value;
    preparedCut = preparedSlot.value ?? undefined;
  }
  const rail: IAutoMovieConstructionSkinCut.ICut = made!;
  if (rail.reach.minimum <= first || rail.reach.maximum >= last)
    return {
      ...refuseGeometry("construction", `the child face ${child.partFace}'s rail at stations ${rail.reach.minimum} to ${rail.reach.maximum} mm leaves its domain [${first}, ${last}] mm`, {
        path: "$input.cut.reach",
        value: rail.reach,
        expected: `A cut strictly inside (${first}, ${last}) mm.`,
        fix: "Move the cut away from the ends of the child face.",
      }),
      ...(warnings === undefined ? {} : { warnings }),
    };
  const readers: IPreparedConstructionSkinCut | undefined = preparedCut;
  const at = (psi: number): ReturnType<IConstructionSplitRealizeRail["at"]> => {
    if (readers !== undefined) {
      const root = readers.pointAt(psi);
      return root.success ? { ...root, value: root.value.station } : root;
    }
    const root: ReturnType<typeof rail.at> = rail.at(psi);
    return root.success ? { ...root, value: root.value.station } : root;
  };
  return {
    success: true,
    ...(warnings === undefined ? {} : { warnings }),
    value: {
      station: (rail.reach.minimum + rail.reach.maximum) / 2,
      at,
      cut: rail,
      ...(readers === undefined ? {} : { preparedCut: readers }),
    },
  };
}
