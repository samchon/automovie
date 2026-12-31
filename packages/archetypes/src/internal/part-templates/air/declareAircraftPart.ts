import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeAircraft } from "../../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AIRCRAFT_SIDES } from "../../aircraft-geometry/AIRCRAFT_SIDES";
import { product } from "../mechanism/product";
import type { IPartMember } from "../mechanism/IPartMember";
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
import { gripContact } from "../mechanism/gripContact";
import { heft } from "../mechanism/heft";
import { middling } from "../mechanism/middling";
import { minus } from "../mechanism/minus";
import { padContact } from "../mechanism/padContact";
import { plus } from "../mechanism/plus";
import { releasing } from "../mechanism/releasing";
import { roundContact } from "../mechanism/roundContact";
import { stroking } from "../mechanism/stroking";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { wheelFixture } from "../mechanism/wheelFixture";
import { cabinDoor } from "./cabinDoor";
import { cabinSeat } from "./cabinSeat";

/**
 * Declare a light high-wing aircraft whose cabin controls move its flight surfaces.
 *
 * The shares of its mass are estimates, since only the whole is published.
 */
export function declareAircraftPart(params: AutoMovieArchetypeAircraft.IPartParams = {}): IAutoMoviePartAssembly {
  const { mass, form, build: stated, drawings, ...sizes } = params;
  const { length, span, height, wingArea } = AutoMovieArchetypeAircraft.BANDS;
  const ratio: Readonly<Record<AutoMovieArchetypeAircraft.FormDimension, number>> = { ...AutoMovieArchetypeAircraft.REFERENCE, ...form };
  const build: AutoMovieArchetypeAircraft.IBuild = { ...AutoMovieArchetypeAircraft.BUILD, ...stated };
  return declareDrawnPart(
    {
      family: "aircraft",
      units: { length: "m", span: "m", height: "m", wingArea: "m2" },
      bands: { length, span, height, wingArea },
    },
    sizes,
    (size) => airframe(size, ratio, build, mass ?? middling(AutoMovieArchetypeAircraft.BANDS.mass), drawings),
  );
}

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

