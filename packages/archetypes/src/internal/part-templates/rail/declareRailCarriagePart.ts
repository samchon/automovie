import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRailCarriage as RailCarriage } from "../../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { builtCount } from "../../authored-measures/builtCount";
import { RAIL_CARRIAGE_BANDS } from "../../road-vehicle-geometry/RAIL_CARRIAGE_BANDS";
import { stretchesBetween } from "../../vehicle-structures/stretchesBetween";
import type { IStatedCount } from "../IStatedCount";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { gripContact } from "../mechanism/gripContact";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passageContact } from "../mechanism/passageContact";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { railTruck } from "./railTruck";
import { standingRail } from "./standingRail";
import { stopButton } from "./stopButton";

/** Thickness of a pane and of the steel tube of a pole, metres. */
const PANE: number = 0.008;
const TUBE: number = 0.002;

const SIDES = [
  ["far", -1],
  ["platform", 1],
] as const;

/**
 * Declare a rail car on trucks that turn under its floor, whose platform side is `+X`, with sliding
 * doors in both sides and rows of double seats beside its aisle.
 */
export function declareRailCarriagePart(
  params: RailCarriage.IPartParams = {},
): IAutoMoviePartAssembly {
  const { standingFittings: fittings, drawings } = params;
  const seatHeight: PartMeasure = params.seatHeight ?? middling(RAIL_CARRIAGE_BANDS.seatHeight);
  const build: RailCarriage.IBuild = { ...RailCarriage.BUILD, ...params.build };
  const { door, window, wall, floor, seat, pole, overhead, threshold, coupler } = build;
  const half: number = 0.5 * build.width;
  const end: number = 0.5 * build.length - coupler.length;
  const under: number = floor - build.floorThickness;
  const ceiling: number = floor + build.ceiling;
  const head: number = floor + door.height;
  const aisle: number = half - wall - 2 * seat.width;
  const solids: Record<string, IPartSolid> = {
    floor: blockSolid(
      "steel",
      [threshold - half, under, -end],
      [half - threshold, floor, end],
      BY_VOLUME,
    ),
    roof: blockSolid("steel", [-half, ceiling, -end], [half, build.height, end], BY_VOLUME),
  };
  const sites: Record<string, IPartContact> = {
    aisle: padContact([2 * aisle, 2 * (end - build.endWall)], [0, floor, 0], facing("+y")),
  };
  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  const counts: Record<string, IStatedCount> = {};
  for (const [name, way] of [
    ["front", 1],
    ["rear", -1],
  ] as const) {
    solids[`${name}Coupler`] = boxSolid(
      "steel",
      [coupler.width, coupler.height, coupler.length + coupler.shank],
      [0, under - 0.5 * coupler.height, way * (end + 0.5 * (coupler.length - coupler.shank))],
      BY_VOLUME,
    );
    // The gangway between them is as wide as the aisle.
    solids[`${name}Wall`] = boxSolid(
      "steel",
      [half - aisle, build.ceiling, build.endWall],
      [0, 0, 0],
      {
        ...BY_VOLUME,
        copies: Object.fromEntries(
          SIDES.map(([side, sign]): [string, PartPoint] => [
            side,
            [
              0.5 * sign * (half + aisle),
              floor + 0.5 * build.ceiling,
              way * (end - 0.5 * build.endWall),
            ],
          ]),
        ),
      },
    );
  }

  for (const [side, sign] of SIDES) {
    /** A wall of this side between two distances from the middle of the car. */
    const plate = (
      [inner, outer]: readonly [number, number],
      [low, high]: readonly [number, number],
      [aft, fore]: readonly [number, number],
    ): IPartSolid =>
      boxSolid(
        "steel",
        [outer - inner, high - low, fore - aft],
        [0.5 * sign * (inner + outer), 0.5 * (low + high), 0.5 * (aft + fore)],
        BY_VOLUME,
      );
    const skin = [half - wall, half] as const;
    const glazing = [floor + window.sill, head - window.lintel] as const;
    solids[`${side}Edge`] = plate([half - threshold, half], [under, floor], [-end, end]);
    solids[`${side}Header`] = plate(skin, [head, ceiling], [-end, end]);
    const doorways = build.doorways[side];
    stretchesBetween(
      -end,
      end,
      doorways.map(({ station }) => [station - door.leaf, station + door.leaf] as const),
    ).forEach(([aft, fore], run) => {
      solids[`${side}Sill${run}`] = plate(skin, [floor, glazing[0]], [aft, fore]);
      solids[`${side}Lintel${run}`] = plate(skin, [glazing[1], head], [aft, fore]);
      // The fewest equal steps no longer than the pitch, each a post and then its pane.
      const steps: number = Math.ceil((fore - aft) / window.pitch);
      const step: number = (fore - aft) / steps;
      const row = (from: number): Readonly<Record<string, PartPoint>> =>
        Object.fromEntries(
          Array.from({ length: steps }, (_, index): [string, PartPoint] => [
            `step${index}`,
            [
              sign * (half - 0.5 * wall),
              0.5 * (glazing[0] + glazing[1]),
              aft + index * step + from,
            ],
          ]),
        );
      const height: number = glazing[1] - glazing[0];
      solids[`${side}Post${run}`] = boxSolid("steel", [wall, height, window.post], [0, 0, 0], {
        ...BY_VOLUME,
        copies: row(0.5 * window.post),
      });
      solids[`${side}Pane${run}`] = boxSolid(
        "glass",
        [PANE, height, step - window.post],
        [0, 0, 0],
        { copies: row(0.5 * (step + window.post)) },
      );
    });
    for (const { id, station } of doorways) {
      // The leaves slide between the skin and a liner inside it.
      const outer: number = half - door.inset;
      const lining: number = half - door.linerInset;
      for (const [leaf, way] of [
        [id, 1],
        [`${id}Follower`, -1],
      ] as const) {
        const span = (from: number): readonly [number, number] =>
          way === 1
            ? [station + from, station + from + door.leaf]
            : [station - from - door.leaf, station - from];
        const sheet = (low: number, high: number): IPartSolid =>
          plate([outer - door.thickness, outer], [floor + low, floor + high], span(0));
        solids[`${leaf}Liner`] = plate(
          [lining - door.liner, lining],
          [floor, floor + door.lower],
          span(door.leaf),
        );
        const middle: number = sign * (outer - 0.5 * door.thickness);
        const mark: PartPoint = [middle, floor + 0.5 * door.height, station];
        members[leaf] = {
          joint: {
            type: "slide",
            at: mark,
            turn: facing(way === 1 ? "+z" : "-z"),
            range: [0, door.leaf],
            drive: way === 1 ? undefined : "follower",
          },
          solids: {
            lower: sheet(0, door.lower),
            cap: sheet(door.height - door.cap, door.height),
            pane: boxSolid(
              "glass",
              [PANE, door.height - door.lower - door.cap, door.leaf],
              [
                middle,
                floor + 0.5 * (door.lower + door.height - door.cap),
                station + 0.5 * way * door.leaf,
              ],
            ),
          },
          // The middle of the edge by which the two leaves meet.
          ports: { [`${leaf}Mark`]: { at: mark } },
        };
      }
      couplings.push(following(`${id}Follower`, id));
      solids[`${id}Pole`] = tubeSolid(
        "steel",
        [0.5 * pole.diameter, 0.5 * pole.diameter - TUBE],
        build.ceiling,
        [sign * (half - pole.inboard), floor, station + door.leaf + pole.beyondDoor],
      );
    }
    build.rows.forEach(({ station, count: rows, side: only }, stretch) => {
      const count: number = builtCount(rows, 0);
      counts[`rows${stretch}`] = { count: rows, least: 0, reason: "A stretch can be without seats." };
      if (count === 0 || (only !== undefined && only !== side)) return;
      const x: number = sign * (half - wall - seat.width);
      const width: number = 2 * seat.width;
      const row = (y: PartMeasure, z: number): Readonly<Record<string, PartPoint>> =>
        Object.fromEntries(
          Array.from({ length: count }, (_, index): [string, PartPoint] => [
            `row${index}`,
            [x, y, station + index * seat.pitch + z],
          ]),
        );
      const base: PartMeasure = minus(seatHeight, seat.pad);
      const pad: PartMeasure = plus(floor, seatHeight);
      const key: string = `${side}Seat${stretch}`;
      solids[`${key}Base`] = boxSolid("steel", [width, base, seat.depth], [0, 0, 0], {
        ...BY_VOLUME,
        copies: row(plus(floor, times(0.5, base)), 0.5 * seat.depth),
      });
      solids[`${key}Pad`] = boxSolid(
        "polyurethaneFoam",
        [width, seat.pad, seat.depth],
        [0, 0, 0],
        { copies: row(minus(pad, 0.5 * seat.pad), 0.5 * seat.depth) },
      );
      solids[`${key}Back`] = boxSolid(
        "polyurethaneFoam",
        [width, seat.back, seat.backThickness],
        [0, 0, 0],
        { copies: row(plus(pad, 0.5 * seat.back), -0.5 * seat.backThickness) },
      );
      // The aisle seat of the rearmost row of the last stretch on the far side.
      if (side === "far")
        sites.seat = seatContact(
          [seat.width, seat.depth],
          [-aisle - 0.5 * seat.width, pad, station + seat.depth],
        );
    });
  }
  for (const place of build.trucks)
    Object.assign(members, railTruck(build.truck, place, under));

  if (fittings !== undefined) {
    const rail = standingRail({
      x: aisle,
      start: -0.5 * overhead.length,
      end: 0.5 * overhead.length,
      height: floor + overhead.height,
      ceiling,
      radius: 0.5 * pole.diameter,
      fittings,
    });
    Object.assign(solids, rail.solids);
    Object.assign(sites, rail.sites);
    Object.assign(members, rail.members);
    Object.assign(counts, rail.counts);
  }
  const { platform } = build.doorways;
  const principal = platform[Math.floor(0.5 * platform.length)];
  if (principal !== undefined) {
    const { station } = principal;
    const grasp = [
      half - pole.inboard,
      floor + 0.5 * build.ceiling,
      station + door.leaf + pole.beyondDoor,
    ] as const;
    sites.grabRail = gripContact(
      build.ceiling,
      0.5 * pole.diameter,
      grasp,
      facing("-x", "+y"),
    );
    sites.threshold = padContact(
      [threshold, 2 * door.leaf],
      [half - 0.5 * threshold, floor, station],
      facing("+y"),
    );
    sites.doorway = passageContact(
      [2 * door.leaf, door.height],
      [half, floor, station],
      facing("+y", "-z"),
    );
    if (fittings !== undefined) {
      // It faces the aisle.
      const button = stopButton({ at: grasp, radius: 0.5 * pole.diameter, out: -1, fittings });
      Object.assign(solids, button.solids);
      members.stopButton = button.member;
    }
  }
  return declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    couplings,
    counts,
    totalKg: build.mass,
    drawings,
  });
}
