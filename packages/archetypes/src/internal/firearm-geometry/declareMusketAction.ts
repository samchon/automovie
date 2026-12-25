import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import type { ILongGunLockSizes } from "../stage-mechanisms/ILongGunLockSizes";
import type { IFirearmMechanism } from "./IFirearmMechanism";
import { declareFlintlock } from "./declareFlintlock";
import { declareOpenBarrel } from "./declareOpenBarrel";

/**
 * A musket's flintlock, its ramrod in its open pipes under the barrel, its head
 * at the muzzle, and the bayonet's seat over the muzzle, with the stud on the
 * barrel that its slot takes. The rod draws forward until its tail leaves the
 * front pipe.
 */
export function declareMusketAction(
  step: Quantity,
  { flint, rod, stud }: ILongGunLockSizes,
  build: AutoMovieArchetypeLongGun.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeLongGun.Colored, string>>,
): IFirearmMechanism<AutoMovieArchetypeLongGun.Affordance, Dimension> {
  const { radius, below, pipe, ring, band, play } = rod;
  const barrel: Quantity = { dimension: "barrel" };
  const lock = declareFlintlock<Dimension>(
    flint,
    colors.steel,
    build.release * build.triggerTravel,
  );
  const muzzle = {
    part: "barrel",
    align: { y: "max" },
    axes: "model",
    facing: { out: { x: 0, y: 0, z: 1 } },
  } as const;
  const pipes: readonly number[] = Array.from(
    { length: rod.pipes },
    (_, k) => k,
  );
  /** A pipe's rear end, from its place along the barrel. */
  const along = (k: number): Quantity =>
    k === 0
      ? -ring - pipe
      : {
          operator: "-",
          left: -ring - pipe,
          right: { operator: "*", left: step, right: k },
        };
  return {
    parts: [
      ...lock.parts,
      {
        id: "stud",
        color: colors.steel,
        shape: {
          type: "box",
          width: stud.width,
          height: stud.height,
          depth: stud.length,
        },
      },
      {
        id: "ramrod",
        color: colors.steel,
        shape: {
          type: "strut",
          radius,
          from: {
            ...muzzle,
            offset: { y: -below, z: { operator: "*", left: barrel, right: -1 } },
          },
          to: { ...muzzle, offset: { y: -below } },
        },
      },
      ...pipes.map((k) =>
        declareOpenBarrel<Dimension>(
          `pipe-${k + 1}`,
          colors.pipes,
          band,
          radius + play,
          2 * ring,
        ),
      ),
    ],
    fits: lock.fits,
    connections: [
      ...lock.connections,
      {
        // The barrel lies on its side: its own -Z is up.
        parent: {
          part: "barrel",
          align: { y: "max", z: "min" },
          axes: "model",
          offset: { z: -stud.back },
          turn: {},
        },
        child: { part: "stud", align: { y: "min" } },
      },
      ...pipes.map((k) => ({
        parent: { ...muzzle, offset: { y: -below, z: along(k) } },
        child: { part: `pipe-${k + 1}` },
      })),
    ],
    joints: [
      ...lock.joints,
      {
        id: "ramrod",
        kind: "slider",
        at: {
          part: "ramrod",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: { operator: "+", left: barrel, right: ring - pipe },
        carries: ["ramrod"],
        rides: null,
      },
    ],
    sites: [
      ...lock.sites,
      {
        id: "pipe",
        at: {
          part: "pipe-1",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      { id: "bayonet", at: muzzle },
      {
        // A socket bayonet starts here and slides straight back over the muzzle.
        id: "bayonetEntry",
        at: { ...muzzle, offset: { z: stud.approach } },
      },
    ],
    rig: lock.rig,
  };
}
type Dimension = AutoMovieArchetypeLongGun.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
