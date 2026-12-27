import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barPull } from "../mechanism/barPull";
import { blockSolid } from "../mechanism/blockSolid";
import { facing } from "../mechanism/facing";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/**
 * A leaf that hangs on one side of a front and swings out toward `+Z` with an upright bar pull
 * near its free edge.
 */
export function hungDoor(
  door: Readonly<{
    /** `1` where it hangs on `+X`, `-1` on `-X`. */
    sign: 1 | -1;

    /** Place of the hinge across. */
    edge: PartMeasure;
    width: PartMeasure;

    /** Heights of its lower and its upper edge. */
    low: PartMeasure;
    high: PartMeasure;

    /** Place of its front face, on which the hinge lies. */
    face: PartMeasure;
    leaf: PartMeasure;
    material: IPartSolid["material"];
    swing: PartMeasure;

    /** Name and place of the pull: its middle over the floor and in from the free edge. */
    pull: Readonly<{
      name: string;
      height: PartMeasure;
      inset: PartMeasure;
      length: PartMeasure;
      diameter: PartMeasure;
      clearance: PartMeasure;
      material?: IPartSolid["material"];
    }>;

    /** Its share of the mass of the whole. */
    kg: number;

    /** Solids of its own in place of the plain leaf. */
    solids?: Readonly<Record<string, IPartSolid>>;
  }>,
): IPartMember {
  const { sign, edge, width, low, high, face, leaf, pull } = door;
  const free: PartMeasure = minus(edge, times(sign, width));
  const [west, east] = sign === 1 ? [free, edge] : [edge, free];
  const from: PartPoint = [west, low, minus(face, leaf)];
  const bar = barPull(
    pull.material ?? "steel",
    [plus(free, times(sign, pull.inset)), pull.height, face],
    "y",
    pull,
    heft(0.1),
  );
  return {
    joint: {
      type: "hinge",
      at: [edge, pull.height, face],
      turn: facing(sign === 1 ? "+y" : "-y", sign === 1 ? "-x" : "+x"),
      range: [0, door.swing],
    },
    solids: {
      ...(door.solids ?? {
        leaf: blockSolid(door.material, from, [east, high, face], heft(door.kg)),
      }),
      ...bar.solids,
    },
    sites: { [pull.name]: bar.site },
  };
}
