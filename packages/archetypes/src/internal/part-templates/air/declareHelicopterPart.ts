import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeHelicopter } from "../../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { HELICOPTER_SIDES } from "../../helicopter-geometry/HELICOPTER_SIDES";
import { mainBladeMirror } from "../../helicopter-geometry/mainBladeMirror";
import type { IPartContact } from "../mechanism/IPartContact";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import { CLEAR_PANE } from "../mechanism/CLEAR_PANE";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { ballSolid } from "../mechanism/ballSolid";
import { barSolid } from "../mechanism/barSolid";
import { beamSolid } from "../mechanism/beamSolid";
import { blockSolid } from "../mechanism/blockSolid";
import { boxSolid } from "../mechanism/boxSolid";
import { catching } from "../mechanism/catching";
import { declareDrawnPart } from "../mechanism/declareDrawnPart";
import { declareMechanismPart } from "../mechanism/declareMechanismPart";
import { edgeContact } from "../mechanism/edgeContact";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { stroking } from "../mechanism/stroking";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { cabinDoor } from "./cabinDoor";
import { cabinSeat } from "./cabinSeat";
import { rotorBlades } from "./rotorBlades";

/**
 * Declare a light helicopter whose gearbox turns both rotors and whose levers and pedals turn
 * their blades.
 *
 * The shares of its mass are estimates, since only the whole is published.
 */
export function declareHelicopterPart(
  params: AutoMovieArchetypeHelicopter.IPartParams = {},
): IAutoMoviePartAssembly {
  const { mass, form, build: stated, drawings, ...sizes } = params;
  const { length, width, height, rotor, tailRotor } = AutoMovieArchetypeHelicopter.BANDS;
  const ratio: Readonly<Record<AutoMovieArchetypeHelicopter.FormDimension, number>> = {
    ...AutoMovieArchetypeHelicopter.REFERENCE,
    ...form,
  };
  const build: AutoMovieArchetypeHelicopter.IBuild = { ...AutoMovieArchetypeHelicopter.BUILD, ...stated };
  return declareDrawnPart(
    {
      family: "helicopter",
      units: { length: "m", width: "m", height: "m", rotor: "m", tailRotor: "m" },
      bands: { length, width, height, rotor, tailRotor },
    },
    sizes,
    (size) => rotorcraft(size, ratio, build, mass ?? middling(AutoMovieArchetypeHelicopter.BANDS.mass), drawings),
  );
}

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

/** Why each rotor has more than one blade. */
const BALANCED: string = "A rotor's blades balance each other.";

