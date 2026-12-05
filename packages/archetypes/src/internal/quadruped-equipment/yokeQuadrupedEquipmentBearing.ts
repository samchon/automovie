import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import type { QuadrupedEquipmentPlan } from "./QuadrupedEquipmentPlan";

import { joinQuadrupedEquipmentBearing } from "./joinQuadrupedEquipmentBearing";

/*
 * Visible body-bearing rails connecting the body to its clear frame.
 *
 * Each rail is a real finite cylinder tangent along a positive axial interval
 * to the neck cylinder or the barrel's cylindrical trajectory. These coarse line
 * contacts establish a geometric support path, not compliant padding, a
 * pressure distribution, restraint or a rated dynamic load capacity. Pack
 * contacts use the barrel hull's ring vertices, so the analytic oval and its
 * displayed polygonal trajectory both meet.
 */
/**
 * Seat a neck-parallel rail and connect its midpoint to the beam.
 * Parameter plan: The current complete-equipment preflight, before builder
 * emission.
 * Parameter rig: Canonical neck axis and cylinder radius, metres.
 * Parameter yoke: Already admitted authored yoke dimensions.
 * Parameter beam: The existing real lateral beam's midpoint; its clearance stays
 * unchanged.
 * Parameter color: Display color without a physical-material inference.
 */
export function yokeQuadrupedEquipmentBearing(
  plan: QuadrupedEquipmentPlan,
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
  yokeQuadrupedEquipmentBearing: AutoMovieArchetypeQuadrupedEquipment.IYoke,
  beam: IAutoMovieVector3,
  color: string,
): void {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    rig.poll,
    rig.neck,
  );
  const length: number = AutoMovieEngineVector3.length(axis);
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    axis,
    1 / length,
  );
  const normal: IAutoMovieVector3 = {
    x: 0,
    y: direction.z,
    z: -direction.y,
  };
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    normal,
    rig.neckRadius + yokeQuadrupedEquipmentBearing.radius,
  );
  const low: number = Math.max(0, yokeQuadrupedEquipmentBearing.neckAt - yokeQuadrupedEquipmentBearing.radius);
  const high: number = Math.min(length, yokeQuadrupedEquipmentBearing.neckAt + yokeQuadrupedEquipmentBearing.radius);
  const from: IAutoMovieVector3 = point(low);
  const to: IAutoMovieVector3 = point(high);
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(from, to),
    0.5,
  );
  plan.rod("yoke-bearing", yokeQuadrupedEquipmentBearing.radius, from, to, color, yokeQuadrupedEquipmentBearing.clearance);
  joinQuadrupedEquipmentBearing(
    plan,
    "yoke-bearing-link",
    yokeQuadrupedEquipmentBearing.radius,
    middle,
    beam,
    color,
    yokeQuadrupedEquipmentBearing.clearance,
  );

  /**
   * An axis station and the shared tangency normal define each endpoint.
   */
  function point(station: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        rig.neck,
        AutoMovieEngineVector3.scale(direction, station),
      ),
      offset,
    );
  }
}
