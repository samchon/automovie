import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartOutput,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitBus } from "../../../../../templates/vehicles/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeDraw } from "../../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { MATERIAL_DENSITIES } from "../../authored-measures/MATERIAL_DENSITIES";
import { TRANSIT_BUS } from "../../road-vehicle-geometry/TRANSIT_BUS";
import { planTransitBus } from "../../road-vehicle-geometry/planTransitBus";
import { steerWheel } from "../../road-vehicle-geometry/steerWheel";
import { steeringRange } from "../../road-vehicle-geometry/steeringRange";
import { TRANSIT_BUS_AISLE_BAND } from "../../road-vehicle-geometry/TRANSIT_BUS_AISLE_BAND";
import { TRANSIT_BUS_CAB } from "../../road-vehicle-geometry/TRANSIT_BUS_CAB";
import { TRANSIT_BUS_COLORS } from "../../road-vehicle-geometry/TRANSIT_BUS_COLORS";
import { asPartUse } from "../asPartUse";
import { placedPort } from "../placedPort";
import { product } from "../mechanism/product";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import { CLEAR_PANE } from "../mechanism/CLEAR_PANE";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartFixture } from "../mechanism/IPartFixture";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { MATERIAL_FINISH } from "../mechanism/MATERIAL_FINISH";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { defaultPartDrawing } from "../mechanism/defaultPartDrawing";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { gripContact } from "../mechanism/gripContact";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { passageContact } from "../mechanism/passageContact";
import { forwarded } from "../mechanism/forwarded";
import { plus } from "../mechanism/plus";
import { seatContact } from "../mechanism/seatContact";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { repeatedRow } from "../repeatedRow";
import { standingRail } from "../rail/standingRail";
import { stopButton } from "../rail/stopButton";
import { vehicleLamps } from "./vehicleLamps";

const PANE = 0.008;
const TUBE = 0.002;

/**
 * Declare a low-floor transit bus as a composable part standing at `Y = 0` under its centre,
 * facing `+Z` with the curb on `-X`.
 */
