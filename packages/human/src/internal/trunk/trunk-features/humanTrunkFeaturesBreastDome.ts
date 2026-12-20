import { AutoMovieGeometryIllinois, AutoMovieGeometrySplineCurve } from "@automovie/geometry";
import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkFeature,
  IAutoMovieHumanTrunkFeatureFrame,
  IAutoMovieHumanTrunkFeatures,
} from "@automovie/interface";

import { humanBreastDomeCreate } from "../../chest/breast-dome/humanBreastDomeCreate";
import { humanBreastFootprintCreate } from "../../chest/breast-footprint/humanBreastFootprintCreate";
import { humanBreastFrameCreate } from "../../chest/breast-frame/humanBreastFrameCreate";
import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkQuadrantPhase } from "../trunk-quadrant/humanTrunkQuadrantPhase";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";

/**
 * The breast's dome in its own frame.
 *
 * @param col The column.
 * @param sites The landmark heights and tapes.
 * @param controls The wall section at bust height, shared with the footprint.
 * @returns The left breast as a height field.
 */
export function humanTrunkFeaturesBreastDome(
  col: IAutoMovieHumanTrunkColumn.IColumn,
  sites: IAutoMovieHumanTrunkFeatures.ISites,
  controls: readonly number[] = humanTrunkRingControls(col.at(sites.bust)),
): IAutoMovieHumanTrunkFeature {
  const target: number = sites.bustSpan / 2;
  const lower: number = sites.bust - sites.fold;
  if (!(Number.isFinite(target) && target > 0))
    throw new RangeError("Bust span must be finite and positive.");
  if (
    !(Number.isFinite(lower) &&
    lower > 0 &&
    Number.isFinite(sites.projection) &&
    sites.projection >= 0)
  )
    throw new RangeError("Expected a positive bust-to-fold height and nonnegative projection in mm.");

  // ISO 8559-1 bust span measures the projected skin points. At the wall
  // attachment the local lateral coordinate is zero, but the dome's tilted
  // normal contributes projection * axis.z to the skin's lateral position.
  function at(t: number): IAutoMovieHumanTrunkFeatureFrame.IFrame {
    const [x, z, dx, dz] = AutoMovieGeometrySplineCurve.evaluate(
      controls,
      HUMAN_TRUNK_QUADRANT_ORDER,
      t,
    );
    return humanBreastFrameCreate({
      apex: [x, sites.bust, z],
      tangent: [dx, dz],
    });
  }
  function residual(frame: IAutoMovieHumanTrunkFeatureFrame.IFrame): number {
    return frame.origin[2] + frame.axis[2] * sites.projection - target;
  }
  // Solve on the front quadrant, using a sub-nanometre numerical residual
  // in mm. Illinois may return its last iterate, so recheck the actual seat.
  const tolerance: number = 1e-9;
  const limit: number = humanTrunkQuadrantPhase(
    HUMAN_TRUNK_GUIDES_KNOT.midAxillary,
  );
  const t: number | null = AutoMovieGeometryIllinois.root(
    (phase: number): number => residual(at(phase)),
    0,
    limit,
    tolerance,
    48,
  );
  if (t === null || !(t > 0 && t < limit))
    throw new RangeError("Bust span has no attachment inside the front quadrant.");
  const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame = at(t);
  if (!(Math.abs(residual(frame)) <= tolerance))
    throw new RangeError("Bust span did not close on the measured wall.");

  return humanBreastDomeCreate({
    frame,
    footprint: humanBreastFootprintCreate(frame.origin[2], lower),
    projection: sites.projection,
  });
}
