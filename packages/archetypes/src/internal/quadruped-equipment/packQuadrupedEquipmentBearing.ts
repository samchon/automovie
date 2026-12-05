import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import type { IQuadrupedBarrelSection } from "../quadruped-anatomy/IQuadrupedBarrelSection";
import type { IQuadrupedBarrelWrap } from "../quadruped-anatomy/IQuadrupedBarrelWrap";
import { QUADRUPED_BARREL_SIDES } from "../quadruped-anatomy/QUADRUPED_BARREL_SIDES";
import { vertexQuadrupedBarrel } from "../quadruped-anatomy/vertexQuadrupedBarrel";
import type { QuadrupedEquipmentPlan } from "./QuadrupedEquipmentPlan";

import { joinQuadrupedEquipmentBearing } from "./joinQuadrupedEquipmentBearing";

/**
 * Seat one longitudinal rail on the closed upper flank and join both frame
 * ends.
 * Parameter plan: The current atomic equipment preflight.
 * Parameter rig: The barrel's axis height and oval section, metres.
 * Parameter pack: Already admitted authored pack dimensions and axial fit.
 * Parameter side: The existing side identity used by the frame's real parts.
 * Parameter rail: The corresponding existing upper frame rail's midpoint.
 * Parameter color: Display color without a material-physics inference.
 */
export function packQuadrupedEquipmentBearing(
  plan: QuadrupedEquipmentPlan,
  rig: AutoMovieArchetypeQuadrupedBody.IRig,
  packQuadrupedEquipmentBearing: AutoMovieArchetypeQuadrupedEquipment.IPack,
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
    packQuadrupedEquipmentBearing.railRadius,
  );
  const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.add(centre, station.point),
    AutoMovieEngineVector3.scale(station.normal, packQuadrupedEquipmentBearing.railRadius),
  );
  plan.rod(
    `pack-${side}-bearing`,
    packQuadrupedEquipmentBearing.railRadius,
    { ...at, z: -packQuadrupedEquipmentBearing.length / 2 },
    { ...at, z: packQuadrupedEquipmentBearing.length / 2 },
    color,
    packQuadrupedEquipmentBearing.clearance,
  );
  for (const end of [-1, 1] as const)
    joinQuadrupedEquipmentBearing(
      plan,
      `pack-${side}-bearing-link-${end}`,
      packQuadrupedEquipmentBearing.railRadius,
      { ...at, z: (end * packQuadrupedEquipmentBearing.length) / 2 },
      { ...rail, z: (end * packQuadrupedEquipmentBearing.length) / 2 },
      color,
      packQuadrupedEquipmentBearing.clearance,
    );
}

/**
 * Choose the nearest shared closed-upper-flank vertex that admits a straight
 * link. The common +Z placement maps the primitive's radial XZ plane onto
 * model XY; both ends of the contact use opposite vertices of its same even
 * profile. A link centre must stay at least the sum of radii above the body's
 * tangent plane, because its whole circular section must stay outside that
 * plane.
 */
function packStation(
  plan: QuadrupedEquipmentPlan,
  section: IQuadrupedBarrelSection,
  frame: IAutoMovieVector3,
  separation: number,
): IStation {
  let selected: IStation | undefined;
  let best: number = -Infinity;
  for (let index: number = 0; index <= QUADRUPED_BARREL_SIDES / 4; index++) {
    // The drawn barrel's ring vertex on the closed upper flank, and the oval's outward normal there.
    const unit: IQuadrupedBarrelWrap = vertexQuadrupedBarrel(index);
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

/**
 * A bearing's station on the barrel: its vertex and the oval's unit outward
 * normal there, both about the axis.
 */
interface IStation {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}
