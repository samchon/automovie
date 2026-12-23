import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LONG_GUN_TRIGGER } from "../stage-mechanisms/LONG_GUN_TRIGGER";
import type { IStagePeriodGunConstructionProfile } from "../stage-prop-geometry/IStagePeriodGunConstructionProfile";
import type { StagePeriodGunConstructionContact } from "../stage-prop-geometry/StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";

/**
 * An inert period long-arm along `+Z` from its butt plate at the origin, the
 * barrel's line at `y = 0`: the stock, the wrist, the fore-stock and the barrel
 * of one museum record, with the trigger under the wrist.
 *
 * @param lock The gun's own lock and its contacts.
 */
export function declarePeriodGun<Id extends string>(
  profile: IStagePeriodGunConstructionProfile,
  lock: IFirearmMechanism<Id, StagePeriodGunConstructionDimension>,
  location: IAutoMovieCompilerLocation,
  id: string,
): IAutoMovieModelDeclaration<
  StagePeriodGunConstructionContact | Id,
  StagePeriodGunConstructionDimension
> {
  const wood: string = "#6b4a2f";
  const steel: string = "#55595f";
  const { overall, barrel, depth, width, radius, pull, mass } = profile;
  const breech: number = overall - barrel;
  const wrist: number = pull - 0.12;
  // The barrel's rear end, read in the model's axes.
  const rear = { part: "barrel", align: { y: "min" }, axes: "model" } as const;
  return {
    type: "model",
    location,
    id,
    name: profile.name,
    draw: {
      family: profile.name,
      units: { length: "m", barrel: "m", mass: "kg" },
      fixed: { length: overall, barrel, mass },
    },
    parts: [
      {
        id: "stock",
        color: wood,
        // Authored, against the other parts: a shaped wooden stock beside steel.
        density: 0.6,
        shape: { type: "box", width, height: depth, depth: wrist },
      },
      {
        id: "wrist",
        color: wood,
        shape: {
          type: "strut",
          radius: 0.018,
          from: { part: null, offset: { y: -0.02, z: wrist } },
          to: { ...rear, offset: { y: -0.01 } },
        },
      },
      {
        id: "fore-stock",
        color: wood,
        // Authored, against the other parts: a shaped wooden stock beside steel.
        density: 0.6,
        shape: {
          type: "box",
          width: 0.6 * width,
          height: 0.035,
          depth: barrel - 0.08,
        },
      },
      {
        id: "barrel",
        color: steel,
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { z: breech } },
          to: { part: null, offset: { z: overall } },
        },
      },
      {
        id: "trigger",
        color: steel,
        shape: { type: "box", width: 0.008, height: 0.02, depth: 0.006 },
      },
      ...lock.parts,
    ],
    connections: [
      {
        parent: { part: null, offset: { y: 0.02 } },
        child: { part: "stock", align: { y: "max", z: "min" } },
      },
      {
        parent: { ...rear, offset: { y: -0.02 }, turn: {} },
        child: { part: "fore-stock", align: { z: "min" } },
      },
      {
        parent: { part: null, offset: { y: -0.045, z: pull } },
        child: { part: "trigger", align: { z: "max" } },
      },
      ...lock.connections,
    ],
    joints: [
      {
        id: "trigger",
        kind: "trigger",
        at: {
          part: "trigger",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: LONG_GUN_TRIGGER,
        carries: ["trigger"],
        rides: null,
      },
      ...lock.joints,
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "wrist",
          axes: "model",
          offset: { y: -0.015 },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: 0.036,
        length: 0.09,
      },
      {
        id: "foreEnd",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "fore-stock",
          align: { z: "min" },
          offset: { z: 0.4 * barrel },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 0.04,
        length: 0.12,
      },
      {
        id: "butt",
        kind: "surface",
        direction: "normal",
        at: {
          part: "stock",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "muzzle",
        kind: "socket",
        at: {
          part: "barrel",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        // The swivels hang under the fore-stock's front and the butt's toe line.
        id: "slingFront",
        kind: "socket",
        at: {
          part: "fore-stock",
          align: { y: "min", z: "max" },
          offset: { z: -0.07 },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "slingRear",
        kind: "socket",
        at: {
          part: "stock",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      ...lock.sites,
    ],
    physics: { mass, material: "wood" },
  };
}