function airframe(
  size: Readonly<Record<"length" | "span" | "height" | "wingArea", PartMeasure>>,
  ratio: Readonly<Record<AutoMovieArchetypeAircraft.FormDimension, number>>,
  build: AutoMovieArchetypeAircraft.IBuild,
  totalKg: PartMeasure,
  drawings: AutoMovieArchetypeAircraft.IPartParams["drawings"],
): IAutoMoviePartAssembly {
  const { propeller, wheelbase, skin, door, seat, panel, yoke, pedals, surfaces, fittings } = build;
  const { length, span, height } = size;
  const chord: PartMeasure = { operator: "/", left: size.wingArea, right: span };
  // Stations along +Z from the main axle.
  const tip = times(ratio.spinnerAheadRatio, length);
  const disc = minus(tip, ratio.spinnerRadius);
  const firewall = times(ratio.firewallAheadRatio, length);
  const lead = times(ratio.wingLeadAheadRatio, length);
  const trail = minus(lead, chord);
  const tail = minus(tip, length);
  const strut = minus(lead, times(ratio.strutChordRatio, chord));
  const front = minus(strut, door.behindStrut);
  const rear = minus(front, door.width);
  const brow = minus(front, seat.behind);
  const face = plus(front, panel.ahead);
  // Heights over the ground.
  const axis: PartMeasure = plus(propeller.clearance, times(0.5, propeller.diameter));
  const bottom = times(ratio.fuselageBottomRatio, height);
  const roof = times(ratio.roofRatio, height);
  const cowl: PartMeasure = plus(axis, ratio.cowlHalfHeight);
  const tailTop = times(ratio.tailTopRatio, height);
  const floor = plus(bottom, skin);
  const low = plus(bottom, door.sill);
  const high = minus(roof, door.header);
  const waist = plus(low, product(minus(1, door.window), minus(high, low)));
  // Distances from the middle.
  const half = product(times(0.5, ratio.fuselageWidthRatio), span);
  const inside = minus(half, skin);
  const halfSpan = times(0.5, span);
  const thick = times(ratio.wingThicknessRatio, chord);
  const wingY = plus(roof, times(0.5, thick));
  const plane = times(ratio.tailplaneChordRatio, length);
  const planeHalf = product(times(0.5, ratio.tailplaneSpanRatio), length);
  const planeThick = times(ratio.tailplaneThicknessRatio, plane);
  const rudderChord = product(product(surfaces.rudder.chord, ratio.finTipRatio), length);
  const rudderFoot = plus(tailTop, times(0.5, planeThick), surfaces.gap);
  const hub: PartPoint = [0, axis, disc];
  const seatTop = plus(floor, seat.height);
  const wheelZ = minus(face, plus(yoke.push, fittings.yoke.clear));
  const wheelY = plus(floor, yoke.height);
  const shelf: PartMeasure = minus(cowl, fittings.knob.below);
  const { flap, aileron, elevator, rudder } = surfaces;
  const { knob, handle, leaf, pedal, seat: chair } = fittings;

  /** One surface let into the trailing edge of a wing or a tailplane, about its hinge line. */
  const trailing = (
    sign: number,
    reach: PartMeasure,
    whole: PartMeasure,
    place: AutoMovieArchetypeAircraft.ISurface,
    edge: PartMeasure,
    y: PartMeasure,
    depth: PartMeasure,
  ) =>
    boxSolid(
      "aluminium",
      [
        minus(product(minus(place.to, place.from), reach), times(2, surfaces.gap)),
        times(0.5, depth),
        minus(times(place.chord, whole), surfaces.gap),
      ],
      [
        product(product(times(0.5, sign), plus(place.from, place.to)), reach),
        y,
        plus(edge, times(0.5, minus(times(place.chord, whole), surfaces.gap))),
      ],
      heft(4),
    );

  const members: Record<string, IPartMember> = {};
  const pedalPads: Record<"left" | "right", IPartMember[]> = { left: [], right: [] };
  const shell: Record<string, NonNullable<IPartMember["solids"]>[string]> = {};
  const fixed: Record<string, NonNullable<IPartMember["sites"]>[string]> = {};
  for (const [side, sign] of SIDES) {
    const out = sign === 1 ? "+x" : "-x";
    const wall = (
      from: readonly [PartMeasure, PartMeasure],
      to: readonly [PartMeasure, PartMeasure],
    ) =>
      boxSolid(
        "aluminium",
        [skin, minus(to[0], from[0]), minus(to[1], from[1])],
        [
          times(sign, minus(half, times(0.5, skin))),
          times(0.5, plus(from[0], to[0])),
          times(0.5, plus(from[1], to[1])),
        ],
        heft(6),
      );
    shell[`${side}WallAft`] = wall([bottom, trail], [roof, rear]);
    shell[`${side}WallFore`] = wall([bottom, front], [cowl, firewall]);
    shell[`${side}Sill`] = wall([bottom, rear], [low, front]);
    shell[`${side}Header`] = wall([high, rear], [roof, front]);
    shell[`${side}WingRoot`] = boxSolid(
      "aluminium",
      [times(aileron.from, halfSpan), thick, product(minus(1, flap.chord), chord)],
      [product(product(times(0.5, sign), aileron.from), halfSpan), wingY, minus(lead, product(times(0.5, minus(1, flap.chord)), chord))],
      heft(40),
    );
    shell[`${side}WingTip`] = boxSolid(
      "aluminium",
      [product(minus(1, aileron.from), halfSpan), thick, product(minus(1, aileron.chord), chord)],
      [
        product(product(times(0.5, sign), plus(1, aileron.from)), halfSpan),
        wingY,
        minus(lead, product(times(0.5, minus(1, aileron.chord)), chord)),
      ],
      heft(25),
    );
    shell[`${side}Strut`] = barSolid(
      "aluminium",
      [ratio.strutRadius, 0],
      [times(sign, half), plus(bottom, times(ratio.strutRootRatio, minus(roof, bottom))), strut],
      [product(times(sign, ratio.strutReachRatio), halfSpan), roof, strut],
      heft(6),
    );
    const track = times(ratio.trackRatio, halfSpan);
    shell[`${side}GearLeg`] = barSolid(
      "steel",
      [ratio.gearLegRadius, 0],
      [times(sign, minus(track, times(0.5, ratio.tyreWidth))), ratio.mainTyreRadius, 0],
      [times(sign, half), bottom, 0],
      heft(8),
    );

    // ---- the door
    members[`${side}Door`] = cabinDoor({
      name: `${side}Door`,
      sign,
      half,
      skin,
      front,
      width: door.width,
      low,
      waist,
      high,
      play: leaf.play,
      glass: fittings.glass.window,
      swing: door.swing,
      handle,
    });
    fixed[`${side}SillEdge`] = edgeContact(
      door.width,
      [times(sign, half), low, times(0.5, plus(rear, front))],
      facing("+y", sign === 1 ? "-z" : "+z"),
    );

    // ---- the seat
    const place: PartMeasure = times(sign, seat.across);
    const placed = cabinSeat(
      { ...seat, cushion: chair.cushion, backThickness: chair.back, base: chair.base },
      [place, seatTop, brow],
    );
    for (const [part, solid] of Object.entries(placed.solids)) shell[`${side}Seat${part}`] = solid;
    fixed[`${side}Seat`] = placed.site;

    // ---- the yoke
    const follows = side === "left" ? {} : { drive: "follower" as const };
    members[`${side}Column`] = {
      joint: {
        type: "slide",
        at: [place, wheelY, wheelZ],
        turn: facing("-z"),
        range: [times(-1, yoke.push), yoke.pull],
        ...follows,
      },
      solids: {
        tube: tubeSolid(
          "aluminium",
          [times(0.5, fittings.yoke.column), 0],
          minus(plus(face, plus(yoke.pull, fittings.yoke.spare)), wheelZ),
          [place, wheelY, wheelZ],
          { turn: facing("+z"), ...heft(1) },
        ),
      },
    };
    const { grip } = fittings.yoke;
    const horns = SIDES.map(
      ([horn, way]) => [horn, plus(place, product(times(0.5, way), yoke.width))] as const,
    );
    members[`${side}Yoke`] = {
      on: `${side}Column`,
      joint: {
        type: "hinge",
        at: [place, wheelY, wheelZ],
        turn: facing("-z"),
        range: [times(-1, yoke.turn), yoke.turn],
        ...follows,
      },
      solids: {
        bar: tubeSolid(
          "aluminium",
          [times(0.5, fittings.yoke.bar), 0],
          yoke.width,
          [minus(place, times(0.5, yoke.width)), wheelY, wheelZ],
          { turn: facing("+x"), ...heft(0.5) },
        ),
        ...Object.fromEntries(
          horns.map(([horn, x]) => [
            `${horn}Horn`,
            tubeSolid(
              "aluminium",
              [times(0.5, grip.diameter), 0],
              plus(grip.below, grip.above),
              [x, minus(wheelY, grip.below), wheelZ],
              heft(0.2),
            ),
          ]),
        ),
      },
      sites: Object.fromEntries(
        horns.map(([horn, x]) => [
          `${side}Yoke${horn === "left" ? "Left" : "Right"}Grip`,
          gripContact(
            plus(grip.below, grip.above),
            times(0.5, grip.diameter),
            [x, plus(wheelY, times(0.5, minus(grip.above, grip.below))), wheelZ],
            facing("-z", "+y"),
          ),
        ]),
      ),
    };

    // ---- the pedals of this seat
    for (const [foot, way] of SIDES) {
      const x: PartMeasure = plus(place, product(times(0.5, way), pedals.apart));
      const pad: PartPoint = [x, plus(floor, times(0.5, pedal.height)), plus(front, pedals.ahead)];
      pedalPads[foot].push({
        solids: {
          [`${side}Seat`]: boxSolid(
            "aluminium",
            [pedal.width, pedal.height, pedal.thickness],
            [pad[0], pad[1], plus(pad[2], times(0.5, pedal.thickness))],
            heft(0.5),
          ),
        },
        sites: {
          [`${side}Seat${foot === "left" ? "Left" : "Right"}Pedal`]: padContact(
            [pedal.width, pedal.height],
            pad,
            facing("-z", "-x"),
          ),
        },
      });
    }

    // ---- the surfaces of this side
    members[`${side}Flap`] = {
      joint: {
        type: "hinge",
        at: [0, wingY, plus(trail, times(flap.chord, chord))],
        turn: facing("-x", "-z"),
        range: [0, flap.turn],
        drive: "follower",
      },
      solids: { blade: trailing(sign, halfSpan, chord, flap, trail, wingY, thick) },
      ports: {
        [`${side}FlapEdge`]: {
          at: [product(product(times(0.5, sign), plus(flap.from, flap.to)), halfSpan), wingY, trail],
        },
      },
    };
    members[`${side}Aileron`] = {
      joint: {
        type: "hinge",
        at: [0, wingY, plus(trail, times(aileron.chord, chord))],
        turn: facing(out, "-z"),
        range: [times(-1, aileron.turn), aileron.turn],
        drive: "follower",
      },
      solids: { blade: trailing(sign, halfSpan, chord, aileron, trail, wingY, thick) },
      ports: {
        [`${side}AileronEdge`]: {
          at: [product(product(times(0.5, sign), plus(aileron.from, aileron.to)), halfSpan), wingY, trail],
        },
      },
    };
  }

  for (const [foot, way] of [
    ["left", "+z"],
    ["right", "-z"],
  ] as const)
    members[`${foot}Pedal`] = {
      joint: {
        type: "slide",
        at: [0, floor, plus(front, pedals.ahead)],
        turn: facing(way),
        range: [times(-1, pedals.travel), pedals.travel],
        ...(foot === "left" ? {} : { drive: "follower" as const }),
      },
      solids: Object.assign({}, ...pedalPads[foot].map(({ solids }) => solids)),
      sites: Object.assign({}, ...pedalPads[foot].map(({ sites }) => sites)),
    };

  const stem = (x: PartMeasure, z: PartMeasure): PartPoint => [x, shelf, z];
  const shifted = minus(face, knob.reach);
  const hinge = (whole: PartMeasure, share: number, edge: PartMeasure): PartMeasure =>
    plus(edge, times(share, whole));

  return declareMechanismPart({
    members: {
      body: {
        solids: {
          floor: blockSolid(
            "aluminium",
            [times(-1, inside), bottom, trail],
            [inside, floor, firewall],
            heft(30),
          ),
          roof: blockSolid(
            "aluminium",
            [times(-1, inside), minus(roof, skin), trail],
            [inside, roof, lead],
            heft(10),
          ),
          bulkhead: blockSolid(
            "steel",
            [times(-1, half), bottom, firewall],
            [half, cowl, plus(firewall, skin)],
            heft(15),
          ),
          windshield: beamSolid(
            "acrylic",
            [times(2, inside), fittings.glass.windshield],
            [0, cowl, firewall],
            [0, roof, lead],
            { ...heft(6), ...CLEAR_PANE },
          ),
          // The engine fills it.
          cowling: {
            material: "aluminium",
            at: [0, axis, plus(firewall, skin)],
            turn: facing("+z"),
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: ratio.cowlHalfHeight, inner: 0 },
                {
                  y: minus(disc, firewall, skin, ratio.spinnerRadius),
                  outer: times(ratio.cowlHalfWidthRatio, half),
                  inner: 0,
                },
              ],
            },
            ...heft(220),
          },
          tailcone: {
            material: "aluminium",
            at: [0, minus(tailTop, times(ratio.tailHalfWidthRatio, half)), trail],
            turn: facing("-z"),
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: half, inner: inside },
                {
                  y: minus(trail, tail),
                  outer: times(ratio.tailHalfWidthRatio, half),
                  inner: product(times(0.5, ratio.tailHalfWidthRatio), half),
                },
              ],
            },
            ...heft(45),
          },
          tailplane: blockSolid(
            "aluminium",
            [times(-1, planeHalf), minus(tailTop, times(0.5, planeThick)), hinge(plane, elevator.chord, tail)],
            [planeHalf, plus(tailTop, times(0.5, planeThick)), plus(tail, plane)],
            heft(12),
          ),
          fin: blockSolid(
            "aluminium",
            [times(-0.5, ratio.finThickness), tailTop, plus(tail, rudderChord, surfaces.gap)],
            [
              times(0.5, ratio.finThickness),
              height,
              plus(tail, product(times(0.5, plus(ratio.finRootRatio, ratio.finTipRatio)), length)),
            ],
            heft(8),
          ),
          panel: blockSolid(
            "aluminium",
            [times(-1, inside), minus(cowl, panel.height), face],
            [inside, minus(cowl, fittings.panel.shield), plus(face, fittings.panel.thickness)],
            heft(12),
          ),
          shield: blockSolid(
            "aluminium",
            [times(-1, inside), minus(cowl, fittings.panel.shield), face],
            [inside, cowl, firewall],
            heft(2),
          ),
          ...shell,
        },
        sites: fixed,
      },
      propeller: {
        joint: { type: "hinge", at: hub, turn: facing("+z"), range: "endless" },
        solids: {
          spinner: ballSolid("aluminium", ratio.spinnerRadius, hub, heft(4)),
          blades: boxSolid(
            "aluminium",
            [ratio.bladeChord, propeller.diameter, ratio.bladeThickness],
            hub,
            heft(16),
          ),
        },
        ports: { propellerTip: { at: [0, plus(axis, times(0.5, propeller.diameter)), disc] } },
      },
      ...members,
      throttle: {
        joint: {
          type: "slide",
          at: stem(knob.across, shifted),
          turn: facing("+z"),
          range: [0, knob.push],
        },
        solids: {
          stem: tubeSolid("steel", [times(0.5, knob.stem), 0], knob.reach, stem(knob.across, shifted), {
            turn: facing("+z"),
            ...heft(0.1),
          }),
          knob: ballSolid("abs", times(0.5, knob.diameter), stem(knob.across, shifted), heft(0.05)),
        },
        sites: {
          throttleKnob: roundContact(
            times(0.5, knob.diameter),
            stem(knob.across, minus(shifted, times(0.5, knob.diameter))),
            facing("-z"),
          ),
        },
      },
      flapLever: {
        joint: {
          type: "hinge",
          at: stem(times(-1, knob.across), face),
          turn: facing("-x", "-z"),
          range: [0, knob.turn],
        },
        solids: {
          stem: tubeSolid("steel", [times(0.5, knob.stem), 0], knob.reach, stem(times(-1, knob.across), shifted), {
            turn: facing("+z"),
            ...heft(0.1),
          }),
          knob: ballSolid("abs", times(0.5, knob.diameter), stem(times(-1, knob.across), shifted), heft(0.05)),
        },
        sites: {
          flapKnob: roundContact(
            times(0.5, knob.diameter),
            stem(times(-1, knob.across), minus(shifted, times(0.5, knob.diameter))),
            facing("-z"),
          ),
        },
      },
      elevator: {
        joint: {
          type: "hinge",
          at: [0, tailTop, hinge(plane, elevator.chord, tail)],
          turn: facing("+x", "-z"),
          range: [times(-1, elevator.down), elevator.up],
          drive: "follower",
        },
        solids: Object.fromEntries(
          SIDES.map(([side, sign]) => [
            side,
            trailing(sign, planeHalf, plane, elevator, tail, tailTop, planeThick),
          ]),
        ),
        ports: { elevatorEdge: { at: [0, tailTop, tail] } },
      },
      rudder: {
        joint: {
          type: "hinge",
          at: [0, rudderFoot, plus(tail, rudderChord)],
          turn: facing("-y", "-z"),
          range: [times(-1, rudder.turn), rudder.turn],
          drive: "follower",
        },
        solids: {
          blade: blockSolid(
            "aluminium",
            [times(-0.25, ratio.finThickness), rudderFoot, tail],
            [times(0.25, ratio.finThickness), height, plus(tail, rudderChord)],
            heft(5),
          ),
        },
        ports: { rudderEdge: { at: [0, rudderFoot, tail] } },
      },
      noseSteer: {
        joint: {
          type: "hinge",
          at: [0, ratio.noseTyreRadius, wheelbase],
          turn: facing("+y", "+z"),
          range: [times(-1, build.steer), build.steer],
          drive: "follower",
        },
        solids: {
          leg: tubeSolid(
            "steel",
            [ratio.gearLegRadius, 0],
            minus(axis, times(2, ratio.noseTyreRadius)),
            [0, times(2, ratio.noseTyreRadius), wheelbase],
            heft(8),
          ),
        },
      },
    },
    fixtures: {
      ...Object.assign(
        {},
        ...SIDES.map(([side, sign]) =>
          wheelFixture({
            name: `${side}Wheel`,
            centre: [product(times(sign, ratio.trackRatio), halfSpan), ratio.mainTyreRadius, 0],
            radius: ratio.mainTyreRadius,
            width: ratio.tyreWidth,
            kg: 9,
          }),
        ),
      ),
      ...wheelFixture({
        name: "noseWheel",
        on: "noseSteer",
        centre: [0, ratio.noseTyreRadius, wheelbase],
        radius: ratio.noseTyreRadius,
        width: ratio.tyreWidth,
        kg: 6,
      }),
    },
    channels: SIDES.map(([side]) => releasing(`${side}DoorRelease`)),
    couplings: [
      ...SIDES.map(([side]) => catching(`${side}Door`, `${side}DoorRelease`)),
      stroking("rightColumn", "leftColumn", [
        [times(-1, yoke.push), times(-1, yoke.push)],
        [yoke.pull, yoke.pull],
      ]),
      stroking("rightYoke", "leftYoke", [
        [times(-1, yoke.turn), times(-1, yoke.turn)],
        [yoke.turn, yoke.turn],
      ]),
      stroking("rightPedal", "leftPedal", [
        [times(-1, pedals.travel), times(-1, pedals.travel)],
        [pedals.travel, pedals.travel],
      ]),
      stroking("elevator", "leftColumn", [
        [times(-1, yoke.push), times(-1, elevator.down)],
        [0, 0],
        [yoke.pull, elevator.up],
      ]),
      ...SIDES.flatMap(([side]) => [
        stroking(`${side}Aileron`, "leftYoke", [
          [times(-1, yoke.turn), times(-1, aileron.turn)],
          [yoke.turn, aileron.turn],
        ]),
        stroking(`${side}Flap`, "flapLever", [
          [0, 0],
          [knob.turn, flap.turn],
        ]),
      ]),
      stroking("rudder", "leftPedal", [
        [times(-1, pedals.travel), times(-1, rudder.turn)],
        [pedals.travel, rudder.turn],
      ]),
      stroking("noseSteer", "leftPedal", [
        [times(-1, pedals.travel), times(-1, build.steer)],
        [pedals.travel, build.steer],
      ]),
    ],
    ...AIRCRAFT_SIDES,
    totalKg,
    drawings,
  });
}
