import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartFinish } from "../mechanism/PartFinish";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { facing } from "../mechanism/facing";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";

/**
 * A castor under a frame: a crown that carries two fork legs down past the wheel to its axle,
 * which lies behind the crown's pin, so that the fork turns to follow the way the thing goes.
 *
 * The room over the wheel holds the crown and half a leg of air.
 *
 * @param castor Its pin across and along the thing, the height of the frame over it, its wheel, how
 *   thick a leg is and how far and which way along `Z` the axle lies from the pin at rest. `swivel`
 *   names the turn of the fork, and `null` fixes it. `roll` names the turn of the wheel.
 * @param finish How the fork and the tread look and what they weigh.
 * @returns The fork where it is fixed, and what moves.
 */
export function trailingCastor(
  castor: Readonly<{
    x: PartMeasure;
    z: PartMeasure;
    under: PartMeasure;
    radius: PartMeasure;
    width: PartMeasure;
    leg: PartMeasure;
    trail: PartMeasure;
    toward: 1 | -1;
    swivel: string | null;
    roll: string;
  }>,
  finish: Readonly<Record<"fork" | "tread", PartFinish>>,
): Readonly<{
  fixed: Readonly<Record<string, IPartSolid>>;
  members: Readonly<Record<string, IPartMember>>;
}> {
  const { x, z, under, radius, width, leg, toward, swivel, roll } = castor;
  const rod: PartMeasure = times(0.5, leg);
  const half: PartMeasure = times(0.5, width);
  const beside: PartMeasure = plus(half, leg);
  const axle: PartMeasure = plus(z, times(toward, castor.trail));
  const crown: PartMeasure = minus(under, times(2, radius), rod);
  const joined: PartMeasure = minus(under, times(0.5, crown));
  const legAt = (sign: 1 | -1): IPartSolid => {
    const across: PartMeasure = plus(x, times(sign, beside));
    return barSolid("steel", [rod, 0], [across, radius, axle], [across, joined, z], finish.fork);
  };
  const fork: Readonly<Record<string, IPartSolid>> = {
    crown: tubeSolid(
      "steel",
      [plus(beside, rod), 0],
      crown,
      [x, minus(under, crown), z],
      finish.fork,
    ),
    pin: barSolid(
      "steel",
      [rod, 0],
      [minus(x, beside), radius, axle],
      [plus(x, beside), radius, axle],
      finish.fork,
    ),
    legLeft: legAt(1),
    legRight: legAt(-1),
  };
  const centre: PartPoint = [x, radius, axle];
  const turn = facing("+x", "+z");
  const near: PartPoint = [minus(x, half), radius, axle];
  const wheel: IPartMember = {
    ...(swivel === null ? {} : { on: swivel }),
    joint: { type: "hinge", at: centre, turn, range: "endless" },
    solids: { tread: tubeSolid("rubber", [radius, rod], width, near, { ...finish.tread, turn }) },
    ports: { [`${roll}Mark`]: { at: [x, radius, plus(axle, radius)], turn } },
    treads: { [`${roll}Road`]: { at: near, turn, radius, width, material: "rubber" } },
  };
  return swivel === null
    ? {
        fixed: Object.fromEntries(
          Object.entries(fork).map(([name, solid]) => [`${roll}-${name}`, solid]),
        ),
        members: { [roll]: wheel },
      }
    : {
        fixed: {},
        members: {
          [swivel]: {
            joint: {
              type: "hinge",
              at: [x, under, z],
              turn: facing("+y", toward === 1 ? "+z" : "-z"),
              range: "endless",
            },
            solids: fork,
          },
          [roll]: wheel,
        },
      };
}
