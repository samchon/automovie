import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import { QuadrupedBarrel } from "../quadruped-anatomy/QuadrupedBarrel";
import type { QuadrupedEquipmentPlan } from "./QuadrupedEquipmentPlan";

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
export namespace QuadrupedEquipmentBearing {
  /*
   * Seat a neck-parallel rail and connect its midpoint to the beam.
   * Parameter plan: The current complete-equipment preflight, before builder
   * emission.
   * Parameter rig: Canonical neck axis and cylinder radius, metres.
   * Parameter yoke: Already admitted authored yoke dimensions.
   * Parameter beam: The existing real lateral beam's midpoint; its clearance stays
   * unchanged.
   * Parameter color: Display color without a physical-material inference.
   */
  export function yoke(
    plan: QuadrupedEquipmentPlan,
    rig: AutoMovieArchetypeQuadrupedBody.IRig,
    yoke: AutoMovieArchetypeQuadrupedEquipment.IYoke,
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
      rig.neckRadius + yoke.radius,
    );
    const low: number = Math.max(0, yoke.neckAt - yoke.radius);
    const high: number = Math.min(length, yoke.neckAt + yoke.radius);
    const from: IAutoMovieVector3 = point(low);
    const to: IAutoMovieVector3 = point(high);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(from, to),
      0.5,
    );
    plan.rod("yoke-bearing", yoke.radius, from, to, color, yoke.clearance);
    join(
      plan,
      "yoke-bearing-link",
      yoke.radius,
      middle,
      beam,
      color,
      yoke.clearance,
    );

    /*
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

  /*
   * Seat one longitudinal rail on the closed upper flank and join both frame
   * ends.
   * Parameter plan: The current atomic equipment preflight.
   * Parameter rig: The barrel's axis height and oval section, metres.
   * Parameter pack: Already admitted authored pack dimensions and axial fit.
   * Parameter side: The existing side identity used by the frame's real parts.
   * Parameter rail: The corresponding existing upper frame rail's midpoint.
   * Parameter color: Display color without a material-physics inference.
   */
  export function pack(
    plan: QuadrupedEquipmentPlan,
    rig: AutoMovieArchetypeQuadrupedBody.IRig,
    pack: AutoMovieArchetypeQuadrupedEquipment.IPack,
    side: "left" | "right",
    rail: IAutoMovieVector3,
    color: string,
  ): void {
    const centre: IAutoMovieVector3 = {
      x: 0,
      y: rig.back - rig.barrel.halfDepth,
      z: 0,
    };
    const outward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      rail,
      centre,
    );
    const station: IStation = packStation(
      plan,
      rig.barrel,
      outward,
      pack.railRadius,
    );
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(centre, station.point),
      AutoMovieEngineVector3.scale(station.normal, pack.railRadius),
    );
    plan.rod(
      `pack-${side}-bearing`,
      pack.railRadius,
      { ...at, z: -pack.length / 2 },
      { ...at, z: pack.length / 2 },
      color,
      pack.clearance,
    );
    for (const end of [-1, 1] as const)
      join(
        plan,
        `pack-${side}-bearing-link-${end}`,
        pack.railRadius,
        { ...at, z: (end * pack.length) / 2 },
        { ...rail, z: (end * pack.length) / 2 },
        color,
        pack.clearance,
      );
  }

  /*
   * Choose the nearest shared closed-upper-flank vertex that admits a straight
   * link. The common +Z placement maps the primitive's radial XZ plane onto
   * model XY; both ends of the contact use opposite vertices of its same even
   * profile. A link centre must stay at least the sum of radii above the body's
   * tangent plane, because its whole circular section must stay outside that
   * plane.
   */
  function packStation(
    plan: QuadrupedEquipmentPlan,
    section: QuadrupedBarrel.ISection,
    frame: IAutoMovieVector3,
    separation: number,
  ): IStation {
    let selected: IStation | undefined;
    let best: number = -Infinity;
    for (let index: number = 0; index <= QuadrupedBarrel.SIDES / 4; index++) {
      // The drawn barrel's ring vertex on the closed upper flank, and the oval's outward normal there.
      const unit: QuadrupedBarrel.IWrap = QuadrupedBarrel.vertex(index);
      const point: IAutoMovieVector3 = {
        x: Math.sign(frame.x) * section.halfWidth * unit.across,
        y: section.halfDepth * unit.along,
        z: 0,
      };
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
        x: Math.sign(frame.x) * section.halfDepth * unit.across,
        y: section.halfWidth * unit.along,
        z: 0,
      });
      const projection: number = AutoMovieEngineVector3.dot(
        normal,
        AutoMovieEngineVector3.subtract(frame, point),
      );
      if (projection >= separation && projection > best) {
        selected = { point, normal };
        best = projection;
      }
    }
    if (selected === undefined)
      plan.refuse(
        "pack.bearing",
        { frame, separation },
        "no closed-upper-flank barrel ring vertex can connect to the frame without crossing the body's tangent plane",
        "supply frame dimensions with lateral distance at least the body and bearing radii combined",
      );
    return selected;
  }

  /*
   * A bearing's station on the barrel: its vertex and the oval's unit outward
   * normal there, both about the axis.
   */
  interface IStation {
    point: IAutoMovieVector3;
    normal: IAutoMovieVector3;
  }

  /*
   * Coincident axes already join; every positive connecting span is a real rod.
   */
  function join(
    plan: QuadrupedEquipmentPlan,
    id: string,
    radius: number,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    color: string,
    clearance: number,
  ): void {
    if (
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(to, from)) >
      0
    )
      plan.rod(id, radius, from, to, color, clearance);
  }
}
