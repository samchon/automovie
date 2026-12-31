import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { chamferedSection } from "../authored-measures/chamferedSection";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { circleHole } from "../device-parts/circleHole";
import { rectangleOutline } from "../device-parts/rectangleOutline";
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
  colors: Readonly<Record<"stock" | "steel", string>>,
  lock: IFirearmMechanism<Id, Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string,
  channel?: Readonly<{ radius: IAutoMovieModelDeclaration.IBind<number, Dimension>; below: IAutoMovieModelDeclaration.IBind<number, Dimension> }>,
): IAutoMovieModelDeclaration<
  StagePeriodGunConstructionContact | Id,
  Dimension
> {
  const { stock: wood, steel } = colors;
  const { overall, barrel, depth, width, mass } = sizes;
  const tube = quantity<Dimension>("barrel");
  const breech = difference<Dimension>(quantity<Dimension>("length"), tube);
  const wrist = difference<Dimension>(build.pull, build.handRoom);
  const middle = difference<Dimension>(build.comb, scaled<Dimension>(0.5, depth));
  const half = { width: scaled<Dimension>(0.5, width), chamfer: scaled<Dimension>(build.chamfer, width) };
  // The fore-stock's upper face lies in the barrel's wall, clear of its bore.
  const inner = scaled<Dimension>(0.5, build.bore);
  const bed = scaled<Dimension>(-0.5, sum<Dimension>(build.radius, inner));
  const fore = scaled<Dimension>(0.5, difference<Dimension>(bed, build.foreDrop));
  // The other hand's place reaches both ways to the nearer end of the fore-stock.
  const reach = difference<Dimension>(tube, build.foreShort);
  const hold = scaled<Dimension>(build.foreAt, tube);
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
                scaled<Dimension>(0.5, depth),
                half.chamfer,
              ),
            ),
            chamferedSection<Dimension>(
              "xy",
              wrist,
              build.wristRadius,
              build.wristRadius,
              scaled<Dimension>(0.5, build.wristRadius),
              { x: 0, other: difference<Dimension>(scaled<never>(-1, build.wristDrop), middle) },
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
          from: { part: null, offset: { y: scaled<never>(-1, build.wristDrop), z: wrist } },
          to: { ...rear, offset: { y: scaled<Dimension>(-0.5, build.wristDrop) } },
        },
      },
      {
        id: "fore-stock",
        color: wood,
        density: build.density,
        shape: {
          type: "extrusion",
          outer: rectangleOutline<Dimension>(
            scaled<Dimension>(build.foreWidth, width),
            sum<Dimension>(bed, build.foreDrop),
          ),
          holes:
            channel === undefined
              ? []
              : [
                  circleHole<Dimension>(channel.radius, {
                    x: 0,
                    y: difference<Dimension>(scaled<Dimension>(-1, channel.below), fore),
                  }),
                ],
          depth: reach,
        },
      },
      declareBoredTube<Dimension>(
        "barrel",
        steel,
        build.radius,
        build.bore,
        build.plug,
        tube,
      ),
      {
        id: "trigger",
        color: steel,
        shape: { type: "box", ...build.trigger },
      },
      ...lock.parts,
    ],
    fits: [
      {
        parts: ["fore-stock", "barrel"],
        depth: scaled<Dimension>(0.5, difference<Dimension>(build.radius, inner)),
      },
      {
        parts: ["stock", "wrist", "fore-stock", "barrel"],
        depth: build.wristRadius,
      },
      ...(lock.fits ?? []),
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
          offset: { y: scaled<never>(-1, build.triggerDrop), z: build.pull },
        },
        child: { part: "trigger", align: { z: "max" } },
      },
      ...lock.connections,
    ],
    joints: [
      {
        id: "trigger",
        kind: "slider",
        axis: PRESSED,
        label: "trigger",
        at: {
          part: "trigger",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        travel: build.triggerTravel,
        carries: ["trigger"],
        rides: null,
      },
      ...lock.joints,
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "wrist",
          axes: "model",
          offset: { y: scaled<never>(-1, build.gripDrop) },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: scaled<Dimension>(2, build.wristRadius),
        length: build.gripLength,
      },
      {
        id: "foreEnd",
        symmetry: "round",
        at: {
          part: "fore-stock",
          align: { z: "min" },
          offset: { z: hold },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: build.foreHold,
        length: scaled<Dimension>(2, smaller<Dimension>(hold, difference<Dimension>(reach, hold))),
      },
      {
        id: "butt",
        at: {
          part: "stock",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
      },
      {
        id: "mouth",
        at: {
          part: "barrel",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        depth: difference<Dimension>(tube, build.plug),
      },
      {
        // The swivels hang under the fore-stock's front and the butt's toe line.
        id: "slingFront",
        at: {
          part: "fore-stock",
          align: { y: "min", z: "max" },
          offset: { z: scaled<never>(-1, build.slingBack) },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "slingRear",
        at: {
          part: "stock",
          align: { y: "min" },
          offset: { z: scaled<Dimension>(0.5, build.butt) },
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
