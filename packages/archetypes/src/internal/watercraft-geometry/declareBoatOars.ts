import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BOAT_OARS_BLADE_PAINT } from "./BOAT_OARS_BLADE_PAINT";
import { BOAT_OARS_WOOD } from "./BOAT_OARS_WOOD";
import type { BoatOars } from "./BoatOars";
import type { IBoatOarStation } from "./IBoatOarStation";

type Affordance = AutoMovieArchetypeBoat.Affordance;
type Dimension = AutoMovieArchetypeBoat.Dimension;
type Expr = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

/** Radius of the lock's saddle and horns, and their gap to the oar, metres. */
const HORN: number = 0.004;

/** One oar and its lock. */
interface IOar {
  side: "left" | "right";
  sign: 1 | -1;
  bench: IBoatOarStation["bench"];

  /** What its part ids end with. */
  name: string;

  /** How far the pivot stands above the gunwale. */
  rise: Expr;

  /** A place about the pivot, metres up and along the boat. */
  about: (up: Expr, fore: Expr) => Anchor;
}

/**
 * The oars at rest in their locks, square to the boat with the blades at their
 * working depth.
 *
 * A lock is two horns on a saddle under the oar. Its shank turns in the gunwale
 * with the sweep, the oar lifts between the horns, and the blade feathers about
 * the oar.
 */
