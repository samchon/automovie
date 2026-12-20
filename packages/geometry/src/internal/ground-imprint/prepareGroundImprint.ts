import type {
  IAutoMovieConstraintError,
  IAutoMovieMotionGround,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { admitGroundImprintContacts } from "./admitGroundImprintContacts";
import { prepareGroundImprintHistory } from "./prepareGroundImprintHistory";
import { readNoGroundImprint } from "./readNoGroundImprint";

/**
 * Permanently lower the sample columns under each admitted press.
 *
 * Positive-depth presses require full compression and disjoint, simple
 * rectilinear XZ outlines. Supply each corner as an integer times the grid
 * spacing. Each outline encloses an interior grid vertex. Boundary vertices
 * keep their original height. Bilinear interpolation blends each lowered
 * vertex with its neighbours. The normal is unknown on the closed outline.
 * Author a wheel track as fixed sections with their own start times.
 *
 * Uniform pressure times compliance gives depth up to the material cap
 * (FHWA NHI-05-037 §4.4, Winkler foundation). That depth prescribes the
 * irreversible column lowering in Sumner, O'Brien and Hodgins 1999 §3.2,
 * in the full-compression case. Presses whose displacement would require
 * further erosion are refused. The displacement slope equals the actual
 * surface slope on level ground.
 *
 * A contact is fully pressed at its start and sunk through its half-open
 * interval. The surface keeps the impression after release. A contact that
 * makes no impression and an unknown contact index both read zero.
 * All seconds share one spatial index. Where footprints touch, the earliest
 * authored press that has started owns the shared edge or corner sample.
 *
 * @param props The support, material and ordered contacts on one clock.
 * @returns Prepared readers or the material and contact errors in input order.
 */
export function prepareGroundImprint(
  props: AutoMovieGeometryGroundImprint.IProps,
): IAutoMovieResult.ISuccess<AutoMovieGeometryGroundImprint.IPrepared, IAutoMovieConstraintError> | IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  const admitted = admitGroundImprintContacts(props, "compressed");
  if (!admitted.success) return admitted;
  const { stamps, prints, sinks } = admitted.value;
  const ground: IAutoMovieMotionGround = props.ground;
  return {
    success: true,
    value: {
      at:
        stamps.length === 0
          ? (): IAutoMovieMotionGround => ground
          : prepareGroundImprintHistory(ground, stamps),
      prints,
      sunk: (contact: number): ((t: number) => number) =>
        sinks[contact] ?? readNoGroundImprint,
    },
  };
}
