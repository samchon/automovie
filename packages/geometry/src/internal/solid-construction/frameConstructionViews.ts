import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionAxis,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewAxis } from "../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";
import { AutoMovieGeometryViewAxis } from "../../geometry/surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewOutline } from "../../geometry/surface/AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewParallelAxis } from "../../geometry/surface/AutoMovieGeometryViewParallelAxis";
import { findViewRollFaults } from "../view-loft-inputs/findViewRollFaults";
import { rollViewAxis } from "../view-loft-inputs/rollViewAxis";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";
import { findOriginStationFaults } from "./findOriginStationFaults";
import { pointConstructionViews } from "./pointConstructionViews";
import { vectorConstructionViews } from "./vectorConstructionViews";

/**
 * Prepare a declared axis in millimetres, admitting the section stations in
 * metres that its caller will read.
 */
export function frameConstructionViews(
  axis: IAutoMovieConstructionAxis,
  stations: readonly number[] = [],
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  switch (axis.type) {
    case "straight":
      return AutoMovieGeometryViewAxis.straight(
        pointConstructionViews(axis.origin),
        vectorConstructionViews(axis.u),
        vectorConstructionViews(axis.v),
      );
    case "level": {
      if (axis.origin === null)
        return { success: true, value: AutoMovieGeometryViewAxis.horizontal() };
      const { x, z } = axis.origin;
      const across: IAutoMovieViewPart.IOutline = AutoMovieGeometryViewOutline.scale(
        x, CONSTRUCTION_VIEWS_SCALE, CONSTRUCTION_VIEWS_SCALE,
      );
      return addFaults(
        AutoMovieGeometryViewAxis.level(
          across,
          z === x
            ? across
            : AutoMovieGeometryViewOutline.scale(
                z, CONSTRUCTION_VIEWS_SCALE, CONSTRUCTION_VIEWS_SCALE,
              ),
        ),
        findOriginStationFaults("level", { x, z }, stations),
      );
    }
    case "curved":
      return AutoMovieGeometryViewAxis.minimal(
        axis.knots.map(
          (k): IAutoMovieViewAxis.IAxisKnot => ({
            station: k.station * CONSTRUCTION_VIEWS_SCALE,
            point: pointConstructionViews(k.point),
          }),
        ),
        vectorConstructionViews(axis.u),
        axis.step * CONSTRUCTION_VIEWS_SCALE,
      );
    case "jointed": {
      const base: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> =
        AutoMovieGeometryViewAxis.jointed(
          axis.centres.map(pointConstructionViews),
          axis.halves.map((h: number): number => h * CONSTRUCTION_VIEWS_SCALE),
          vectorConstructionViews(axis.up),
        );
      if (axis.roll === undefined) return base;
      const from: number = axis.roll.from * CONSTRUCTION_VIEWS_SCALE;
      const to: number = axis.roll.to * CONSTRUCTION_VIEWS_SCALE;
      const up: AutoMovieVector3Tuple = vectorConstructionViews(axis.roll.up);
      return base.success
        ? rollViewAxis(base.value, from, to, up)
        : addFaults(base, findViewRollFaults(from, to, up));
    }
    case "parallel":
      return addFaults(
        AutoMovieGeometryViewParallelAxis.from(axis),
        findOriginStationFaults("parallel", axis.origin, stations),
      );
  }
}

/** Refuse an axis for faults found beside its own, keeping its warnings. */
function addFaults(
  axis: IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null>,
  faults: readonly IAutoMovieGeometryError[],
): IAutoMovieResult<IAutoMovieViewAxis.IAxis, IAutoMovieGeometryError, null> {
  if (faults.length === 0) return axis;
  return {
    success: false,
    value: null,
    errors: axis.success ? [...faults] : [...axis.errors, ...faults],
    ...(axis.warnings && { warnings: axis.warnings }),
  };
}
