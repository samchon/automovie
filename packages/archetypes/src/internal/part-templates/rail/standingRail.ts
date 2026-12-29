import { builtCount } from "../../authored-measures/builtCount";
import type { IStandingFittings } from "../../vehicle-structures/IStandingFittings";
import { STANDING_BUILD } from "../../vehicle-structures/STANDING_BUILD";
import type { IStatedCount } from "../IStatedCount";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { tubeSolid } from "../mechanism/tubeSolid";

/** Thickness of the steel tube of a handrail, metres. */
const TUBE: number = 0.002;

/**
 * An overhead rail along a vehicle, held from the ceiling at both ends and between every two of the
 * straps that swing sideways about it.
 *
 * @param rail Its place across the vehicle, where it starts and ends along it, the heights of its
 *   middle and of the ceiling, its radius, metres, and what its straps are made to.
 */
export function standingRail(
  rail: Readonly<{
    x: number;
    start: number;
    end: number;
    height: number;
    ceiling: number;
    radius: number;
    fittings: IStandingFittings;
  }>,
): Readonly<{
  solids: Readonly<Record<string, IPartSolid>>;
  sites: Readonly<Record<"overheadRail", IPartContact>>;
  members: Readonly<Record<string, IPartMember>>;
  counts: Readonly<Record<"straps", IStatedCount>>;
}> {
  const { x, start, end, height, ceiling, radius, fittings } = rail;
  const { straps: stated, build } = fittings;
  const straps: number = builtCount(stated, 1);
  const { strap } = { ...STANDING_BUILD, ...build };
  const { drop, bar, half, shoulder, top, crown, band, collar } = strap;
  // The rail hangs by both ends whether it has a strap or not.
  const bays: number = straps === 0 ? 1 : straps;
  const step: number = (end - start) / bays;
  const outer: number = radius + collar.fit + collar.wall;
  const grasp: number = height - drop;
  const stays: Record<string, PartPoint> = {};
  for (let index = 0; index <= bays; index++)
    stays[`stay${index}`] = [x, height, start + index * step];
  const members: Record<string, IPartMember> = {};
  for (let index = 0; index < straps; index++) {
    const z: number = start + (index + 0.5) * step;
    // A place of the loop by its height over the grip bar and its way along the rail.
    const loop = (up: number, along: number): PartPoint => [x, grasp + up, z + along];
    const rod = (from: PartPoint, to: PartPoint): IPartSolid => barSolid("abs", [bar, 0], from, to);
    members[`strapPendulum${index + 1}`] = {
      joint: {
        type: "hinge",
        at: [x, height, z],
        turn: facing("+z"),
        range: [-strap.swing, strap.swing],
      },
      solids: {
        collar: tubeSolid(
          "abs",
          [outer, radius + collar.fit],
          collar.length,
          [x, height, z - 0.5 * collar.length],
          { turn: facing("+z") },
        ),
        band: boxSolid(
          "nylon",
          [band.width, drop - top - radius - collar.fit, band.depth],
          [x, 0.5 * (grasp + top + height - radius - collar.fit), z],
        ),
        bar: rod(loop(0, -half), loop(0, half)),
        front: rod(loop(0, half), loop(shoulder, half)),
        rear: rod(loop(0, -half), loop(shoulder, -half)),
        frontShoulder: rod(loop(shoulder, half), loop(top, crown)),
        rearShoulder: rod(loop(shoulder, -half), loop(top, -crown)),
        crown: rod(loop(top, -crown), loop(top, crown)),
      },
      sites: {
        // The fingers go through the loop and close over its bar.
        [`strapGrip${index + 1}`]: gripContact(
          2 * (half - bar),
          bar,
          [x, grasp, z],
          facing("+y", "+z"),
        ),
      },
    };
  }
  return {
    solids: {
      overheadRail: tubeSolid("steel", [radius, radius - TUBE], end - start, [x, height, start], {
        turn: facing("+z"),
      }),
      stay: tubeSolid("steel", [radius, radius - TUBE], ceiling - height, [x, height, start], {
        copies: stays,
      }),
    },
    sites: {
      // The hand closes on the rail from below.
      overheadRail: gripContact(
        end - start,
        radius,
        [x, height, 0.5 * (start + end)],
        facing("-y", "+z"),
      ),
    },
    members,
    counts: { straps: { count: stated, least: 1, reason: "Passengers hold on to a strap." } },
  };
}
