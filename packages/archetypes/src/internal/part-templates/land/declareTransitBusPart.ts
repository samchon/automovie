import type {
  IAutoMovieModelCoupling,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitBus as TransitBus } from "../../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { TRANSIT_BUS } from "../../road-vehicle-geometry/TRANSIT_BUS";
import { TRANSIT_BUS_AISLE_BAND } from "../../road-vehicle-geometry/TRANSIT_BUS_AISLE_BAND";
import { TRANSIT_BUS_CAB } from "../../road-vehicle-geometry/TRANSIT_BUS_CAB";
import { TRANSIT_BUS_COLORS } from "../../road-vehicle-geometry/TRANSIT_BUS_COLORS";
import type { IStatedCount } from "../IStatedCount";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import { CLEAR_PANE } from "../mechanism/CLEAR_PANE";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { barSolid } from "../mechanism/barSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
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
import { sized } from "../mechanism/sized";
import { tilted } from "../mechanism/tilted";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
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
  params: TransitBus.IPartParams = {},
): IAutoMoviePartAssembly {
  const build: TransitBus.IBuild = { ...TRANSIT_BUS, ...params.build };
  const cab: TransitBus.ICab = { ...TRANSIT_BUS_CAB, ...params.cab };
  const paint = { ...TRANSIT_BUS_COLORS, ...params.colors };
  const { aisleWidth, standingFittings, fareReader, drawings } = params;
  return declareDrawnPart<TransitBus.Dimension>(
    {
      family: "transitBus",
      units: { aisleWidth: "m" },
      limits: {
        aisleWidth: {
          unit: "m",
          minimum: 0,
          maximum: build.width - 2 * build.wall,
          open: "both",
          required: true,
          source: "Clear aisle between the opposing passenger seats.",
        },
      },
    },
    sized<TransitBus.Dimension>(
      { aisleWidth: middling(TRANSIT_BUS_AISLE_BAND) },
      { ...(aisleWidth === undefined ? {} : { aisleWidth }) },
    ),
    ({ aisleWidth: aisle }) =>
      busPart(build, cab, paint, aisle, standingFittings, fareReader === true, drawings),
  );
}

