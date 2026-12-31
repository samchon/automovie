import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IStandingFittings } from "../../vehicle-structures/IStandingFittings";
import { STANDING_BUILD } from "../../vehicle-structures/STANDING_BUILD";
import { STANDING_COLORS } from "../../vehicle-structures/STANDING_COLORS";
import { memberGroup } from "../mechanism/memberGroup";
import { vehicleCopies } from "../vehicleCopies";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { product } from "../mechanism/product";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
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
    x: PartMeasure;
    start: PartMeasure;
    end: PartMeasure;
    height: PartMeasure;
    ceiling: PartMeasure;
    radius: PartMeasure;
    fittings: IStandingFittings;
  }>,
): Readonly<{
  solids: Readonly<Record<string, IPartSolid>>;
  sites: Readonly<Record<"overheadRail", IPartContact>>;
  groups: readonly IAutoMoviePartAssembly.IGroup[];
}> {
  const { x, start, end, height, ceiling, radius, fittings } = rail;
  const { straps: stated, build } = fittings;
  const colors = { ...STANDING_COLORS, ...fittings.colors };
  const count = { name: "straps", value: stated, least: 1, reason: "Passengers hold on to a strap." };
  const { strap } = { ...STANDING_BUILD, ...build };
  const { drop, bar, half, shoulder, top, crown, band, collar } = strap;
  const step: PartMeasure = { operator: "/", left: minus(end, start), right: stated };
  const outer: PartMeasure = plus(plus(radius, collar.fit), collar.wall);
  const grasp: PartMeasure = minus(height, drop);
  const index = { dimension: "{strap}" };
  const z: PartMeasure = plus(start, product(plus(index, 0.5), step));
  // A place of the loop by its height over the grip bar and its way along the rail.
  const loop = (up: PartMeasure, along: PartMeasure): PartPoint => [x, plus(grasp, up), plus(z, along)];
  const rod = (from: PartPoint, to: PartPoint): IPartSolid => barSolid("abs", [bar, 0], from, to, { color: colors.straps });
  const pendulum: IPartMember = {
    joint: {
      type: "hinge",
      at: [x, height, z],
      turn: facing("+z"),
      range: [times(-1, strap.swing), strap.swing],
    },
    solids: {
      collar: tubeSolid(
        "abs",
        [outer, plus(radius, collar.fit)],
        collar.length,
        [x, height, minus(z, times(0.5, collar.length))],
        { turn: facing("+z"), color: colors.straps },
      ),
      band: boxSolid(
        "nylon",
        [band.width, minus(minus(minus(drop, top), radius), collar.fit), band.depth],
        [x, times(0.5, minus(minus(plus(plus(grasp, top), height), radius), collar.fit)), z],
        { color: colors.straps },
      ),
      bar: rod(loop(0, times(-1, half)), loop(0, half)),
      front: rod(loop(0, half), loop(shoulder, half)),
      rear: rod(loop(0, times(-1, half)), loop(shoulder, times(-1, half))),
      frontShoulder: rod(loop(shoulder, half), loop(top, crown)),
      rearShoulder: rod(loop(shoulder, times(-1, half)), loop(top, times(-1, crown))),
      crown: rod(loop(top, times(-1, crown)), loop(top, crown)),
    },
    sites: {
      // The fingers go through the loop and close over its bar.
      "strapGrip{strap.number}": gripContact(
        times(2, minus(half, bar)),
        bar,
        [x, grasp, z],
        facing("+y", "+z"),
      ),
    },
  };
  return {
    solids: {
      overheadRail: tubeSolid("steel", [radius, minus(radius, TUBE)], minus(end, start), [x, height, start], {
        turn: facing("+z"),
        color: colors.rail,
      }),
      stay: tubeSolid("steel", [radius, minus(radius, TUBE)], minus(ceiling, height), [x, height, start], {
        copies: {},
        color: colors.rail,
      }),
    },
    sites: {
      // The hand closes on the rail from below.
      overheadRail: gripContact(
        minus(end, start),
        radius,
        [x, height, times(0.5, plus(start, end))],
        facing("-y", "+z"),
      ),
    },
    groups: [
      {
        index: "stay", count, extra: 1,
        each: vehicleCopies("stay{stay}", { stay: [x, height, plus(start, times({ dimension: "{stay}" }, step))] }),
      },
      {
        index: "strap", count,
        each: memberGroup({ members: { body: {}, "strapPendulum{strap.number}": pendulum } }),
      },
    ],
  };
}