export function declareTransitBusPart(
  params: AutoMovieArchetypeTransitBus.IPartParams = {},
): IAutoMoviePartAssembly {
  const build: AutoMovieArchetypeTransitBus.IBuild = { ...TRANSIT_BUS, ...params.build };
  const cab: AutoMovieArchetypeTransitBus.ICab = { ...TRANSIT_BUS_CAB, ...params.cab };
  const paint = { ...TRANSIT_BUS_COLORS, ...params.colors };
  const { aisleWidth, standingFittings, fareReader, drawings } = params;
  const part = busPart(build, cab, paint, { dimension: "aisleWidth" }, standingFittings, fareReader === true, drawings);
  // Note: uses.drawn is retained because IAutoMoviePartAssembly has no assembly-level `bindings` field.
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(part, {
        draw: AutoMovieArchetypeDraw.draw({
          family: "transitBus",
          units: { aisleWidth: "m", insideWidth: "m" },
          limits: {
            aisleWidth: {
              unit: "m",
              minimum: 0,
              maximum: "insideWidth",
              open: "both",
              required: true,
              source: "Clear aisle between the opposing passenger seats.",
            },
          },
          unseeded: "midpoint",
        }),
        bindings: {
          insideWidth: minus(build.width, times(2, build.wall)),
          aisleWidth: aisleWidth ?? middling(TRANSIT_BUS_AISLE_BAND),
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", part),
  });
}

function busPart(
  build: AutoMovieArchetypeTransitBus.IBuild,
  cab: AutoMovieArchetypeTransitBus.ICab,
  paint: Readonly<Record<AutoMovieArchetypeTransitBus.Colored, string>>,
  aisle: PartMeasure,
  fittings: AutoMovieArchetypeTransitBus.IParams["standingFittings"],
  hasFareReader: boolean,
  drawings: AutoMovieArchetypeTransitBus.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { door, wall, endWall, floor, seat, pole, overhead, threshold, bumper, axle, tyre, hub } =
    build;
  const { half: halfW, end: halfL, arch, archTop, well, rear: rearZ } = planTransitBus(build, paint);
  const under = minus(floor, build.floorThickness);
  const ceiling = plus(floor, build.ceiling);
  const roofTop = plus(ceiling, build.roofThickness);
  const bodyFinish = { ...BY_VOLUME, color: paint.body };
  const darkFinish = { ...BY_VOLUME, color: paint.dark };
  const glassFinish = {
    weight: { type: "allocated" as const, density: build.glassDensity },
    color: paint.glass,
    ...CLEAR_PANE,
  };
  const poleFinish = { ...BY_VOLUME, color: paint.poles };
  const seatFinish = { ...BY_VOLUME, color: paint.seats };
  const driverSeatFinish = { ...BY_VOLUME, color: paint.driverSeat };

  const rearAft = minus(rearZ, arch.rear);
  const rearFore = plus(rearZ, arch.rear);
  const frontAft = minus(axle.front, arch.front);
  const frontFore = plus(axle.front, arch.front);
  const floorRun = (aft: PartMeasure, fore: PartMeasure, inset: PartMeasure = 0): IPartSolid =>
    blockSolid("steel", [minus(inset, halfW), under, aft], [minus(halfW, inset), floor, fore], darkFinish);
  const fixtures: Record<string, IPartFixture> = {};
  const solids: Record<string, IPartSolid> = {
    // Between each pair of housings the floor reaches only to their inner faces.
    deckAft: floorRun(times(-1, halfL), rearAft),
    deckRear: floorRun(rearAft, rearFore, well.rear),
    deck: floorRun(rearFore, frontAft),
    deckFront: floorRun(frontAft, frontFore, well.front),
    deckFore: floorRun(frontFore, halfL),
    roof: blockSolid("steel", [times(-1, halfW), ceiling, times(-1, halfL)], [halfW, roofTop, halfL], bodyFinish),
    cooler: blockSolid(
      "steel",
      [times(-0.5, build.cooler.width), roofTop, build.cooler.start],
      [times(0.5, build.cooler.width), build.height, plus(build.cooler.start, build.cooler.length)],
      bodyFinish,
    ),
    frontBumper: blockSolid(
      "rubber",
      [times(-1, halfW), minus(minus(floor, bumper.below), bumper.height), halfL],
      [halfW, minus(floor, bumper.below), plus(halfL, bumper.length)],
      darkFinish,
    ),
    rearBumper: blockSolid(
      "rubber",
      [times(-1, halfW), minus(minus(floor, bumper.below), bumper.height), minus(times(-1, halfL), bumper.length)],
      [halfW, minus(floor, bumper.below), times(-1, halfL)],
      darkFinish,
    ),
    // Front and rear end walls and windshields.
    frontLower: blockSolid(
      "steel",
      [times(-1, halfW), build.skirt, minus(halfL, endWall)],
      [halfW, plus(floor, build.window.endSill), halfL],
      bodyFinish,
    ),
    frontWindshield: blockSolid(
      "glass",
      [plus(times(-1, halfW), wall), plus(floor, build.window.endSill), minus(halfL, PANE)],
      [minus(halfW, wall), ceiling, halfL],
      glassFinish,
    ),
    rearLower: blockSolid(
      "steel",
      [times(-1, halfW), build.skirt, times(-1, halfL)],
      [halfW, plus(floor, build.window.endSill), plus(times(-1, halfL), endWall)],
      bodyFinish,
    ),
    rearGlass: blockSolid(
      "glass",
      [plus(times(-1, halfW), wall), plus(floor, build.window.endSill), times(-1, halfL)],
      [minus(halfW, wall), ceiling, plus(times(-1, halfL), PANE)],
      glassFinish,
    ),
    // Street-side wall (+X) sill, header and glazing.
    streetHeader: blockSolid(
      "steel",
      [minus(halfW, wall), plus(floor, door.height), plus(times(-1, halfL), endWall)],
      [halfW, ceiling, minus(halfL, endWall)],
      bodyFinish,
    ),
    // Curb-side wall (-X) header above doors.
    curbHeader: blockSolid(
      "steel",
      [times(-1, halfW), plus(floor, door.height), plus(times(-1, halfL), endWall)],
      [plus(times(-1, halfW), wall), ceiling, minus(halfL, endWall)],
      bodyFinish,
    ),
  };

  // Geometry clips the openings to the wall and numbers the remaining intervals.
  const wallSpan: PartMeasure = { dimension: "wallSpan" };
  const exclude = build.doorways.map(({ station }) =>
    [minus(station, door.leaf), plus(station, door.leaf)] as const);
  const glazing = plus(floor, build.window.sill);
  const wells = [
    ["Front", axle.front, arch.front, well.front],
    ["Rear", rearZ, arch.rear, well.rear],
  ] as const;
  const arches = wells.map(([, z, reach]) => [minus(z, reach), plus(z, reach)] as const);
  const sheet = build.housing.sheet;
  const wallPanel = (
    name: string,
    panel: IPartSolid,
    gaps: readonly (readonly [PartMeasure, PartMeasure])[],
    pitch?: number,
  ): void => {
    const course = (intervals: { only: number[] } | { except: number[] }): NonNullable<IPartSolid["course"]> => ({
      shape: { type: "line", along: "z", align: "center", length: minus(build.length, times(2, endWall)) },
      fill: { length: "wallSpan", exclude: gaps, intervals },
      least: 0,
      ...(pitch === undefined ? {} : { spacing: { most: pitch } }),
    });
    // The post's offset depends on the cell span. Bind its frame inside the course.
    const install = (id: string, intervals: { only: number[] } | { except: number[] }): void => {
      const drawing = drawings?.["body-" + id] ?? drawings?.["body-" + name];
      const solid = { ...panel, ...(drawing && { drawing }) };
      const leaf = AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape, material: solid.material, ...MATERIAL_FINISH[solid.material],
          ...(solid.baseColor === undefined ? {} : { baseColor: solid.baseColor }),
          ...(solid.color === undefined ? {} : { color: solid.color }),
          ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
          ...(solid.roughness === undefined ? {} : { roughness: solid.roughness }),
          ...(solid.emissive === undefined ? {} : { emissive: solid.emissive }),
          weight: solid.weight ?? { type: "density", kgPerM3: MATERIAL_DENSITIES[solid.material] },
        },
        ports: { origin: placedPort({ at: [0, 0, 0], accepts: "base" }) },
        drawing: drawing ?? defaultPartDrawing(solid),
      });
      const panelPart = AutoMovieArchetypePart.assemble({
        base: "body",
        uses: {
          body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
            base: placedPort({ at: [0, 0, 0], accepts: "base" }),
            "solid-panel": placedPort({ at: solid.at, turn: solid.out === undefined ? solid.turn : { out: solid.out } }),
          })),
          "body-panel": AutoMovieArchetypePart.use(leaf),
        },
        joins: { "body-panel": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "solid-panel"), AutoMovieArchetypePart.ref("body-panel", "origin")) },
        ports: { base: AutoMovieArchetypePart.ref("body", "base") },
      });
      fixtures["body-" + id] = {
        by: { at: [0, 0, 0] },
        part: repeatedRow("section", panelPart, course(intervals), []),
      };
    };
    const overrides: number[] = [];
    for (let gap = 0; gap <= gaps.length; gap++) {
      const id = gap === gaps.length ? name + "End" : name + gap;
      if (drawings?.["body-" + id] === undefined) continue;
      overrides.push(gap);
      install(id, { only: [gap] });
    }
    install(name, { except: overrides });
  };
  for (const [side, sign, openings] of [["street", 1, []], ["curb", -1, exclude]] as const) {
    const x = times(sign, minus(halfW, times(0.5, wall)));
    wallPanel(side + "Sill", boxSolid(
      "steel", [wall, minus(glazing, build.skirt), wallSpan],
      [x, times(0.5, plus(build.skirt, glazing)), 0], bodyFinish,
    ), [...openings, ...arches]);
    const paneHeight = minus(door.height, build.window.sill);
    const paneY = plus(glazing, times(0.5, paneHeight));
    const clear = minus(wallSpan, build.window.post);
    wallPanel(side + "Glass", boxSolid(
      "glass", [PANE, paneHeight, clear], [x, paneY, times(0.5, build.window.post)], glassFinish,
    ), openings, build.window.pitch);
    wallPanel(side + "GlassPost", boxSolid(
      "steel", [wall, paneHeight, build.window.post], [x, paneY, times(-0.5, clear)], bodyFinish,
    ), openings, build.window.pitch);
    for (const [end, z, reach, width] of wells) {
      const name = side + end;
      const span = times(2, reach);
      const room = minus(width, wall);
      const height = minus(archTop, sheet, floor);
      const inner = minus(halfW, width);
      const middle = plus(floor, times(0.5, height));
      solids[name + "Arch"] = boxSolid("steel", [wall, minus(glazing, archTop), span],
        [x, times(0.5, plus(archTop, glazing)), z], bodyFinish);
      solids[name + "Housing"] = boxSolid("steel", [sheet, height, span],
        [times(sign, plus(inner, times(0.5, sheet))), middle, z], darkFinish);
      solids[name + "Cover"] = boxSolid("steel", [room, sheet, span],
        [times(sign, plus(inner, times(0.5, room))), minus(archTop, times(0.5, sheet)), z], darkFinish);
      const endX = times(sign, plus(inner, times(0.5, plus(room, sheet))));
      const edge = minus(reach, times(0.5, sheet));
      solids[name + "Ends"] = boxSolid("steel", [minus(room, sheet), height, sheet], [0, 0, 0], {
        ...darkFinish,
        copies: { fore: [endX, middle, plus(z, edge)], aft: [endX, middle, minus(z, edge)] },
      });
    }
  }

  // Passenger seats on street (+X) and curb (-X) sides flanking the aisle.
  const seatInner: PartMeasure = times(0.5, aisle);
  const seatSpan: PartMeasure = minus(times(2, seat.width), seat.gap);
  const seatMidX: PartMeasure = plus(seatInner, times(0.5, seatSpan));
  const addPassengerSeats = (prefix: string, sign: 1 | -1, stations: readonly number[]): void => {
    const x: PartMeasure = times(sign, seatMidX);
    const cushions: Record<string, PartPoint> = {};
    const backs: Record<string, PartPoint> = {};
    const supports: Record<string, PartPoint> = {};
    const supportHeight = minus(seat.height, seat.cushion);
    stations.forEach((front, idx) => {
      const z = minus(front, times(0.5, seat.depth));
      supports[`s${idx}`] = [times(sign, plus(seatInner, seat.width)), plus(floor, times(0.5, supportHeight)), z];
      cushions[`s${idx}`] = [x, minus(plus(floor, seat.height), times(0.5, seat.cushion)), z];
      backs[`s${idx}`] = [
        x,
        plus(plus(floor, seat.height), times(0.5, seat.back)),
        minus(front, seat.depth, times(0.5, seat.backThickness)),
      ];
    });
    solids[`${prefix}SeatSupport`] = boxSolid(
      "steel", [seat.support.width, supportHeight, seat.support.depth], [0, 0, 0],
      { ...darkFinish, copies: supports },
    );
    solids[`${prefix}SeatCushion`] = boxSolid(
      "foamRubber",
      [seatSpan, seat.cushion, seat.depth],
      [0, 0, 0],
      { ...seatFinish, copies: cushions },
    );
    solids[`${prefix}SeatBack`] = boxSolid(
      "foamRubber",
      [seatSpan, seat.back, seat.backThickness],
      [0, 0, 0],
      { ...seatFinish, copies: backs },
    );
  };
  addPassengerSeats("street", 1, build.rows.street);
  addPassengerSeats("curb", -1, build.rows.curb);
  const sampleSeatZ = build.rows.street[build.rows.seat];

  // Driver's raised platform and seat on the street (+X) front side.
  const platY = plus(floor, cab.platform.height);
  const wheelZ = plus(axle.front, cab.wheel.ahead);
  const driverSeatZ = minus(wheelZ, cab.seat.behind);
  solids.driverPlatform = blockSolid(
    "steel",
    [minus(minus(halfW, wall), cab.platform.width), floor, plus(axle.front, arch.front)],
    [minus(halfW, wall), platY, minus(halfL, endWall)],
    darkFinish,
  );
  solids.driverPedestal = boxSolid(
    "steel",
    [cab.seat.pedestal.width, minus(cab.seat.height, cab.seat.cushion), cab.seat.pedestal.depth],
    [cab.across, plus(platY, times(0.5, minus(cab.seat.height, cab.seat.cushion))), driverSeatZ],
    darkFinish,
  );
  solids.driverCushion = boxSolid(
    "foamRubber",
    [cab.seat.width, cab.seat.cushion, cab.seat.depth],
    [cab.across, minus(plus(platY, cab.seat.height), times(0.5, cab.seat.cushion)), driverSeatZ],
    driverSeatFinish,
  );
  solids.driverBack = boxSolid(
    "foamRubber",
    [cab.seat.width, cab.seat.back, cab.seat.backThickness],
    [
      cab.across,
      plus(plus(platY, cab.seat.height), times(0.5, cab.seat.back)),
      minus(minus(driverSeatZ, times(0.5, cab.seat.depth)), times(0.5, cab.seat.backThickness)),
    ],
    driverSeatFinish,
  );
  // Steering column from floor up to wheel hub.
  const wheelCenter: PartPoint = [cab.across, plus(platY, cab.wheel.height), wheelZ];
  solids.steeringColumn = barSolid(
    "steel",
    [times(0.5, cab.wheel.column), 0],
    [cab.across, platY, plus(wheelZ, cab.wheel.foot)],
    wheelCenter,
    darkFinish,
  );

  const sites: Record<string, IPartContact> = {
    aisle: padContact([aisle, minus(build.length, times(2, endWall))], [0, floor, 0], facing("+y")),
    ...(sampleSeatZ === undefined ? {} : {
      seat: seatContact(
        [seat.width, seat.depth],
        [plus(seatInner, times(0.5, seat.width)), plus(floor, seat.height), sampleSeatZ],
      ),
    }),
    driverSeat: seatContact(
      [cab.seat.width, cab.seat.depth],
      [cab.across, plus(platY, cab.seat.height), plus(driverSeatZ, times(0.5, cab.seat.depth))],
    ),
  };

  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [];

  // Steering wheel with left and right rim grips.
  const wheelRadius = times(0.5, cab.wheel.diameter);
  const halfRim = times(0.5, cab.wheel.rim);
  const gripRadius = minus(wheelRadius, halfRim);
  const wheelTurn = { out: [0, cab.wheel.height, times(-1, cab.wheel.foot)], along: [1, 0, 0] } as const;
  const steeringLimit = product(cab.lock, cab.ratio);
  members.wheel = {
    joint: {
      type: "hinge",
      at: wheelCenter,
      turn: wheelTurn,
      range: [times(-1, steeringLimit), steeringLimit],
      home: 0,
    },
    solids: {
      rim: {
        ...tubeSolid(
          "rubber", [wheelRadius, minus(wheelRadius, cab.wheel.rim)], cab.wheel.rim,
          wheelCenter, { ...darkFinish, turn: wheelTurn },
        ),
        origin: [0, halfRim, 0],
        sites: {
          leftSteeringGrip: gripContact(0.12, halfRim, [gripRadius, halfRim, 0], facing("+y", "+z")),
          rightSteeringGrip: gripContact(0.12, halfRim, [times(-1, gripRadius), halfRim, 0], facing("+y", "+z")),
        },
      },
      spoke: barSolid(
        "steel",
        [times(0.5, cab.wheel.spoke), 0],
        [minus(cab.across, gripRadius), wheelCenter[1], wheelZ],
        [plus(cab.across, gripRadius), wheelCenter[1], wheelZ],
        darkFinish,
      ),
    },
  };

  // Both the heel port and the sole contact are expressed on the plate.
  const pedalHeelZ = plus(wheelZ, cab.pedals.ahead);
  const { width, thickness, length, lean, travel } = cab.pedals;
  for (const [name, offset] of [
    ["accelerator", cab.pedals.accelerator],
    ["brake", cab.pedals.brake],
  ] as const) {
    const heel: PartPoint = [minus(cab.across, offset), platY, pedalHeelZ];
    members[name] = {
      joint: { type: "hinge", at: heel, turn: facing("+x", "+z"), range: [0, travel], home: 0 },
      solids: {
        plate: {
          ...boxSolid("steel", [width, thickness, length], heel, {
            ...darkFinish, turn: tilted("x", times(-1, lean)),
          }),
          origin: [0, times(-0.5, thickness), times(-0.5, length)],
          sites: { [`${name}Pad`]: padContact([width, length], [0, times(0.5, thickness), 0], facing("+y")) },
        },
      },
    };
  }

  // Four road wheels: front pair steered by `wheel`, all four rolling endlessly.
  const wheelX = minus(minus(halfW, tyre.inset), times(0.5, tyre.width));
  const spinTurn = facing("+x", "+z");
  const addWheel = (
    name: string,
    sign: 1 | -1,
    z: PartMeasure,
    on?: string,
  ): void => {
    const x: PartMeasure = times(sign, wheelX);
    const near: PartPoint = [minus(x, times(0.5, tyre.width)), tyre.radius, z];
    members[name] = {
      ...(on === undefined ? {} : { on }),
      joint: { type: "hinge", at: [x, tyre.radius, z], turn: spinTurn, range: "endless" },
      solids: {
        tyre: tubeSolid("rubber", [tyre.radius, hub.radius], tyre.width, near, {
          ...darkFinish,
          turn: spinTurn,
        }),
        hub: tubeSolid("aluminium", [hub.radius, 0], plus(hub.inside, hub.proud), [
          minus(plus(x, times(times(0.5, sign), tyre.width)), sign < 0 ? hub.proud : hub.inside),
          tyre.radius,
          z,
        ], { ...bodyFinish, turn: spinTurn }),
      },
      ports: { [`${name}Mark`]: { at: [x, tyre.radius, plus(z, tyre.radius)], turn: spinTurn } },
      treads: {
        [`${name}Road`]: {
          at: near,
          turn: spinTurn,
          radius: tyre.radius,
          width: tyre.width,
          material: "rubber",
        },
      },
    };
  };
  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    const steerName = `front${side}Wheel`;
    const offset = times(sign, wheelX);
    members[steerName] = {
      joint: {
        type: "hinge",
        at: [offset, tyre.radius, axle.front],
        turn: facing("+y"),
        range: steeringRange(cab.lock, axle.wheelbase, offset),
        home: 0,
        drive: "follower",
      },
    };
    couplings.push(
      steerWheel<string>({
        id: steerName,
        ratio: cab.ratio,
        wheelbase: axle.wheelbase,
        offset,
      }),
    );
    addWheel(`front${side}Spin`, sign, axle.front, steerName);
    addWheel(`rear${side}Spin`, sign, rearZ);
  }

  // Curbside doorways with coupled sliding leaves, thresholds and grab rails.
  for (const { id, station, pole: side } of build.doorways) {
    const doorwayWidth = times(2, door.leaf);
    sites[`${id}Doorway`] = passageContact(
      [doorwayWidth, door.height],
      [times(-1, halfW), floor, station],
      facing("+y", "+x"),
    );
    sites[`${id}Threshold`] = padContact(
      [threshold, doorwayWidth],
      [plus(times(-1, halfW), times(0.5, threshold)), floor, station],
      facing("+y"),
    );
    const poleZ = plus(station, times(side, plus(door.leaf, pole.beyondDoor)));
    const poleX = times(-1, pole.across);
    solids[`${id}GrabRail`] = tubeSolid(
      "steel",
      [times(0.5, pole.diameter), minus(times(0.5, pole.diameter), TUBE)],
      build.ceiling,
      [poleX, floor, poleZ],
      poleFinish,
    );
    sites[`${id}GrabRail`] = gripContact(
      build.ceiling,
      times(0.5, pole.diameter),
      [poleX, plus(floor, times(0.5, build.ceiling)), poleZ],
      facing("+x", "+y"),
    );
    const leafX = plus(plus(minus(wall, halfW), door.gap), times(0.5, door.thickness));
    const mark: PartPoint = [leafX, plus(floor, times(0.5, door.height)), station];
    const makeLeaf = (way: 1 | -1, follower: boolean): IPartMember => ({
      ports: { [`${id}Door${follower ? "Follower" : ""}Mark`]: { at: mark } },
      joint: {
        type: "slide",
        at: mark,
        turn: facing(way > 0 ? "+z" : "-z"),
        range: [0, door.leaf],
        home: 0,
        ...(follower ? { drive: "follower" } : {}),
      },
      solids: {
        panel: boxSolid(
          "steel",
          [door.thickness, door.panel, door.leaf],
          [leafX, plus(floor, times(0.5, door.panel)), plus(station, product(times(0.5, way), door.leaf))],
          bodyFinish,
        ),
        glass: boxSolid(
          "glass",
          [PANE, minus(minus(door.height, door.panel), door.cap), door.leaf],
          [
            leafX,
            plus(plus(floor, door.panel), times(0.5, minus(minus(door.height, door.panel), door.cap))),
            plus(station, product(times(0.5, way), door.leaf)),
          ],
          glassFinish,
        ),
        cap: boxSolid(
          "steel",
          [door.thickness, door.cap, door.leaf],
          [leafX, minus(plus(floor, door.height), times(0.5, door.cap)), plus(station, product(times(0.5, way), door.leaf))],
          bodyFinish,
        ),
      },
    });
    members[`${id}Door`] = makeLeaf(1, false);
    members[`${id}DoorFollower`] = makeLeaf(-1, true);
    couplings.push(following(`${id}DoorFollower`, `${id}Door`, 1));
  }

  // Optional overhead standing rail, hanging straps and stop button.
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  if (fittings !== undefined) {
    const rail = standingRail({
      x: overhead.across,
      start: overhead.start,
      end: overhead.end,
      height: plus(floor, overhead.height),
      ceiling,
      radius: times(0.5, pole.diameter),
      fittings,
    });
    Object.assign(solids, rail.solids);
    Object.assign(sites, rail.sites);
    groups.push(...rail.groups);
    if (build.doorways.length !== 0) {
      const poleZ: PartMeasure = {
        function: "ordered",
        by: build.doorways.map(({ station }) => station),
        values: build.doorways.map(({ station, pole: side }) =>
          plus(station, product(side, plus(door.leaf, pole.beyondDoor))),
        ),
        index: 0,
      };
      const btn = stopButton({
        at: [times(-1, pole.across), plus(floor, times(0.5, build.ceiling)), poleZ],
        radius: times(0.5, pole.diameter),
        out: 1,
        fittings,
      });
      Object.assign(solids, btn.solids);
      members.stopButton = btn.member;
    }
  }

  // Optional fare reader ahead of the front doorway.
  if (hasFareReader) {
    const { reader } = build;
    const rx = times(-1, reader.across);
    solids.farePost = tubeSolid(
      "steel",
      [times(0.5, reader.post.diameter), 0],
      reader.post.height,
      [rx, floor, reader.station],
      darkFinish,
    );
    solids.fareHead = boxSolid(
      "abs",
      [reader.head.width, reader.head.height, reader.head.depth],
      [rx, plus(plus(floor, reader.post.height), times(0.5, reader.head.height)), reader.station],
      darkFinish,
    );
    sites.fareReader = padContact(
      [reader.head.width, reader.head.depth],
      [rx, plus(plus(floor, reader.post.height), reader.head.height), reader.station],
      facing("+y"),
    );
  }

  const { lamp } = build;
  const lampX = (sign: 1 | -1): PartMeasure => times(sign, minus(minus(halfW, lamp.inset), times(0.5, lamp.width)));
  const lampY: PartMeasure = plus(plus(floor, lamp.above), times(0.5, lamp.height));
  const indY: PartMeasure = plus(plus(plus(floor, lamp.above), lamp.height), times(0.5, lamp.indicator));
  const lit = vehicleLamps(lamp, {
    heads: [
      { name: "headlampLeft", solid: "headlampLeft", at: [lampX(1), lampY, plus(halfL, times(0.5, lamp.depth))] },
      { name: "headlampRight", solid: "headlampRight", at: [lampX(-1), lampY, plus(halfL, times(0.5, lamp.depth))] },
    ],
    tails: [{ solid: "tailLampLeft" }, { solid: "tailLampRight" }],
    leftIndicators: [{ solid: "frontIndicatorLeft" }, { solid: "rearIndicatorLeft" }],
    rightIndicators: [{ solid: "frontIndicatorRight" }, { solid: "rearIndicatorRight" }],
  });
  for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
    const x = lampX(sign);
    solids[`headlamp${side}`] = boxSolid(
      "abs",
      [lamp.width, lamp.height, lamp.depth],
      [x, lampY, halfL],
      lit.finish.head,
    );
    solids[`frontIndicator${side}`] = boxSolid(
      "abs",
      [lamp.width, lamp.indicator, lamp.depth],
      [x, indY, halfL],
      lit.finish.indicator,
    );
    solids[`tailLamp${side}`] = boxSolid(
      "abs",
      [lamp.width, lamp.height, lamp.depth],
      [x, lampY, times(-1, halfL)],
      lit.finish.tail,
    );
    solids[`rearIndicator${side}`] = boxSolid(
      "abs",
      [lamp.width, lamp.indicator, lamp.depth],
      [x, indY, times(-1, halfL)],
      lit.finish.indicator,
    );
  }

  const allMembers: Record<string, IPartMember> = { body: { solids, sites }, ...members };
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const pubPorts: Record<string, IAutoMoviePartRef> = {};
  const pubSites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: Record<string, NonNullable<IAutoMoviePartAssembly["bands"]>[string]> = {};
  const frames: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const contacts: Record<string, Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]>> = {};

  for (const name of Object.keys(allMembers)) {
    frames[name] = {};
    contacts[name] = {};
  }
  frames.body!.base = placedPort({ at: [0, 0, 0], accepts: "base" });
  pubPorts.base = AutoMovieArchetypePart.ref("body", "base");

  for (const [name, member] of Object.entries(allMembers)) {
    if (name !== "body") {
      const carrier = member.on ?? "body";
      const by = member.joint ?? member.mount ?? { at: [0, 0, 0] as const };
      const source = AutoMovieArchetypePart.ref(carrier, `${name}Mount`);
      const target = AutoMovieArchetypePart.ref(name, "root");
      frames[carrier]![source.name] = placedPort(by);
      frames[name]!.root = member.joint === undefined
        ? placedPort({ at: [0, 0, 0], accepts: "base" })
        : placedPort({ at: member.joint.at, turn: member.joint.turn, accepts: "base" });
      if (!("type" in by)) {
        joins[name] = AutoMovieArchetypePart.fixed(source, target);
      } else {
        const joint: IAutoMoviePartAxis = {
          type: by.type, from: source, to: target, range: by.range,
          ...(by.home === undefined ? {} : { home: by.home }),
          ...(by.drive === undefined ? {} : { drive: by.drive }),
        };
        joins[name] = joint;
        controls[name] = { joint: name };
      }
    }
    for (const [key, solid] of Object.entries(member.solids ?? {})) {
      const id = `${name}-${key}`;
      const drawing = solid.yields !== undefined ? undefined : (drawings?.[id] ?? solid.drawing ?? defaultPartDrawing(solid));
      const local: Record<string, IAutoMoviePartLeaf.IPort> = { origin: placedPort({ at: solid.origin ?? [0, 0, 0], accepts: "base" }), ...solid.ports };
      const localSites: Record<string, NonNullable<IAutoMoviePartLeaf["sites"]>[string]> = {};
      for (const [site, { at, turn, ...surface }] of Object.entries(solid.sites ?? {})) {
        const mount = placedPort({ at, turn });
        local[site] = mount;
        localSites[site] = { ...surface, frame: mount.frame };
        const ref = AutoMovieArchetypePart.ref(id, site);
        pubPorts[site] = ref;
        pubSites[site] = ref;
      }
      const leaf = AutoMovieArchetypePart.leaf({
        element: {
          shape: solid.shape, material: solid.material, ...MATERIAL_FINISH[solid.material],
          ...(solid.baseColor === undefined ? {} : { baseColor: solid.baseColor }),
          ...(solid.color === undefined ? {} : { color: solid.color }),
          ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
          ...(solid.roughness === undefined ? {} : { roughness: solid.roughness }),
          ...(solid.emissive === undefined ? {} : { emissive: solid.emissive }),
          weight: solid.weight ?? { type: "density", kgPerM3: MATERIAL_DENSITIES[solid.material] },
        },
        ports: local,
        ...(solid.sites === undefined ? {} : { sites: localSites }),
        ...(drawing === undefined ? {} : { drawing }),
        ...(solid.yields === undefined ? {} : { yields: solid.yields }),
      });
      const place = `solid-${key}`;
      if (solid.copies !== undefined) {
        uses[id] = AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(leaf), Object.keys(solid.copies).map((copy) => ({ key: copy })));
        for (const [copy, at] of Object.entries(solid.copies)) {
          frames[name]![`${place}-${copy}`] = placedPort({ at, turn: solid.out === undefined ? solid.turn : { out: solid.out } });
          joins[`${id}-${copy}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, `${place}-${copy}`), AutoMovieArchetypePart.ref(id, "origin", copy));
        }
      } else {
        frames[name]![place] = placedPort({ at: solid.at, turn: solid.out === undefined ? solid.turn : { out: solid.out } });
        uses[id] = AutoMovieArchetypePart.use(leaf);
        joins[id] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(name, place), AutoMovieArchetypePart.ref(id, "origin"));
      }
    }
    for (const [key, { at, turn, ...surface }] of Object.entries(member.sites ?? {})) {
      const mount = placedPort({ at, turn });
      contacts[name]![key] = { ...surface, frame: mount.frame };
      frames[name]![key] = mount;
      pubPorts[key] = AutoMovieArchetypePart.ref(name, key);
      pubSites[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, place] of Object.entries(member.ports ?? {})) {
      frames[name]![key] = placedPort(place);
      pubPorts[key] = AutoMovieArchetypePart.ref(name, key);
    }
    for (const [key, { at, turn, radius, width, material }] of Object.entries(member.treads ?? {})) {
      frames[name]![key] = placedPort({ at, turn });
      bands[key] = { at: AutoMovieArchetypePart.ref(name, key), axis: { joint: name }, coaxialGap: 0, coaxialAngle: 0, radius, interval: [0, width], material };
    }
  }
  for (const [name, fixture] of Object.entries(fixtures)) {
    uses[name] = asPartUse(fixture.part);
    const carrier = fixture.on ?? "body";
    const source = AutoMovieArchetypePart.ref(carrier, `${name}Mount`);
    frames[carrier]![source.name] = placedPort(fixture.by);
    joins[name] = AutoMovieArchetypePart.fixed(source, AutoMovieArchetypePart.ref(name, fixture.port ?? "base"));
  }
  const lights: Record<string, NonNullable<IAutoMoviePartAssembly["lights"]>[string]> = {};
  for (const [name, { on = "body", light, ...place }] of Object.entries(lit.lights)) {
    const anchor = `light-${name}`;
    frames[on]![anchor] = placedPort(place);
    lights[name] = { ...light, at: AutoMovieArchetypePart.ref(on, anchor) };
  }
  const outputs: IAutoMoviePartOutput[] = lit.outputs.map((entry) => {
    const base = { channel: entry.channel, factor: entry.factor ?? 1, ...(entry.rest === undefined ? {} : { rest: entry.rest }) };
    if (entry.type === "look") {
      return { ...base, to: { type: "look" as const, part: `${entry.on ?? "body"}-${entry.solid}`, property: entry.property } };
    }
    return { ...base, to: { type: "light" as const, light: entry.light, property: entry.property } };
  });
  for (const name of Object.keys(allMembers)) {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(frames[name]!, contacts[name]!));
  }
  for (const { id } of lit.channels) controls[id] = { channel: id };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    groups,
    ...(drawings === undefined ? {} : {
      childDrawings: Object.fromEntries(Object.entries(drawings).flatMap(([key, drawing]) =>
        drawing === undefined || Object.hasOwn(uses, key) ? [] : [[key, drawing] as const])),
    }),
    uses,
    joins,
    ports: pubPorts,
    sites: pubSites,
    controls,
    bands,
    lights,
    outputs,
    rig: {
      channels: lit.channels,
      couplings,
      restPairs: [{ from: "leftSteeringGrip", to: "rightSteeringGrip" }],
      ...(fittings === undefined ? {
        symmetries: [
          AutoMovieArchetypeLocalFrame.mirrorSides({
            id: "sides",
            across: "x",
            pairs: [
              ["frontLeftSpin", "frontRightSpin"],
              ["rearLeftSpin", "rearRightSpin"],
              ["frontLeftWheel", "frontRightWheel"],
              ["indicatorLeft", "indicatorRight"],
            ],
            opposed: ["wheel", "frontLeftWheel", "frontRightWheel"],
          }),
        ],
      } : {}),
    },
    totalKg: build.mass,
  });
}