function busPart(
  build: TransitBus.IBuild,
  cab: TransitBus.ICab,
  paint: Readonly<Record<TransitBus.Colored, string>>,
  aisle: PartMeasure,
  fittings: TransitBus.IParams["standingFittings"],
  hasFareReader: boolean,
  drawings: TransitBus.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { door, wall, endWall, floor, seat, pole, overhead, threshold, bumper, axle, tyre, hub } =
    build;
  const halfW = 0.5 * build.width;
  const halfL = 0.5 * build.length;
  const under = floor - build.floorThickness;
  const ceiling = floor + build.ceiling;
  const roofTop = ceiling + build.roofThickness;
  const rearZ = axle.front - axle.wheelbase;

  const bodyFinish = { ...BY_VOLUME, color: paint.body };
  const darkFinish = { ...BY_VOLUME, color: paint.dark };
  const glassFinish = { ...BY_VOLUME, color: paint.glass, ...CLEAR_PANE };
  const poleFinish = { ...BY_VOLUME, color: paint.poles };
  const seatFinish = { ...BY_VOLUME, color: paint.seats };
  const driverSeatFinish = { ...BY_VOLUME, color: paint.driverSeat };

  const solids: Record<string, IPartSolid> = {
    deck: blockSolid("steel", [-halfW, under, -halfL], [halfW, floor, halfL], darkFinish),
    roof: blockSolid("steel", [-halfW, ceiling, -halfL], [halfW, roofTop, halfL], bodyFinish),
    cooler: blockSolid(
      "steel",
      [-0.5 * build.cooler.width, roofTop, build.cooler.start],
      [0.5 * build.cooler.width, build.height, build.cooler.start + build.cooler.length],
      bodyFinish,
    ),
    frontBumper: blockSolid(
      "rubber",
      [-halfW, floor - bumper.below - bumper.height, halfL],
      [halfW, floor - bumper.below, halfL + bumper.length],
      darkFinish,
    ),
    rearBumper: blockSolid(
      "rubber",
      [-halfW, floor - bumper.below - bumper.height, -halfL - bumper.length],
      [halfW, floor - bumper.below, -halfL],
      darkFinish,
    ),
    // Front and rear end walls and windshields.
    frontLower: blockSolid(
      "steel",
      [-halfW, build.skirt, halfL - endWall],
      [halfW, floor + build.window.endSill, halfL],
      bodyFinish,
    ),
    frontWindshield: blockSolid(
      "glass",
      [-halfW + wall, floor + build.window.endSill, halfL - PANE],
      [halfW - wall, ceiling, halfL],
      glassFinish,
    ),
    rearLower: blockSolid(
      "steel",
      [-halfW, build.skirt, -halfL],
      [halfW, floor + build.window.endSill, -halfL + endWall],
      bodyFinish,
    ),
    rearGlass: blockSolid(
      "glass",
      [-halfW + wall, floor + build.window.endSill, -halfL],
      [halfW - wall, ceiling, -halfL + PANE],
      glassFinish,
    ),
    // Street-side wall (+X) sill, header and glazing.
    streetSill: blockSolid(
      "steel",
      [halfW - wall, build.skirt, -halfL + endWall],
      [halfW, floor + build.window.sill, halfL - endWall],
      bodyFinish,
    ),
    streetHeader: blockSolid(
      "steel",
      [halfW - wall, floor + door.height, -halfL + endWall],
      [halfW, ceiling, halfL - endWall],
      bodyFinish,
    ),
    streetGlass: blockSolid(
      "glass",
      [halfW - PANE, floor + build.window.sill, -halfL + endWall],
      [halfW, floor + door.height, halfL - endWall],
      glassFinish,
    ),
    // Curb-side wall (-X) header above doors.
    curbHeader: blockSolid(
      "steel",
      [-halfW, floor + door.height, -halfL + endWall],
      [-halfW + wall, ceiling, halfL - endWall],
      bodyFinish,
    ),
  };

  // Curb-side solid segments between doorways (ordered by station).
  const orderedDoors = [...build.doorways].sort((a, b) => a.station - b.station);
  let cursor = -halfL + endWall;
  orderedDoors.forEach((entry, index) => {
    const start = entry.station - door.leaf;
    if (start > cursor) {
      solids[`curbSill${index}`] = blockSolid(
        "steel",
        [-halfW, build.skirt, cursor],
        [-halfW + wall, floor + build.window.sill, start],
        bodyFinish,
      );
      solids[`curbGlass${index}`] = blockSolid(
        "glass",
        [-halfW, floor + build.window.sill, cursor],
        [-halfW + PANE, floor + door.height, start],
        glassFinish,
      );
    }
    cursor = entry.station + door.leaf;
  });
  if (halfL - endWall > cursor) {
    solids.curbSillEnd = blockSolid(
      "steel",
      [-halfW, build.skirt, cursor],
      [-halfW + wall, floor + build.window.sill, halfL - endWall],
      bodyFinish,
    );
    solids.curbGlassEnd = blockSolid(
      "glass",
      [-halfW, floor + build.window.sill, cursor],
      [-halfW + PANE, floor + door.height, halfL - endWall],
      glassFinish,
    );
  }

  // Passenger seats on street (+X) and curb (-X) sides flanking the aisle.
  const seatOuter = halfW - wall;
  const seatInner: PartMeasure = times(0.5, aisle);
  const seatMidX: PartMeasure = times(0.5, plus(seatInner, seatOuter));
  const seatSpan: PartMeasure = minus(seatOuter, seatInner);
  const addPassengerSeats = (prefix: string, sign: 1 | -1, stations: readonly number[]): void => {
    const x: PartMeasure = times(sign, seatMidX);
    const cushions: Record<string, PartPoint> = {};
    const backs: Record<string, PartPoint> = {};
    stations.forEach((z, idx) => {
      cushions[`s${idx}`] = [x, floor + seat.height - 0.5 * seat.cushion, z];
      backs[`s${idx}`] = [
        x,
        floor + seat.height + 0.5 * seat.back,
        z - 0.5 * seat.depth - 0.5 * seat.backThickness,
      ];
    });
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
  const sampleSeatZ = build.rows.street[build.rows.seat] ?? build.rows.street[0] ?? 0;

  // Driver's raised platform and seat on the street (+X) front side.
  const platY = floor + cab.platform.height;
  const wheelZ = axle.front + cab.wheel.ahead;
  const driverSeatZ = wheelZ - cab.seat.behind;
  solids.driverPlatform = blockSolid(
    "steel",
    [halfW - wall - cab.platform.width, floor, driverSeatZ - 0.6],
    [halfW - wall, platY, halfL - endWall],
    darkFinish,
  );
  solids.driverPedestal = boxSolid(
    "steel",
    [cab.seat.pedestal.width, cab.seat.height - cab.seat.cushion, cab.seat.pedestal.depth],
    [cab.across, platY + 0.5 * (cab.seat.height - cab.seat.cushion), driverSeatZ],
    darkFinish,
  );
  solids.driverCushion = boxSolid(
    "foamRubber",
    [cab.seat.width, cab.seat.cushion, cab.seat.depth],
    [cab.across, platY + cab.seat.height - 0.5 * cab.seat.cushion, driverSeatZ],
    driverSeatFinish,
  );
  solids.driverBack = boxSolid(
    "foamRubber",
    [cab.seat.width, cab.seat.back, cab.seat.backThickness],
    [
      cab.across,
      platY + cab.seat.height + 0.5 * cab.seat.back,
      driverSeatZ - 0.5 * cab.seat.depth - 0.5 * cab.seat.backThickness,
    ],
    driverSeatFinish,
  );
  // Steering column from floor up to wheel hub.
  const wheelCenter: PartPoint = [cab.across, platY + cab.wheel.height, wheelZ];
  solids.steeringColumn = barSolid(
    "steel",
    [0.5 * cab.wheel.column, 0],
    [cab.across, platY, wheelZ + cab.wheel.foot],
    wheelCenter,
    darkFinish,
  );

  const sites: Record<string, IPartContact> = {
    aisle: padContact([aisle, build.length - 2 * endWall], [0, floor, 0], facing("+y")),
    seat: seatContact(
      [seat.width, seat.depth],
      [plus(seatInner, 0.5 * seat.width), floor + seat.height, sampleSeatZ + 0.5 * seat.depth],
    ),
    driverSeat: seatContact(
      [cab.seat.width, cab.seat.depth],
      [cab.across, platY + cab.seat.height, driverSeatZ + 0.5 * cab.seat.depth],
    ),
  };

  const members: Record<string, IPartMember> = {};
  const couplings: IAutoMovieModelCoupling[] = [];

  // Steering wheel with left and right rim grips.
  const wheelRadius = 0.5 * cab.wheel.diameter;
  const wheelTurn = facing("-z", "+y");
  const steeringLimit = cab.lock * cab.ratio;
  members.wheel = {
    joint: {
      type: "hinge",
      at: wheelCenter,
      turn: wheelTurn,
      range: [-steeringLimit, steeringLimit],
      home: 0,
    },
    solids: {
      rim: tubeSolid(
        "rubber",
        [wheelRadius + 0.5 * cab.wheel.rim, wheelRadius - 0.5 * cab.wheel.rim],
        cab.wheel.rim,
        [cab.across, platY + cab.wheel.height, wheelZ + 0.5 * cab.wheel.rim],
        { ...darkFinish, turn: wheelTurn },
      ),
      spoke: barSolid(
        "steel",
        [0.5 * cab.wheel.spoke, 0],
        [cab.across - wheelRadius, platY + cab.wheel.height, wheelZ],
        [cab.across + wheelRadius, platY + cab.wheel.height, wheelZ],
        darkFinish,
      ),
    },
    sites: {
      leftSteeringGrip: gripContact(
        0.12,
        0.5 * cab.wheel.rim,
        [cab.across + wheelRadius, platY + cab.wheel.height, wheelZ],
        facing("+x", "+y"),
      ),
      rightSteeringGrip: gripContact(
        0.12,
        0.5 * cab.wheel.rim,
        [cab.across - wheelRadius, platY + cab.wheel.height, wheelZ],
        facing("-x", "+y"),
      ),
    },
  };

  // Accelerator and brake pedals hinged at their heels on the driver's platform.
  const pedalHeelZ = wheelZ + cab.pedals.ahead;
  for (const [name, offset] of [
    ["accelerator", cab.pedals.accelerator],
    ["brake", cab.pedals.brake],
  ] as const) {
    const px = cab.across - offset;
    const heel: PartPoint = [px, platY, pedalHeelZ];
    const pedalMid: PartPoint = [
      px,
      platY + 0.5 * cab.pedals.length,
      pedalHeelZ + 0.5 * cab.pedals.thickness,
    ];
    members[name] = {
      joint: {
        type: "hinge",
        at: heel,
        turn: facing("+x", "+y"),
        range: [0, cab.pedals.travel],
        home: 0,
      },
      solids: {
        plate: boxSolid(
          "steel",
          [cab.pedals.width, cab.pedals.length, cab.pedals.thickness],
          pedalMid,
          { ...darkFinish, turn: tilted("x", cab.pedals.lean - 90) },
        ),
      },
      sites: {
        [`${name}Pad`]: padContact(
          [cab.pedals.width, cab.pedals.length],
          pedalMid,
          facing("-z", "+y"),
        ),
      },
    };
  }

  // Four road wheels: front pair steered by `wheel`, all four rolling endlessly.
  const wheelX = halfW - tyre.inset - 0.5 * tyre.width;
  const spinTurn = facing("+x", "+z");
  const addWheel = (
    name: string,
    x: number,
    z: number,
    on?: string,
  ): void => {
    const near: PartPoint = [x - 0.5 * tyre.width, tyre.radius, z];
    members[name] = {
      ...(on === undefined ? {} : { on }),
      joint: { type: "hinge", at: [x, tyre.radius, z], turn: spinTurn, range: "endless" },
      solids: {
        tyre: tubeSolid("rubber", [tyre.radius, hub.radius], tyre.width, near, {
          ...darkFinish,
          turn: spinTurn,
        }),
        hub: tubeSolid("aluminium", [hub.radius, 0], tyre.width + hub.proud, [
          x - 0.5 * tyre.width - (x < 0 ? hub.proud : 0),
          tyre.radius,
          z,
        ], { ...bodyFinish, turn: spinTurn }),
      },
      ports: { [`${name}Mark`]: { at: [x, tyre.radius, z + tyre.radius], turn: spinTurn } },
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
    members[steerName] = {
      joint: {
        type: "hinge",
        at: [sign * wheelX, tyre.radius, axle.front],
        turn: facing("+y"),
        range: [-cab.lock, cab.lock],
        home: 0,
        drive: "follower",
      },
    };
    couplings.push(following(steerName, "wheel", 1 / cab.ratio));
    addWheel(`front${side}Spin`, sign * wheelX, axle.front, steerName);
    addWheel(`rear${side}Spin`, sign * wheelX, rearZ);
  }

  // Curbside doorways with coupled sliding leaves, thresholds and grab rails.
  for (const { id, station, pole: side } of build.doorways) {
    const doorwayWidth = 2 * door.leaf;
    sites[`${id}Doorway`] = passageContact(
      [doorwayWidth, door.height],
      [-halfW, floor, station],
      facing("+y", "+x"),
    );
    sites[`${id}Threshold`] = padContact(
      [threshold, doorwayWidth],
      [-halfW + 0.5 * threshold, floor, station],
      facing("+y"),
    );
    const poleZ = station + side * (door.leaf + pole.beyondDoor);
    const poleX = -pole.across;
    solids[`${id}GrabRail`] = tubeSolid(
      "steel",
      [0.5 * pole.diameter, 0.5 * pole.diameter - TUBE],
      build.ceiling,
      [poleX, floor, poleZ],
      poleFinish,
    );
    sites[`${id}GrabRail`] = gripContact(
      build.ceiling,
      0.5 * pole.diameter,
      [poleX, floor + 0.5 * build.ceiling, poleZ],
      facing("+x", "+y"),
    );
    const leafX = -halfW + 0.5 * door.thickness;
    const makeLeaf = (way: 1 | -1, follower: boolean): IPartMember => ({
      joint: {
        type: "slide",
        at: [leafX, floor + 0.5 * door.height, station + 0.5 * way * door.leaf],
        turn: facing(way > 0 ? "+z" : "-z"),
        range: [0, door.leaf],
        home: 0,
        ...(follower ? { drive: "follower" } : {}),
      },
      solids: {
        panel: boxSolid(
          "steel",
          [door.thickness, door.panel, door.leaf - door.gap],
          [leafX, floor + 0.5 * door.panel, station + 0.5 * way * door.leaf],
          bodyFinish,
        ),
        glass: boxSolid(
          "glass",
          [PANE, door.height - door.panel - door.cap, door.leaf - door.gap],
          [
            leafX,
            floor + door.panel + 0.5 * (door.height - door.panel - door.cap),
            station + 0.5 * way * door.leaf,
          ],
          glassFinish,
        ),
        cap: boxSolid(
          "steel",
          [door.thickness, door.cap, door.leaf - door.gap],
          [leafX, floor + door.height - 0.5 * door.cap, station + 0.5 * way * door.leaf],
          bodyFinish,
        ),
      },
    });
    members[`${id}Door`] = makeLeaf(1, false);
    members[`${id}DoorFollower`] = makeLeaf(-1, true);
    couplings.push(following(`${id}DoorFollower`, `${id}Door`, 1));
  }

  // Optional overhead standing rail, hanging straps and stop button.
  const counts: Record<string, IStatedCount> = {};
  if (fittings !== undefined) {
    const rail = standingRail({
      x: overhead.across,
      start: overhead.start,
      end: overhead.end,
      height: floor + overhead.height,
      ceiling,
      radius: 0.5 * pole.diameter,
      fittings,
    });
    Object.assign(solids, rail.solids);
    Object.assign(sites, rail.sites);
    Object.assign(members, rail.members);
    Object.assign(counts, rail.counts);
    const rearmost = orderedDoors[0];
    if (rearmost !== undefined) {
      const poleZ = rearmost.station + rearmost.pole * (door.leaf + pole.beyondDoor);
      const btn = stopButton({
        at: [-pole.across, ceiling, poleZ],
        radius: 0.5 * pole.diameter,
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
    const rx = -reader.across;
    solids.farePost = tubeSolid(
      "steel",
      [0.5 * reader.post.diameter, 0],
      reader.post.height,
      [rx, floor, reader.station],
      darkFinish,
    );
    solids.fareHead = boxSolid(
      "abs",
      [reader.head.width, reader.head.height, reader.head.depth],
      [rx, floor + reader.post.height + 0.5 * reader.head.height, reader.station],
      darkFinish,
    );
    sites.fareReader = padContact(
      [reader.head.width, reader.head.depth],
      [rx, floor + reader.post.height + reader.head.height, reader.station],
      facing("+y"),
    );
  }

  const { lamp } = build;
  const lampX = (sign: 1 | -1): number => sign * (halfW - lamp.inset - 0.5 * lamp.width);
  const lampY: number = build.skirt + lamp.above + 0.5 * lamp.height;
  const indY: number = build.skirt + lamp.above + lamp.height + 0.5 * lamp.indicator;
  const lit = vehicleLamps(lamp, {
    heads: [
      { name: "headlampLeft", solid: "headlampLeft", at: [lampX(1), lampY, halfL + 0.5 * lamp.depth] },
      { name: "headlampRight", solid: "headlampRight", at: [lampX(-1), lampY, halfL + 0.5 * lamp.depth] },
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
      [x, lampY, -halfL],
      lit.finish.tail,
    );
    solids[`rearIndicator${side}`] = boxSolid(
      "abs",
      [lamp.width, lamp.indicator, lamp.depth],
      [x, indY, -halfL],
      lit.finish.indicator,
    );
  }

  return declareMechanismPart({
    members: { body: { solids, sites }, ...members },
    channels: lit.channels,
    lights: lit.lights,
    outputs: lit.outputs,
    couplings,
    // The optional rail and stop button are fitted to one side only.
    ...(fittings === undefined
      ? {
          opposed: ["wheel", "frontLeftWheel", "frontRightWheel"],
          pairs: [
            ["frontLeftSpin", "frontRightSpin"],
            ["rearLeftSpin", "rearRightSpin"],
            ["frontLeftWheel", "frontRightWheel"],
          ] as const,
        }
      : {}),
    counts,
    totalKg: build.mass,
    ...(drawings === undefined ? {} : { drawings }),
  });
}
