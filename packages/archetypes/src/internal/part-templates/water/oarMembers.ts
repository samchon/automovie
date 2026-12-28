import type { OarDimension } from "../../watercraft-geometry/OarDimension";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { product } from "../mechanism/product";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";

/**
 * One oar in its lock: the lock turns in the boat with the sweep, the oar lifts between its horns,
 * and the blade feathers about the line of the oar.
 *
 * A positive sweep swings the blade toward the bow, a positive dip raises it, and a feather turns
 * it from square in the water to flat over it.
 *
 * @param oar The names of its three joints and two sites, the side of the boat that it reaches
 *   over, the place of its pivot, its sizes and how it rests and turns, degrees.
 */
export function oarMembers(
  oar: Readonly<{
    names: Readonly<Record<"sweep" | "dip" | "feather" | "grip" | "tip", string>>;
    side: -1 | 1;
    pivot: PartPoint;
    size: Readonly<
      Record<Exclude<OarDimension, "lockBar" | "lockShank" | "bladeClear">, PartMeasure>
    >;

    /** What its lock is made to, metres; `rise` is how far its shank reaches under the pivot. */
    lock: Readonly<Record<"bar" | "shank" | "rise", PartMeasure>> & Readonly<{ closed: boolean }>;

    /** How far the oar hangs under level at rest. */
    rest: PartMeasure;

    /** How far it turns down and up from there. */
    dip: readonly [low: PartMeasure, high: PartMeasure];
    material: IPartSolid["material"];

    /** How the oar and its lock weigh. Absent, their volumes at the densities of their materials. */
    weight?: IPartSolid["weight"];
  }>,
): Readonly<Record<string, IPartMember>> {
  const { names, side, pivot, size, lock, rest, dip, material, weight } = oar;
  const [x, y, z] = pivot;
  const outboard: PartMeasure = minus(size.oarLength, size.oarInboard);
  const root: PartMeasure = minus(outboard, size.bladeLength);
  const down: PartMeasure = times(-side, rest);
  const outward = facing(side > 0 ? "+x" : "-x");
  /** A place along the oar at rest, metres outboard of its lock. */
  const along = (distance: PartMeasure): PartPoint => [
    plus(x, times(side, product(distance, { function: "cos", of: rest }))),
    minus(y, product(distance, { function: "sin", of: rest })),
    z,
  ];
  const own = weight === undefined ? {} : { weight };
  const around: PartMeasure = plus(times(0.5, size.loom), lock.bar);
  const horn: PartMeasure = times(0.5, lock.bar);
  const fork = (up: -1 | 1, fore: -1 | 1): PartPoint => [
    x,
    plus(y, times(up, around)),
    plus(z, times(fore, around)),
  ];
  const bar = (from: PartPoint, to: PartPoint): IPartSolid =>
    barSolid("steel", [horn, 0], from, to, own);
  return {
    [names.sweep]: {
      joint: {
        type: "hinge",
        at: pivot,
        turn: facing(side > 0 ? "-y" : "+y", "+z"),
        range: [times(-1, size.oarSweep), size.oarSweep],
        home: 0,
      },
      solids: {
        shank: barSolid(
          "steel",
          [times(0.5, lock.shank), 0],
          [x, minus(y, lock.rise), z],
          [x, minus(y, around), z],
          own,
        ),
        saddle: bar(fork(-1, -1), fork(-1, 1)),
        aftHorn: bar(fork(-1, -1), fork(1, -1)),
        foreHorn: bar(fork(-1, 1), fork(1, 1)),
        ...(lock.closed ? { keeper: bar(fork(1, -1), fork(1, 1)) } : {}),
      },
    },
    [names.dip]: {
      on: names.sweep,
      joint: {
        type: "hinge",
        at: pivot,
        turn: facing(side > 0 ? "+z" : "-z", side > 0 ? "+x" : "-x"),
        range: dip,
        home: 0,
      },
      solids: {
        loom: tubeSolid(
          material,
          [times(0.5, size.loom), 0],
          minus(plus(root, size.oarInboard), size.gripLength),
          along(minus(size.gripLength, size.oarInboard)),
          { ...own, turn: turning("z", down, outward) },
        ),
        handle: tubeSolid(
          material,
          [times(0.5, size.gripDiameter), 0],
          size.gripLength,
          along(times(-1, size.oarInboard)),
          { ...own, turn: turning("z", down, outward) },
        ),
      },
      sites: {
        [names.grip]: gripContact(
          size.gripLength,
          times(0.5, size.gripDiameter),
          along(minus(times(0.5, size.gripLength), size.oarInboard)),
          turning("z", down, facing("+y", side > 0 ? "+x" : "-x")),
        ),
      },
    },
    [names.feather]: {
      on: names.dip,
      joint: {
        type: "hinge",
        at: pivot,
        // The face that drives the water astern turns up on either side of the boat.
        turn: turning("z", down, facing("+x")),
        range: [0, 90],
      },
      solids: {
        blade: boxSolid(
          material,
          [size.bladeLength, size.bladeWidth, size.bladeThickness],
          along(minus(outboard, times(0.5, size.bladeLength))),
          { ...own, turn: tilted("z", down) },
        ),
      },
      sites: {
        [names.tip]: padContact(
          [size.bladeThickness, size.bladeWidth],
          along(outboard),
          turning("z", down, outward),
        ),
      },
    },
  };
}