export function declareBoatOars(stations: readonly IBoatOarStation[]): BoatOars {
  const inboard = quantity<Dimension>("oarInboard");
  const outboard: Expr = difference(quantity<Dimension>("oarLength"), inboard);
  const root: Expr = difference(outboard, quantity<Dimension>("bladeLength"));
  const gripStart: Expr = scaled(-1, inboard);
  const gripEnd: Expr = difference(quantity<Dimension>("gripLength"), inboard);
  const loom = quantity<Dimension>("loom");
  // The horns stand this far before, behind and below the pivot.
  const around: Expr = sum(scaled(0.5, loom), 2 * HORN);
  const under: Expr = scaled(-1, around);
  const wood = { color: BOAT_OARS_WOOD, surface: "wood" } as const;
  const metal = { color: "#b5a26a", surface: "steel" } as const;
  const oars: IOar[] = stations.flatMap(({ bench, at }) =>
    (
      [
        ["left", 1],
        ["right", -1],
      ] as const
    ).map(([side, sign]): IOar => {
      const lock = quantity<Dimension>("lock");
      const rise: Expr = sign > 0 ? sum(lock, quantity<Dimension>("lockStep")) : lock;
      return {
        side,
        sign,
        bench,
        name: `${side}${bench === "" ? "" : `-${bench}`}`,
        rise,
        // The rail's middle is the left side's; the right side is a beam away.
        about: (up, fore) => ({
          part: "gunwale",
          axes: "model",
          offset: {
            x: sign > 0 ? 0 : scaled(-1, quantity<Dimension>("beam")),
            y: sum(rise, up),
            z: sum(at, fore),
          },
        }),
      };
    }),
  );
  // A place along the oar, metres outboard of the lock. The oar is lowered
  // until the blade's upper root corner meets the water.
  const along = ({ about, sign }: IOar, distance: Expr): Anchor => ({
    ...about(0, 0),
    until: {
      about: { x: 0, y: 0, z: -sign },
      point: {
        x: scaled(sign, root),
        y: scaled(0.5, quantity<Dimension>("bladeWidth")),
        z: 0,
      },
      plane: { part: null },
    },
    reach: { x: scaled(sign, distance) },
  });
  return {
    parts: oars.flatMap(
      (oar): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[] => [
        {
          id: `oar-${oar.name}`,
          shape: {
            type: "strut",
            radius: scaled(0.5, loom),
            from: along(oar, gripEnd),
            // To the blade's inner face.
            to: { part: `blade-${oar.name}`, align: { x: oar.sign > 0 ? "min" : "max" } },
          },
          ...wood,
        },
        {
          id: `grip-${oar.name}`,
          shape: {
            type: "strut",
            radius: scaled(0.5, quantity<Dimension>("gripDiameter")),
            from: along(oar, gripStart),
            to: along(oar, gripEnd),
          },
          ...wood,
        },
        {
          id: `blade-${oar.name}`,
          shape: {
            type: "box",
            width: quantity<Dimension>("bladeLength"),
            height: quantity<Dimension>("bladeWidth"),
            depth: quantity<Dimension>("bladeThickness"),
          },
          color: BOAT_OARS_BLADE_PAINT,
        },
        {
          // Down to the middle of the rail.
          id: `lock-${oar.name}-shank`,
          shape: {
            type: "strut",
            radius: 1.5 * HORN,
            from: oar.about(scaled(-1, oar.rise), 0),
            to: oar.about(under, 0),
          },
          ...metal,
        },
        {
          id: `lock-${oar.name}-saddle`,
          shape: {
            type: "strut",
            radius: HORN,
            from: oar.about(under, under),
            to: oar.about(under, around),
          },
          ...metal,
        },
        ...([under, around] as const).map(
          (fore, end): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
            id: `lock-${oar.name}-horn-${end}`,
            shape: {
              type: "strut",
              radius: HORN,
              from: oar.about(under, fore),
              to: oar.about(around, fore),
            },
            ...metal,
          }),
        ),
      ],
    ),
    connections: oars.map(
      (oar): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension> => ({
        parent: along(oar, outboard),
        child: {
          part: `blade-${oar.name}`,
          align: { x: oar.sign > 0 ? "max" : "min" },
        },
      }),
    ),
    joints: oars.flatMap(
      ({ side, sign, bench, name, about }): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelJoint<Affordance>,
        Dimension
      >[] => [
        {
          id: `${side}Oarlock${bench}`,
          kind: "wheel",
          at: {
            ...about(0, 0),
            facing: {
              out: { x: 0, y: -sign, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          travel: quantity<Dimension>("oarSweep"),
          carries: ["shank", "saddle", "horn-0", "horn-1"].map(
            (part) => `lock-${name}-${part}`,
          ),
        },
        {
          id: `${side}Oar${bench}`,
          kind: "hinge",
          at: {
            ...about(0, 0),
            facing: {
              out: { x: 0, y: 0, z: sign },
              along: { x: sign, y: 0, z: 0 },
            },
          },
          // It lifts until the blade's lower tip corner stands clear.
          travel: {
            point: {
              part: `blade-${name}`,
              align: { x: sign > 0 ? "max" : "min", y: "min" },
            },
            plane: { part: null, offset: { y: quantity<Dimension>("bladeClear") } },
          },
          carries: [`oar-${name}`, `grip-${name}`],
          rides: `${side}Oarlock${bench}`,
        },
        {
          // About the oar's own line, which runs outboard.
          id: `${side}Feather${bench}`,
          kind: "hinge",
          at: { part: `oar-${name}` },
          travel: 90,
          carries: [`blade-${name}`],
          rides: `${side}Oar${bench}`,
        },
      ],
    ),
    sites: oars.flatMap(
      ({ side, sign, bench, name }): IAutoMovieModelDeclaration.INode<
        IAutoMovieModelSite<Affordance>,
        Dimension
      >[] => [
        {
          id: `${side}Handle${bench}`,
          kind: "handle",
          symmetry: "round",
          at: {
            part: `grip-${name}`,
            axes: "model",
            facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          },
          grip: "power",
          aperture: quantity<Dimension>("gripDiameter"),
          length: quantity<Dimension>("gripLength"),
        },
        {
          id: `${side}BladeTip${bench}`,
          kind: "surface",
          at: {
            part: `blade-${name}`,
            align: { x: sign > 0 ? "max" : "min" },
            facing: {
              out: { x: sign, y: 0, z: 0 },
              along: { x: 0, y: 0, z: 1 },
            },
          },
          width: quantity<Dimension>("bladeThickness"),
          depth: quantity<Dimension>("bladeWidth"),
        },
      ],
    ),
    // One rower pulls the pair, or each oar has its own at a shared thwart.
    rowers: stations.flatMap(({ bench }) => {
      const pair = (["left", "right"] as const).map((side) => ({
        sweep: `${side}Oarlock${bench}` as const,
        dip: `${side}Oar${bench}` as const,
        feather: `${side}Feather${bench}` as const,
        handle: `${side}Handle${bench}` as const,
        tip: `${side}BladeTip${bench}` as const,
        blade: quantity<Dimension>("bladeLength"),
      }));
      return bench === "" ? [{ oars: pair }] : pair.map((oar) => ({ oars: [oar] }));
    }),
  };
}
