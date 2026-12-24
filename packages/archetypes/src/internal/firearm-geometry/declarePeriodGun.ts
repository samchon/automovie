import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { chamferedSection } from "../authored-measures/chamferedSection";
import { touching } from "../contact-surfaces/touching";
import { circleOutline } from "../device-parts/circleOutline";
import { rectangleOutline } from "../device-parts/rectangleOutline";
import { LONG_GUN_TRIGGER } from "../stage-mechanisms/LONG_GUN_TRIGGER";
import type { IStagePeriodGunBuild } from "../stage-prop-geometry/IStagePeriodGunBuild";
import type { IStagePeriodGunSizes } from "../stage-prop-geometry/IStagePeriodGunSizes";
import type { StagePeriodGunConstructionContact } from "../stage-prop-geometry/StagePeriodGunConstructionContact";
import type { StagePeriodGunConstructionDimension } from "../stage-prop-geometry/StagePeriodGunConstructionDimension";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareBoredTube } from "./declareBoredTube";
import { placeAlongGun } from "./placeAlongGun";

/**
 * An inert period long-arm along `+Z` from its butt plate at the origin, the
 * barrel's line at `y = 0`: the stock, which tapers from the butt to the wrist,
 * the wrist, the fore-stock and the bored barrel, with the trigger under them.
 *
 * @param name The model's name.
 * @param lock The gun's own lock and its contacts.
 * @param channel The ramrod's channel through the fore-stock: its radius and
 *   its line below the barrel's.
 */
export function declarePeriodGun<Id extends string>(
  name: string,
  sizes: Readonly<IStagePeriodGunSizes>,
  build: Readonly<IStagePeriodGunBuild>,
  lock: IFirearmMechanism<Id, Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string,
  channel?: Readonly<{ radius: number; below: number }>,
): IAutoMovieModelDeclaration<
  StagePeriodGunConstructionContact | Id,
  Dimension
> {
  const { woodColor: wood, steelColor: steel } = build;
  const { overall, barrel, depth, width, mass } = sizes;
  const breech: number = overall - barrel;
  const wrist: number = build.pull - build.handRoom;
  const middle: number = build.comb - 0.5 * depth;
  const half = { width: 0.5 * width, chamfer: 0.12 * width };
  // The fore-stock's upper face lies in the barrel's wall, clear of its bore.
  const bed: number = -0.5 * (build.radius + 0.5 * build.bore);
  const fore: number = 0.5 * (bed - build.foreDrop);
  // The barrel's rear end, read in the model's axes.
  const rear = { part: "barrel", align: { y: "min" }, axes: "model" } as const;
  return {
    type: "model",
    location,
    id,
    name,
    draw: {
      family: name,
      units: { length: "m", barrel: "m", mass: "kg" },
      fixed: { length: overall, barrel, mass },
    },
    parts: [
      {
        id: "stock",
        color: wood,
        density: build.density,
        // From the butt's middle at its own origin to the wrist.
        shape: {
          type: "loft",
          outer: [
            ...[0, build.butt].map((z) =>
              chamferedSection<Dimension>(
                "xy",
                z,
                half.width,
                0.5 * depth,
                half.chamfer,
              ),
            ),
            chamferedSection<Dimension>(
              "xy",
              wrist,
              build.wristRadius,
              build.wristRadius,
              0.5 * build.wristRadius,
              { x: 0, other: -build.wristDrop - middle },
            ),
          ],
        },
      },
      {
        id: "wrist",
        color: wood,
        density: build.density,
        shape: {
          type: "strut",
          radius: build.wristRadius,
          from: { part: null, offset: { y: -build.wristDrop, z: wrist } },
          to: { ...rear, offset: { y: -0.5 * build.wristDrop } },
        },
      },
      {
        id: "fore-stock",
        color: wood,
        density: build.density,
        shape: {
          type: "extrusion",
          outer: rectangleOutline<Dimension>(
            build.foreWidth * width,
            bed + build.foreDrop,
          ),
          holes:
            channel === undefined
              ? []
              : [
                  circleOutline<Dimension>(CORNER * channel.radius, {
                    x: 0,
                    y: -channel.below - fore,
                  }),
                ],
          depth: barrel - build.foreShort,
        },
      },
      declareBoredTube<Dimension>(
        "barrel",
        steel,
        build.radius,
        build.bore,
        build.plug,
        barrel,
      ),
      {
        id: "trigger",
        color: steel,
        shape: { type: "box", ...build.trigger },
      },
      ...lock.parts,
    ],
    connections: [
      {
        parent: { part: null, offset: { y: middle } },
        child: { part: "stock" },
      },
      placeAlongGun<Dimension>("barrel", 0, breech),
      {
        parent: { ...rear, offset: { y: fore }, turn: {} },
        child: { part: "fore-stock", align: { z: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: -build.triggerDrop, z: build.pull },
        },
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
    sites: touching([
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
        aperture: 2 * build.wristRadius,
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
        aperture: build.foreHold,
        length: 0.12,
      },
      {
        id: "butt",
        kind: "surface",
        direction: "normal",
        at: {
          part: "stock",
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
        depth: barrel - build.plug,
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
          offset: { z: 0.5 * build.butt },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      ...lock.sites,
    ]),
    rig: lock.rig,
    physics: { mass, material: "wood" },
  };
}

type Dimension = StagePeriodGunConstructionDimension;

/** The sixteen sides of a round hole pass its circle when its corners stand off this share. */
const CORNER: number = 1.02;
