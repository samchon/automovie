import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { BOAT_OARS_BLADE_PAINT } from "./BOAT_OARS_BLADE_PAINT";
import { BOAT_OARS_WOOD } from "./BOAT_OARS_WOOD";
import type { IOarJoint } from "./IOarJoint";
import type { IOarRow } from "./IOarRow";
import type { IOarSites } from "./IOarSites";
import type { OarDimension } from "./OarDimension";
import { declareOarlock } from "./declareOarlock";

/**
 * One oar at rest in its lock, square to the boat with the blade at its working
 * depth.
 *
 * The lock's shank turns in the boat with the sweep, the oar lifts between the
 * horns, and the blade feathers about the oar.
 *
 * @template Id The family's joints and sites.
 * @template D The family's dimensions, the oar's own among them.
 */
export function declareOar<Id extends string, D extends string>({
  name,
  sign,
  ids,
  rise,
  about,
}: IOarRow<Id, D | OarDimension>): {
  parts: Node<IAutoMovieModelElement, D | OarDimension>[];
  connections: Node<IAutoMovieModelConnection, D | OarDimension>[];
  joints: IOarJoint<Id, D | OarDimension>[];
  sites: IOarSites<Id, D | OarDimension>;

  /** The oar as the one who pulls it moves it. */
  pulled: IOarRow<Id, D | OarDimension>["ids"] & {
    blade: Bind<number, D | OarDimension>;
  };
} {
  type Size = D | OarDimension;
  const own = (dimension: OarDimension): Bind<number, Size> => quantity<Size>(
    dimension,
  );
  const outboard = difference<Size>(own("oarLength"), own("oarInboard"));
  const root = difference<Size>(outboard, own("bladeLength"));
  const gripStart = scaled<Size>(-1, own("oarInboard"));
  const gripEnd = difference<Size>(own("gripLength"), own("oarInboard"));
  // A place along the oar, metres outboard of the lock. The oar is lowered
  // until the blade's upper root corner meets the water.
  const along = (
    distance: Bind<number, Size>,
  ): Bind<IAutoMovieModelAnchor, Size> => ({
    ...about(0, 0),
    until: {
      about: { x: 0, y: 0, z: -sign },
      point: {
        x: scaled<Size>(sign, root),
        y: scaled<Size>(0.5, own("bladeWidth")),
        z: 0,
      },
      plane: { part: null },
    },
    reach: { x: scaled<Size>(sign, distance) },
  });
  const outer = sign > 0 ? "max" : "min";
  const inner = sign > 0 ? "min" : "max";
  const wood = { color: BOAT_OARS_WOOD, surface: "wood" } as const;
  const lock = declareOarlock<Size>({
    name,
    about,
    rise,
    loom: own("loom"),
    closed: false,
    color: "#b5a26a",
  });
  return {
    parts: [
      {
        id: `oar-${name}`,
        shape: {
          type: "strut",
          radius: scaled<Size>(0.5, own("loom")),
          from: along(gripEnd),
          // To the blade's inner face.
          to: { part: `blade-${name}`, align: { x: inner } },
        },
        ...wood,
      },
      {
        id: `grip-${name}`,
        shape: {
          type: "strut",
          radius: scaled<Size>(0.5, own("gripDiameter")),
          from: along(gripStart),
          to: along(gripEnd),
        },
        ...wood,
      },
      {
        id: `blade-${name}`,
        shape: {
          type: "box",
          width: own("bladeLength"),
          height: own("bladeWidth"),
          depth: own("bladeThickness"),
        },
        color: BOAT_OARS_BLADE_PAINT,
      },
      ...lock,
    ],
    connections: [
      {
        parent: along(outboard),
        child: { part: `blade-${name}`, align: { x: outer } },
      },
    ],
    joints: [
      {
        id: ids.sweep,
        kind: "wheel",
        at: {
          ...about(0, 0),
          facing: { out: { x: 0, y: -sign, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: own("oarSweep"),
        carries: lock.map(({ id }) => id),
      },
      {
        id: ids.dip,
        kind: "hinge",
        at: {
          ...about(0, 0),
          facing: { out: { x: 0, y: 0, z: sign }, along: { x: sign, y: 0, z: 0 } },
        },
        // It lifts until the blade's lower tip corner stands clear.
        travel: {
          point: { part: `blade-${name}`, align: { x: outer, y: "min" } },
          plane: { part: null, offset: { y: own("bladeClear") } },
        },
        carries: [`oar-${name}`, `grip-${name}`],
        rides: ids.sweep,
      },
      {
        // About the oar's own line, which runs outboard.
        id: ids.feather,
        kind: "hinge",
        at: { part: `oar-${name}` },
        travel: 90,
        carries: [`blade-${name}`],
        rides: ids.dip,
      },
    ],
    sites: [
      {
        id: ids.handle,
        kind: "handle",
        symmetry: "round",
        at: {
          part: `grip-${name}`,
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
        },
        grip: "power",
        aperture: own("gripDiameter"),
        length: own("gripLength"),
      },
      {
        id: ids.tip,
        kind: "surface",
        at: {
          part: `blade-${name}`,
          align: { x: outer },
          facing: { out: { x: sign, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        width: own("bladeThickness"),
        depth: own("bladeWidth"),
      },
    ],
    pulled: { ...ids, blade: own("bladeLength") },
  };
}
type Node<T, D extends string> = IAutoMovieModelDeclaration.INode<T, D>;

type Bind<T, D extends string> = IAutoMovieModelDeclaration.IBind<T, D>;
