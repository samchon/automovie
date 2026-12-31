import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeRailCarriage } from "../../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { RAIL_DOOR_PAIRS } from "../../road-vehicle-geometry/RAIL_DOOR_PAIRS";
import { memberGroup } from "../mechanism/memberGroup";
import { RAIL_CARRIAGE_BANDS } from "../../road-vehicle-geometry/RAIL_CARRIAGE_BANDS";
import { vehicleCopies } from "../vehicleCopies";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartFixture } from "../mechanism/IPartFixture";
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
import { repeatedRow } from "../repeatedRow";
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
  params: AutoMovieArchetypeRailCarriage.IPartParams = {},
): IAutoMoviePartAssembly {
  const { standingFittings: fittings, drawings } = params;
  const seatHeight: PartMeasure = params.seatHeight ?? middling(RAIL_CARRIAGE_BANDS.seatHeight);
  const build: AutoMovieArchetypeRailCarriage.IBuild = { ...AutoMovieArchetypeRailCarriage.BUILD, ...params.build };
  const { door, window, wall, floor, seat, pole, overhead, threshold, coupler } = build;
  const half: PartMeasure = times(0.5, build.width);
  const end: PartMeasure = minus(times(0.5, build.length), coupler.length);
  const under: PartMeasure = minus(floor, build.floorThickness);
  const ceiling: PartMeasure = plus(floor, build.ceiling);
  const head: PartMeasure = plus(floor, door.height);
  const aisle: PartMeasure = minus(minus(half, wall), times(2, seat.width));
  const solids: Record<string, IPartSolid> = {
    floor: blockSolid(
      "steel",
      [minus(threshold, half), under, times(-1, end)],
      [minus(half, threshold), floor, end],
      BY_VOLUME,
    ),
    roof: blockSolid("steel", [times(-1, half), ceiling, times(-1, end)], [half, build.height, end], BY_VOLUME),
  };
  const sites: Record<string, IPartContact> = {
    aisle: padContact([times(2, aisle), times(2, minus(end, build.endWall))], [0, floor, 0], facing("+y")),
  };
  const members: Record<string, IPartMember> = {};
  const fixtures: Record<string, IPartFixture> = {};
  // Wall gap drawings belong to their repeated section. Forward only remaining
  // names to the root, where the compiler resolves repeated seats and straps.
  const rootDrawings = { ...drawings };
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  let occupied: IAutoMoviePartAssembly.IGroup[] = [];
  for (const [name, way] of [
    ["front", 1],
    ["rear", -1],
  ] as const) {
    solids[`${name}Coupler`] = boxSolid(
      "steel",
      [coupler.width, coupler.height, plus(coupler.length, coupler.shank)],
      [0, minus(under, times(0.5, coupler.height)), times(way, plus(end, times(0.5, minus(coupler.length, coupler.shank))))],
      BY_VOLUME,
    );
    // The gangway between them is as wide as the aisle.
    solids[`${name}Wall`] = boxSolid(
      "steel",
      [minus(half, aisle), build.ceiling, build.endWall],
      [0, 0, 0],
      {
        ...BY_VOLUME,
        copies: Object.fromEntries(
          SIDES.map(([side, sign]): [string, PartPoint] => [
            side,
            [
              product(times(0.5, sign), plus(half, aisle)),
              plus(floor, times(0.5, build.ceiling)),
              times(way, minus(end, times(0.5, build.endWall))),
            ],
          ]),
        ),
      },
    );
  }

  for (const [side, sign] of SIDES) {
    /** A wall of this side between two distances from the middle of the car. */
    const plate = (
      [inner, outer]: readonly [PartMeasure, PartMeasure],
      [low, high]: readonly [PartMeasure, PartMeasure],
      [aft, fore]: readonly [PartMeasure, PartMeasure],
    ): IPartSolid =>
      boxSolid(
        "steel",
        [minus(outer, inner), minus(high, low), minus(fore, aft)],
        [product(times(0.5, sign), plus(inner, outer)), times(0.5, plus(low, high)), times(0.5, plus(aft, fore))],
        BY_VOLUME,
      );
    const skin = [minus(half, wall), half] as const;
    const glazing = [plus(floor, window.sill), minus(head, window.lintel)] as const;
    solids[`${side}Edge`] = plate([minus(half, threshold), half], [under, floor], [times(-1, end), end]);
    solids[`${side}Header`] = plate(skin, [head, ceiling], [times(-1, end), end]);
    const doorways = build.doorways[side];
    // A continuous sill and lintel between openings. Only the glazing divides at the post pitch.
    const exclude = doorways.map(
      ({ station }) => [minus(station, door.leaf), plus(station, door.leaf)] as const,
    );
    const span: PartMeasure = { dimension: "wallSpan" };
    // Each drawing names a continuous gap, even when the pitch subdivides it into cells.
    const fill = (
      name: string,
      pieces: Readonly<Record<string, IPartSolid>>,
      pitch?: number,
    ): void => {
      const keys = Object.keys(pieces);
      const keyFor = (key: string, gap: number) =>
        `body-${side}${key[0]!.toUpperCase()}${key.slice(1)}${gap}`;
      const custom: number[] = [];
      if (drawings !== undefined) {
        for (const key of keys) delete rootDrawings[`body-${key}`];
        for (let gap = 0; gap <= doorways.length; ++gap) {
          const names = keys.map((key) => keyFor(key, gap));
          if (!names.some((name) => drawings[name] !== undefined)) continue;
          custom.push(gap);
          for (const name of names) delete rootDrawings[name];
        }
      }
      const row = (gap?: number): IPartFixture => {
        const overrides = gap === undefined ? drawings : Object.fromEntries(
          keys.map((key) => [
            `body-${key}`,
            drawings?.[keyFor(key, gap)] ?? drawings?.[`body-${key}`],
          ]),
        );
        return {
          by: { at: [times(sign, minus(half, times(0.5, wall))), 0, 0] },
          part: repeatedRow(
            "section",
            declareMechanismPart({ members: { body: { solids: pieces } }, drawings: overrides }),
            {
              shape: { type: "line", along: "z", align: "center", length: times(2, end) },
              fill: {
                length: "wallSpan",
                exclude,
                ...(custom.length === 0 ? {} : {
                  intervals: gap === undefined ? { except: custom } : { only: [gap] },
                }),
              },
              least: 0,
              ...(pitch === undefined ? {} : { spacing: { most: pitch } }),
            },
            [],
          ),
        };
      };
      fixtures[`${side}${name}`] = row();
      for (const gap of custom) fixtures[`${side}${name}${gap}`] = row(gap);
    };
    fill("Wall", {
      sill: boxSolid("steel", [wall, window.sill, span], [0, plus(floor, times(0.5, window.sill)), 0], BY_VOLUME),
      lintel: boxSolid("steel", [wall, window.lintel, span], [0, minus(head, times(0.5, window.lintel)), 0], BY_VOLUME),
    });
    const height: PartMeasure = minus(glazing[1], glazing[0]);
    const middle: PartMeasure = times(0.5, plus(glazing[0], glazing[1]));
    const clear: PartMeasure = minus(span, window.post);
    fill(
      "Windows",
      {
        post: boxSolid("steel", [wall, height, window.post], [0, middle, times(-0.5, clear)], BY_VOLUME),
        pane: boxSolid("glass", [PANE, height, clear], [0, middle, times(0.5, window.post)]),
      },
      window.pitch,
    );
    for (const { id, station } of doorways) {
      // The leaves slide between the skin and a liner inside it.
      const outer: PartMeasure = minus(half, door.inset);
      const lining: PartMeasure = minus(half, door.linerInset);
      for (const [leaf, way] of [
        [id, 1],
        [`${id}Follower`, -1],
      ] as const) {
        const span = (from: number): readonly [PartMeasure, PartMeasure] =>
          way === 1
            ? [plus(station, from), plus(plus(station, from), door.leaf)]
            : [minus(minus(station, from), door.leaf), minus(station, from)];
        const sheet = (low: PartMeasure, high: PartMeasure): IPartSolid =>
          plate([minus(outer, door.thickness), outer], [plus(floor, low), plus(floor, high)], span(0));
        solids[`${leaf}Liner`] = plate(
          [minus(lining, door.liner), lining],
          [floor, plus(floor, door.lower)],
          span(door.leaf),
        );
        const middle: PartMeasure = times(sign, minus(outer, times(0.5, door.thickness)));
        const mark: PartPoint = [middle, plus(floor, times(0.5, door.height)), station];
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
            cap: sheet(minus(door.height, door.cap), door.height),
            pane: boxSolid(
              "glass",
              [PANE, minus(minus(door.height, door.lower), door.cap), door.leaf],
              [
                middle,
                plus(floor, times(0.5, minus(plus(door.lower, door.height), door.cap))),
                plus(station, product(times(0.5, way), door.leaf)),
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
        [times(0.5, pole.diameter), minus(times(0.5, pole.diameter), TUBE)],
        build.ceiling,
        [times(sign, minus(half, pole.inboard)), floor, plus(plus(station, door.leaf), pole.beyondDoor)],
      );
    }
    build.rows.forEach(({ station, count: rows, side: only }, stretch) => {
      if (only !== undefined && only !== side) return;
      const x: PartMeasure = times(sign, minus(minus(half, wall), seat.width));
      const width: PartMeasure = times(2, seat.width);
      const row = (y: PartMeasure, z: PartMeasure): PartPoint =>
        [x, y, plus(station, times({ dimension: "{row}" }, seat.pitch), z)];
      const base: PartMeasure = minus(seatHeight, seat.pad);
      const pad: PartMeasure = plus(floor, seatHeight);
      const key: string = `${side}Seat${stretch}`;
      solids[`${key}Base`] = boxSolid("steel", [width, base, seat.depth], [0, 0, 0], { ...BY_VOLUME, copies: {} });
      solids[`${key}Pad`] = boxSolid("polyurethaneFoam", [width, seat.pad, seat.depth], [0, 0, 0], { copies: {} });
      solids[`${key}Back`] = boxSolid("polyurethaneFoam", [width, seat.back, seat.backThickness], [0, 0, 0], { copies: {} });
      groups.push({
        index: "row",
        count: { name: `rows${stretch}`, value: rows, least: 0, reason: "A stretch can be without seats." },
        each: vehicleCopies("row{row}", {
          [`${key}Base`]: row(plus(floor, times(0.5, base)), times(0.5, seat.depth)),
          [`${key}Pad`]: row(minus(pad, times(0.5, seat.pad)), times(0.5, seat.depth)),
          [`${key}Back`]: row(plus(pad, times(0.5, seat.back)), times(-0.5, seat.backThickness)),
        }),
      });
      // An empty stretch leaves the preceding stretch's aisle seat in service.
      if (side === "far") {
        const contact = seatContact(
          [seat.width, seat.depth],
          [minus(times(-1, aisle), times(0.5, seat.width)), pad, plus(station, seat.depth)],
        );
        occupied = [{
          index: `aisleSeat${stretch}`,
          count: { name: `rows${stretch}`, value: rows, least: 0, reason: "A stretch can be without seats." },
          atFirst: memberGroup({ members: { body: { sites: { seat: contact } } } }),
          empty: { groups: occupied },
        }];
      }
    });
  }
  for (const place of build.trucks)
    Object.assign(members, railTruck(build.truck, place, under));

  if (fittings !== undefined) {
    const rail = standingRail({
      x: aisle,
      start: times(-0.5, overhead.length),
      end: times(0.5, overhead.length),
      height: plus(floor, overhead.height),
      ceiling,
      radius: times(0.5, pole.diameter),
      fittings,
    });
    Object.assign(solids, rail.solids);
    Object.assign(sites, rail.sites);
    groups.push(...rail.groups);
  }
  const { platform } = build.doorways;
  const principal = platform.find(({ id }) => id === (params.principal ?? "door"));
  if (principal !== undefined) {
    const { station } = principal;
    const grasp = [
      minus(half, pole.inboard),
      plus(floor, times(0.5, build.ceiling)),
      plus(plus(station, door.leaf), pole.beyondDoor),
    ] as const;
    sites.grabRail = gripContact(
      build.ceiling,
      times(0.5, pole.diameter),
      grasp,
      facing("-x", "+y"),
    );
    sites.threshold = padContact(
      [threshold, times(2, door.leaf)],
      [minus(half, times(0.5, threshold)), floor, station],
      facing("+y"),
    );
    sites.doorway = passageContact(
      [times(2, door.leaf), door.height],
      [half, floor, station],
      facing("+y", "-z"),
    );
    if (fittings !== undefined) {
      // It faces the aisle.
      const button = stopButton({ at: grasp, radius: times(0.5, pole.diameter), out: -1, fittings });
      Object.assign(solids, button.solids);
      members.stopButton = button.member;
    }
  }
  return declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    fixtures,
    couplings,
    ...(fittings === undefined && params.build?.doorways === undefined && {
      pairs: RAIL_DOOR_PAIRS,
      opposed: build.trucks.map(({ id }) => id),
    }),
    groups: [...groups, ...occupied],
    totalKg: build.mass,
    ...(drawings === undefined ? {} : { drawings: rootDrawings }),
  });
}
