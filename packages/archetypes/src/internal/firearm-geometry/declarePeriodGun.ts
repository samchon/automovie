import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { combine } from "../model-laws/combine";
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
  lock: IFirearmMechanism<Id>,
  id: string,
): IAutoMovieModelDeclaration<
  StagePeriodGunConstructionContact | Id,
  StagePeriodGunConstructionDimension
> {
  const wood: string = "#6b4a2f";
  const steel: string = "#55595f";
  const { overall, barrel, depth, width, radius, pull, mass } = profile;
  const breech: number = combine([1, overall], [-1, barrel]);
  const wrist: number = combine([1, pull], [-1, 0.12]);
  // The barrel's rear end, read in the model's axes.
  const rear = { part: "barrel", align: { y: "min" }, axes: "model" } as const;
  return {
    id,
    name: profile.name,
    dimensions: {
      family: profile.name,
      units: { length: "m", barrel: "m", mass: "kg" },
      values: { length: overall, barrel, mass },
      choices: {},
      bands: {},
      figures: {},
    },
    parts: [
      {
        id: "stock",
        color: wood,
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
        density: 0.6,
        shape: {
          type: "box",
          width: combine([0.6, width]),
          height: 0.035,
          depth: combine([1, barrel], [-1, 0.08]),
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
        parent: { ...rear, offset: { y: -0.02 } },
        child: { part: "fore-stock", align: { z: "min" } },
      },
      {
        parent: { part: null, offset: { y: -0.045, z: pull } },
        child: { part: "trigger" },
      },
      ...lock.connections,
    ],
    joints: [
      {
        // The silhouette's trigger has no travel.
        id: "trigger",
        kind: "trigger",
        at: {
          part: "trigger",
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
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
          offset: { z: combine([0.4, barrel]) },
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
          part: "barrel",
          align: { y: "max" },
          axes: "model",
          offset: { y: -0.04, z: -0.15 },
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
