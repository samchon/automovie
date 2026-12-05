import type { IAutoMovieBodyMeasure, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeDensity } from "../../core/AutoMovieArchetypeDensity";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

import type { IArmourProfileProfile } from "./IArmourProfileProfile";
import { ARMOUR_PROFILE_TORSO } from "./ARMOUR_PROFILE_TORSO";

/**
 * Resolve a whole record and admitted body's exact existing fitting
 * dimensions.
 */
export function createArmourProfile(
  kind: AutoMovieArchetypeArmour.Kind,
  model: AutoMovieArchetypeArmour.Model,
  dimensions: Readonly<
    Partial<Record<AutoMovieArchetypeArmour.Dimension, number>>
  >,
  measure?: Partial<IAutoMovieBodyMeasure>,
): IArmourProfileProfile {
  const record: IAutoMovieVector3 = {
    x: dimensions.width!,
    y: dimensions.height!,
    z: dimensions.depth!,
  };
  const plate: number = dimensions.thickness ?? 0;
  const pad: number = dimensions.pad ?? 0;
  const fitted: boolean = measure !== undefined;
  let outer: IAutoMovieVector3 = { ...record };
  if (measure !== undefined) {
    if (kind.endsWith("Helmet")) {
      const radius: number = measure.headRadius! + pad + plate;
      outer = { x: 2 * radius, y: 2 * radius, z: 2 * radius };
    } else if (kind === "cuirass" || kind === "mail")
      outer = {
        x: measure.chestBreadth! + 2 * plate,
        y:
          kind === "mail"
            ? record.y
            : measure.shoulderHeight! - measure.waistHeight!,
        z: measure.chestDepth! + 2 * plate,
      };
    else {
      const radius: number =
        (kind === "greave" ? measure.shankRadius! : measure.forearmRadius!) +
        plate;
      outer = {
        x: 2 * radius,
        y:
          kind === "greave"
            ? measure.shank!
            : kind === "vambrace"
              ? measure.forearm!
              : measure.hand!,
        z: 2 * radius,
      };
    }
  }
  const wall: number =
    kind === "mail"
      ? mailWall(outer, record.x, dimensions.mass!, fitted)
      : plate;
  if (kind === "mail" && fitted)
    outer = { ...outer, x: outer.x + 2 * wall, z: outer.z + 2 * wall };
  const inner: IAutoMovieVector3 = {
    x: outer.x - 2 * wall,
    y: outer.y,
    z: outer.z - 2 * wall,
  };
  if (wall <= 0 || inner.x <= 0 || inner.z <= 0 || outer.y <= 0)
    refuse(
      kind,
      "the selected record or fitting boundary cannot contain a positive actual wall",
    );
  return { kind, model, fitted, record, outer, inner, plate, pad, wall };
}

/**
 * The shirt's torso/neck/side/sleeve coverage is shared with ArmourTorso.
 */
function mailWall(
  size: IAutoMovieVector3,
  spread: number,
  mass: number,
  fitted: boolean,
): number {
  const breadth: number = fitted ? size.x : size.x * ARMOUR_PROFILE_TORSO.breadthShare;
  const depth: number = size.z;
  const sleeve: number = (spread - breadth) / 2;
  const widthRate: number = fitted ? 2 : 0;
  const depthRate: number = fitted ? 0 : -2;
  const frontHeight: number =
    size.y * (1 - ARMOUR_PROFILE_TORSO.neckBreadthShare * ARMOUR_PROFILE_TORSO.neckHeightShare);
  const sleeveHeight: number = size.y * ARMOUR_PROFILE_TORSO.sleeveHeightShare;
  const sideHeight: number = size.y - sleeveHeight;
  const a: number =
    2 * breadth * frontHeight +
    2 * sideHeight * depth +
    4 * sleeve * sleeveHeight +
    4 * sleeve * depth;
  const b: number =
    2 * widthRate * frontHeight +
    2 * sideHeight * depthRate -
    2 * widthRate * sleeveHeight +
    4 * sleeve * depthRate -
    2 * widthRate * depth;
  const volume: number = mass / AutoMovieArchetypeDensity.STEEL;
  // A negative discriminant leaves the mass no wall at this coverage.
  const discriminant: number = a * a + 4 * b * volume;
  const wall: number | null =
    discriminant < 0 ? null : (2 * volume) / (a + Math.sqrt(discriminant));
  if (
    wall === null ||
    wall <= 0 ||
    sleeve <= 0 ||
    wall >= sleeveHeight / 2 ||
    (!fitted && 2 * wall >= Math.min(breadth, depth)) ||
    (fitted && breadth + 2 * wall >= spread)
  )
    refuse(
      "mail",
      "the record mass at the declared steel density cannot fit this shirt coverage with a positive cavity and sleeve opening",
    );
  return wall;
}

/**
 * Geometrically impossible data remains an actionable producer refusal.
 */
function refuse(kind: AutoMovieArchetypeArmour.Kind, reason: string): never {
  throw new AutoMovieArchetypeRefusal({
    kind: "parameter",
    archetype: "armour",
    axis: "measure",
    value: kind,
    feasible: null,
    reason,
    fix: "supply fitting dimensions compatible with the selected record and its real wall geometry",
  });
}