function rotorcraft(
  size: Readonly<Record<Exclude<AutoMovieArchetypeHelicopter.DrawnDimension, "mass">, PartMeasure>>,
  ratio: Readonly<Record<AutoMovieArchetypeHelicopter.FormDimension, number>>,
  build: AutoMovieArchetypeHelicopter.IBuild,
  totalKg: PartMeasure,
  drawings: AutoMovieArchetypeHelicopter.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { mainRotor, tailRotor: rear, skin, glass, door, handle, seat, cyclic, collective } = build;
  const { pedals, console: desk } = build;
  const { length, height } = size;
  const mainBlades = { name: "mainBlades", value: mainRotor.blades, least: 2, reason: BALANCED };
  const tailBlades = { name: "tailBlades", value: rear.blades, least: 2, reason: BALANCED };
  // Stations along +Z from the mast.
  const tail = plus(times(0.5, size.rotor), times(-1, length), times(0.5, size.tailRotor));
  const nose = times(ratio.noseAheadRatio, length);
  const shoulder = minus(nose, times(ratio.shoulderBehindRatio, length));
  const back = times(-1, times(ratio.cabinBackRatio, length));
  const stern = minus(back, build.engine);
  const toe = minus(nose, times(ratio.skidAheadRatio, length));
  const heel = plus(back, times(build.crossTube, ratio.skidRadius));
  // Heights over the ground.
  const floor = times(ratio.floorRatio, height);
  const roof = times(ratio.roofRatio, height);
  const boom = times(ratio.boomRatio, height);
  const ground = plus(floor, skin);
  const waist = plus(floor, times(build.waist, minus(roof, floor)));
  const low = plus(floor, door.sill);
  const high = minus(roof, door.header);
  const chin = plus(floor, times(ratio.chinRatio, minus(roof, floor)));
  const brim = plus(floor, times(ratio.noseTopRatio, minus(roof, floor)));
  // Distances from the middle.
  const half = times(0.5, size.width);
  const inside = minus(half, skin);
  const boomHalf = times(ratio.boomHalfRatio, half);
  const boomTip = times(ratio.boomTaperRatio, boomHalf);
  const track = times(0.5, times(ratio.treadRatio, size.width));
  const noseHalf = times(ratio.noseHalfRatio, half);
  const fin = times(ratio.finRatio, length);

  const hub: PartPoint = [0, minus(height, ratio.hubRadius), 0];
  const tailHub: PartPoint = [plus(boomTip, ratio.tailHubOffset), boom, tail];
  const seatTop = plus(ground, seat.height);
  const front = minus(shoulder, door.ahead);
  const rows = [
    ["Front", front, door.front, minus(front, seat.frontBehind)],
    [
      "Rear",
      minus(front, door.front, door.post),
      door.rear,
      minus(front, door.front, door.post, seat.rearBehind),
    ],
  ] as const;
  const brow = rows[0][3];
  const foot: PartPoint = [0, ground, plus(brow, cyclic.ahead)];
  const crown = plus(ground, cyclic.height);
  // Each foot goes as far as its share of the tail blades' whole turn.
  const reverse: PartMeasure = { operator: "/", left: times(times(-1, pedals.travel), rear.right), right: rear.left };

  const shell: Record<string, IPartSolid> = {};
  const fixed: Record<string, IPartContact> = {};
  const members: Record<string, IPartMember> = {};
  const pads = { left: {}, right: {} } as Record<"left" | "right", Record<string, IPartSolid>>;
  const treads = { left: {}, right: {} } as Record<"left" | "right", Record<string, IPartContact>>;
  const horns: Record<string, IPartSolid> = {};
  const grips: Record<string, IPartContact> = {};
  const doors: string[] = [];
  for (const [side, sign] of SIDES) {
    const wall = (
      base: PartMeasure,
      head: PartMeasure,
      from: PartMeasure,
      to: PartMeasure,
      share: number,
    ): IPartSolid =>
      boxSolid(
        "aluminium",
        [skin, minus(head, base), minus(to, from)],
        [
          times(sign, minus(half, times(0.5, skin))),
          times(0.5, plus(base, head)),
          times(0.5, plus(from, to)),
        ],
        heft(share),
      );
    const [first, second] = [rows[0], rows[1]];
    shell[`${side}Sill`] = wall(floor, low, back, shoulder, 6);
    shell[`${side}Header`] = wall(high, roof, back, shoulder, 6);
    shell[`${side}Pillar`] = wall(low, high, front, shoulder, 1);
    shell[`${side}Post`] = wall(low, high, second[1], minus(first[1], first[2]), 1);
    shell[`${side}Quarter`] = wall(low, high, back, minus(second[1], second[2]), 1);

    for (const [row, hinge, width, edge] of rows) {
      const name: string = `${side}${row}Door`;
      doors.push(name);
      members[name] = cabinDoor({
        name,
        sign,
        half,
        skin,
        front: hinge,
        width,
        low,
        waist,
        high,
        play: door.play,
        glass,
        swing: door.swing,
        handle: { ...handle, ahead: handle.inset },
      });
      fixed[`${side}${row}SillEdge`] = edgeContact(
        width,
        [times(sign, half), low, minus(hinge, times(0.5, width))],
        facing("+y", sign === 1 ? "-z" : "+z"),
      );
      const chair = cabinSeat(
        { ...seat, base: { width: seat.base, depth: seat.base } },
        [times(sign, seat.across), seatTop, edge],
      );
      for (const [part, solid] of Object.entries(chair.solids))
        shell[`${side}${row}Seat${part}`] = solid;
      fixed[`${side}${row}Seat`] = chair.site;
    }

    // ---- the skids
    const runner = (z: PartMeasure): PartPoint => [times(sign, track), ratio.skidRadius, z];
    shell[`${side}Skid`] = tubeSolid(
      "aluminium",
      [ratio.skidRadius, 0],
      minus(toe, back),
      runner(back),
      { turn: facing("+z"), ...heft(10) },
    );
    for (const [cross, z] of [
      ["Front", shoulder],
      ["Rear", heel],
    ] as const)
      shell[`${side}${cross}CrossTube`] = barSolid(
        "aluminium",
        [ratio.skidRadius, 0],
        runner(z),
        [times(sign, half), floor, z],
        heft(4),
      );

    // ---- the lever on the left of the front seat
    const x: PartMeasure = plus(times(sign, seat.across), times(0.5, seat.width), collective.beside);
    const pivot: PartPoint = [x, plus(ground, collective.height), minus(brow, collective.behind)];
    const neck: PartPoint = [x, pivot[1], plus(pivot[2], minus(collective.length, collective.grip))];
    members[`${side}Collective`] = {
      joint: {
        type: "hinge",
        at: pivot,
        turn: facing("-x", "+z"),
        range: [0, collective.raise],
        ...(side === "right" ? {} : { drive: "follower" }),
      },
      solids: {
        rod: tubeSolid("aluminium", [collective.rod, 0], minus(collective.length, collective.grip), pivot, {
          turn: facing("+z"),
          ...heft(0.6),
        }),
        grip: tubeSolid("rubber", [collective.radius, 0], collective.grip, neck, {
          turn: facing("+z"),
          ...heft(0.2),
        }),
      },
      sites: {
        [`${side}CollectiveGrip`]: gripContact(
          collective.grip,
          collective.radius,
          [x, neck[1], plus(neck[2], times(0.5, collective.grip))],
          facing("+y", "+z"),
        ),
      },
    };

    // ---- the pedals of the front seat and its grip on the cyclic
    for (const [pedal, way] of SIDES) {
      const at: PartPoint = [
        plus(times(sign, seat.across), times(times(0.5, way), pedals.apart)),
        plus(ground, pedals.height),
        plus(brow, pedals.ahead),
      ];
      pads[pedal][`${side}Seat`] = boxSolid(
        "aluminium",
        [pedals.width, pedals.tall, pedals.thickness],
        [at[0], at[1], plus(at[2], times(0.5, pedals.thickness))],
        heft(0.4),
      );
      treads[pedal][`${side}Seat${pedal === "left" ? "Left" : "Right"}Pedal`] = padContact(
        [pedals.width, pedals.tall],
        at,
        facing("-z", "-x"),
      );
    }
    const bend: PartMeasure = times(sign, cyclic.reach);
    horns[side] = tubeSolid(
      "rubber",
      [cyclic.radius, 0],
      cyclic.grip,
      [bend, minus(crown, cyclic.grip), foot[2]],
      heft(0.2),
    );
    grips[`${side}CyclicGrip`] = gripContact(
      cyclic.grip,
      cyclic.radius,
      [bend, minus(crown, times(0.5, cyclic.grip)), foot[2]],
      facing("-z", "+y"),
    );
  }

  return declareMechanismPart({
    members: {
      body: {
        solids: {
          floor: blockSolid(
            "aluminium",
            [times(-1, inside), floor, back],
            [inside, ground, shoulder],
            heft(25),
          ),
          roof: blockSolid(
            "aluminium",
            [times(-1, inside), minus(roof, skin), back],
            [inside, roof, shoulder],
            heft(15),
          ),
          // The engine and its tanks fill it.
          engineBay: blockSolid(
            "aluminium",
            [times(-1, half), floor, stern],
            [half, roof, back],
            heft(330),
          ),
          tailboom: {
            material: "aluminium",
            at: [0, boom, stern],
            turn: facing("-z"),
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: boomHalf, inner: minus(boomHalf, skin) },
                { y: minus(stern, tail), outer: boomTip, inner: minus(boomTip, skin) },
              ],
            },
            ...heft(35),
          },
          fin: blockSolid(
            "aluminium",
            [times(-0.5, ratio.finThickness), minus(boom, fin), tail],
            [times(0.5, ratio.finThickness), plus(boom, fin), plus(tail, times(0.5, fin))],
            heft(5),
          ),
          mast: tubeSolid(
            "steel",
            [ratio.mastRadius, 0],
            minus(hub[1], roof),
            [0, roof, 0],
            heft(35),
          ),
          belly: beamSolid(
            "aluminium",
            [times(2, noseHalf), skin],
            [0, floor, shoulder],
            [0, chin, nose],
            heft(6),
          ),
          nosePlate: blockSolid(
            "aluminium",
            [times(-1, noseHalf), chin, minus(nose, skin)],
            [noseHalf, times(0.5, plus(chin, brim)), nose],
            heft(4),
          ),
          nosePane: blockSolid(
            "acrylic",
            [times(-1, noseHalf), times(0.5, plus(chin, brim)), minus(nose, glass)],
            [noseHalf, brim, nose],
            { ...heft(3), ...CLEAR_PANE },
          ),
          windshield: beamSolid(
            "acrylic",
            [times(2, noseHalf), glass],
            [0, brim, nose],
            [0, roof, shoulder],
            { ...heft(7), ...CLEAR_PANE },
          ),
          console: boxSolid(
            "aluminium",
            [desk.width, desk.height, desk.depth],
            [0, plus(floor, desk.base, times(0.5, desk.height)), plus(brow, desk.ahead, times(0.5, desk.depth))],
            heft(20),
          ),
          ...shell,
        },
        sites: fixed,
      },
      mainRotor: {
        joint: { type: "hinge", at: hub, turn: facing("+y"), range: "endless" },
        solids: { hub: ballSolid("steel", ratio.hubRadius, hub, heft(30)) },
      },
      tailRotor: {
        joint: {
          type: "hinge",
          at: tailHub,
          turn: facing("+x"),
          range: "endless",
          drive: "follower",
        },
        solids: {
          shaft: tubeSolid(
            "steel",
            [rear.shaft, 0],
            ratio.tailHubOffset,
            [boomTip, boom, tail],
            { turn: facing("+x"), ...heft(4) },
          ),
        },
      },
      ...members,
      cyclicPitch: {
        joint: {
          type: "hinge",
          at: foot,
          turn: facing("+x"),
          range: [times(-1, cyclic.pitch), cyclic.pitch],
        },
        solids: {
          stick: tubeSolid("aluminium", [cyclic.radius, 0], cyclic.height, foot, heft(0.8)),
        },
      },
      cyclicRoll: {
        on: "cyclicPitch",
        joint: {
          type: "hinge",
          at: [0, crown, foot[2]],
          turn: facing("-z"),
          range: [times(-1, cyclic.roll), cyclic.roll],
        },
        solids: {
          bar: tubeSolid(
            "aluminium",
            [cyclic.radius, 0],
            times(2, cyclic.reach),
            [times(-1, cyclic.reach), crown, foot[2]],
            { turn: facing("+x"), ...heft(0.6) },
          ),
          ...horns,
        },
        sites: grips,
      },
      ...Object.fromEntries(
        SIDES.map(([side, way]): [string, IPartMember] => [
          `${side}Pedal`,
          {
            joint: {
              type: "slide",
              at: [0, ground, plus(brow, pedals.ahead)],
              turn: facing(way === 1 ? "+z" : "-z"),
              range: [reverse, pedals.travel],
              ...(side === "left" ? {} : { drive: "follower" }),
            },
            solids: pads[side],
            sites: treads[side],
          },
        ]),
      ),
    },
    groups: [
      {
        ...mainBladeMirror(mainBlades, rear.gearing),
        each: {
          ...rotorBlades(
            { name: "mainRotor", axis: "y", hub },
            {
              name: "mainBlade", count: mainRotor.blades, length: times(0.5, size.rotor),
              chord: ratio.mainChord, thickness: ratio.bladeThickness, weight: 25,
            },
            facing("+x", "+y"),
            [0, mainRotor.pitch],
          ),
          rig: { couplings: [stroking("mainBlade{blade}", "rightCollective", [
            [0, 0], [collective.raise, mainRotor.pitch],
          ])] },
        },
      },
      {
        index: "blade",
        count: tailBlades,
        each: {
          ...rotorBlades(
            { name: "tailRotor", axis: "x", hub: tailHub },
            {
              name: "tailBlade", count: rear.blades, length: times(0.5, size.tailRotor),
              chord: ratio.tailChord, thickness: ratio.bladeThickness, weight: 1.5,
            },
            facing("+y", "+x"),
            [times(-1, rear.right), rear.left],
          ),
          rig: { couplings: [stroking("tailBlade{blade}", "leftPedal", [
            [reverse, times(-1, rear.right)], [0, 0], [pedals.travel, rear.left],
          ])] },
          symmetries: { sides: { values: [{ coordinate: { of: "tailBlade{blade}" }, factor: -1, offset: 0 }] } },
        },
      },
    ],
    channels: doors.map((name) => releasing(`${name}Release`)),
    couplings: [
      ...doors.map((name) => catching(name, `${name}Release`)),
      following("tailRotor", "mainRotor", rear.gearing),
      stroking("leftCollective", "rightCollective", [
        [0, 0],
        [collective.raise, collective.raise],
      ]),
      stroking("rightPedal", "leftPedal", [
        [reverse, reverse],
        [pedals.travel, pedals.travel],
      ]),
    ],
    ...HELICOPTER_SIDES,
    totalKg,
    drawings,
  });
}
