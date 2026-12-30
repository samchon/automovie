import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { smaller } from "../authored-measures/smaller";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { stroked } from "../rig-ties/stroked";
import type { AircraftLength } from "./AircraftLength";
import type { IAircraftPieces } from "./IAircraftPieces";

type Dimension = AutoMovieArchetypeAircraft.Dimension;
type Outline = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  Dimension
>[];

/** The two sides, left at +X, with the edge of a part that meets the skin. */
const SIDES = [
  { side: "left", sign: 1, outer: "min", inner: "max" },
  { side: "right", sign: -1, outer: "max", inner: "min" },
] as const;

/** Side view, model Z along local X, for a panel that stands along the cabin. */
const SIDEWAYS = { y: -90 } as const;

/**
 * The cabin: floor, roof, windshield and two sides, each with a doorway and a
 * door hung at its front edge, and inside them two seats, a panel and the
 * controls a pilot flies by.
 *
 * Pulling a yoke or turning it moves the other seat's with it, and so do the
 * pedals.
 */
export function declareAircraftCabin(props: {
  build: AutoMovieArchetypeAircraft.IBuild;
  colors: Readonly<Record<AutoMovieArchetypeAircraft.Colored, string>>;
  firewall: AircraftLength;
  lead: AircraftLength;
  trail: AircraftLength;
  strut: AircraftLength;
  bottom: AircraftLength;
  roof: AircraftLength;
  cowl: AircraftLength;
  half: AircraftLength;
}): IAircraftPieces {
  const { build, colors, firewall, lead, trail, bottom, roof, cowl, half } = props;
  const { skin, door, seat, panel, yoke, pedals, fittings } = build;
  const { body: color, glass } = colors;
  const trim = { color: colors.trim };
  const dark = { color: colors.controls };
  const cloth = { color: colors.seats, surface: "fabric" } as const;
  const parts: IAircraftPieces["parts"] = [];
  const connections: IAircraftPieces["connections"] = [];
  const joints: IAircraftPieces["joints"] = [];
  const sites: IAircraftPieces["sites"] = [];

  const box = (
    id: string,
    size: readonly [AircraftLength, AircraftLength, AircraftLength],
    at: Readonly<{ x?: AircraftLength; y: AircraftLength; z: AircraftLength }>,
    align: IAutoMovieModelConnection["child"]["align"],
    look: Pick<IAutoMovieModelElement, "color" | "surface">,
  ): void => {
    const [width, height, depth] = size;
    parts.push({ id, ...look, shape: { type: "box", width, height, depth } });
    connections.push({
      parent: { part: null, offset: at },
      child: { part: id, align },
    });
  };
  const bar = (
    id: string,
    radius: AircraftLength,
    from: Readonly<{ x: AircraftLength; y: AircraftLength; z: AircraftLength }>,
    to: Readonly<{ x: AircraftLength; y: AircraftLength; z: AircraftLength }>,
  ): void => {
    parts.push({
      id,
      ...dark,
      shape: {
        type: "strut",
        radius,
        from: { part: null, offset: from },
        to: { part: null, offset: to },
      },
    });
  };

  const floor = sum<Dimension>(bottom, skin);
  const inside = difference<Dimension>(half, skin);
  const breadth = scaled<Dimension>(2, inside);
  const front = difference<Dimension>(props.strut, door.behindStrut);
  const rear = difference<Dimension>(front, door.width);
  const low = sum<Dimension>(bottom, door.sill);
  const high = difference<Dimension>(roof, door.header);

  // ---- the shell
  box(
    "cabin-floor",
    [breadth, skin, difference<Dimension>(firewall, trail)],
    { y: bottom, z: trail },
    { y: "min", z: "min" },
    { color },
  );
  box(
    "cabin-roof",
    [breadth, skin, difference<Dimension>(lead, trail)],
    { y: roof, z: trail },
    { y: "max", z: "min" },
    { color },
  );
  parts.push({
    id: "windshield",
    color: glass,
    shape: {
      type: "strut",
      section: { width: breadth, depth: fittings.glass.windshield },
      from: { part: null, offset: { y: cowl, z: firewall } },
      to: { part: null, offset: { y: roof, z: lead } },
    },
  });
  for (const { side, sign, outer, inner } of SIDES) {
    const x = scaled<Dimension>(sign, half);
    const lining = scaled<Dimension>(sign, inside);
    /** A panel along the cabin whose outer face is the skin. */
    const plate = (
      id: string,
      outline: Outline,
      hole: Outline,
      thickness: number,
      look: string,
    ): void => {
      parts.push({
        id,
        color: look,
        shape: {
          type: "extrusion",
          outer: outline,
          ...(hole.length === 0 ? {} : { holes: [hole] }),
          depth: thickness,
        },
      });
      connections.push({
        parent: { part: null, offset: { x }, turn: SIDEWAYS },
        child: { part: id, align: { z: outer } },
      });
    };
    /** A rectangle in side view, moved in from its edges. */
    const frame = (
      from: AircraftLength,
      to: AircraftLength,
      foot: AircraftLength,
      head: AircraftLength,
      by: number,
    ): Outline => {
      const [z0, z1] = [
        sum<Dimension>(from, by),
        difference<Dimension>(to, by),
      ];
      const [y0, y1] = [
        sum<Dimension>(foot, by),
        difference<Dimension>(head, by),
      ];
      return [
        { x: z0, y: y0 },
        { x: z1, y: y0 },
        { x: z1, y: y1 },
        { x: z0, y: y1 },
      ];
    };
    plate(
      `cabin-${side}`,
      [
        { x: trail, y: bottom },
        { x: firewall, y: bottom },
        { x: firewall, y: cowl },
        { x: lead, y: roof },
        { x: trail, y: roof },
      ],
      frame(rear, front, low, high, 0),
      skin,
      color,
    );
    // ---- the door
    const waist = sum<Dimension>(
      low,
      scaled(difference<never>(1, door.window), difference<Dimension>(high, low)),
    );
    const { leaf, handle } = fittings;
    const pane = frame(rear, front, waist, high, leaf.rail);
    plate(
      `${side}-door`,
      frame(rear, front, low, high, leaf.play),
      pane,
      skin,
      color,
    );
    plate(`${side}-door-window`, pane, [], fittings.glass.window, glass);
    const grasp = {
      y: difference<Dimension>(waist, handle.below),
      z: sum<Dimension>(rear, handle.ahead),
    };
    const lever = [handle.proud, handle.height, handle.length] as const;
    box(`${side}-door-handle`, lever, { x, ...grasp }, { x: outer }, trim);
    box(
      `${side}-door-pull`,
      lever,
      { x: lining, ...grasp },
      { x: inner },
      trim,
    );
    joints.push({
      id: `${side}Door`,
      kind: "hinge",
      at: {
        part: null,
        offset: {
          x,
          y: scaled(0.5, sum<Dimension>(low, high)),
          z: difference<Dimension>(front, leaf.play),
        },
        facing: {
          out: { x: 0, y: -sign, z: 0 },
          along: { x: 0, y: 0, z: -1 },
        },
      },
      travel: door.swing,
      carries: [
        `${side}-door`,
        `${side}-door-window`,
        `${side}-door-handle`,
        `${side}-door-pull`,
      ],
      rides: null,
    });
    for (const [id, part, out] of [
      [`${side}DoorGrip`, `${side}-door-handle`, sign],
      [`${side}DoorPull`, `${side}-door-pull`, -sign],
    ] as const)
      sites.push({
        id,
        symmetry: "none",
        at: {
          part,
          axes: "model",
          facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: handle.height,
        length: handle.length,
      });
    sites.push({
      id: `${side}SillEdge`,
      at: {
        part: null,
        offset: { x, y: low, z: scaled(0.5, sum<Dimension>(rear, front)) },
        facing: {
          out: { x: 0, y: 1, z: 0 },
          along: { x: 0, y: 0, z: -sign },
        },
      },
      length: door.width,
      rides: null,
    });

    // ---- the seat
    const place = scaled<never>(sign, seat.across);
    const brow = difference<Dimension>(front, seat.behind);
    const top = sum<Dimension>(floor, seat.height);
    const { cushion, back, base } = fittings.seat;
    box(
      `${side}-seat`,
      [seat.width, cushion, seat.depth],
      { x: place, y: top, z: brow },
      { y: "max", z: "max" },
      cloth,
    );
    box(
      `${side}-seat-base`,
      [base.width, difference<never>(seat.height, cushion), base.depth],
      { x: place, y: floor, z: difference<Dimension>(brow, scaled<never>(0.5, seat.depth)) },
      { y: "min" },
      trim,
    );
    box(
      `${side}-seat-back`,
      [seat.width, sum<never>(seat.back, cushion), back],
      {
        x: place,
        y: difference<Dimension>(top, cushion),
        z: difference<Dimension>(brow, seat.depth),
      },
      { y: "min", z: "max" },
      cloth,
    );
    sites.push(
      sitting({
        id: `${side}Seat`,
        at: { part: `${side}-seat`, align: { y: "max", z: "max" } },
        width: seat.width,
        depth: seat.depth,
      }),
    );

    // ---- the yoke
    const face = sum<Dimension>(front, panel.ahead);
    const wheel = {
      y: sum<Dimension>(floor, yoke.height),
      z: difference<Dimension>(face, sum<never>(yoke.push, fittings.yoke.clear)),
    };
    const { grip } = fittings.yoke;
    // The column reaches through the panel as far as it is ever drawn out.
    bar(
      `${side}-column`,
      scaled<never>(0.5, fittings.yoke.column),
      { x: place, ...wheel },
      {
        x: place,
        y: wheel.y,
        z: sum<Dimension>(face, sum<never>(yoke.pull, fittings.yoke.spare)),
      },
    );
    bar(
      `${side}-yoke`,
      scaled<never>(0.5, fittings.yoke.bar),
      { x: difference<never>(place, scaled<never>(0.5, yoke.width)), ...wheel },
      { x: sum<never>(place, scaled<never>(0.5, yoke.width)), ...wheel },
    );
    const horns = [
      { horn: "left", x: sum<never>(place, scaled<never>(0.5, yoke.width)) },
      { horn: "right", x: difference<never>(place, scaled<never>(0.5, yoke.width)) },
    ] as const;
    for (const { horn, x: end } of horns) {
      bar(
        `${side}-yoke-${horn}-grip`,
        scaled<never>(0.5, grip.diameter),
        { x: end, y: difference<Dimension>(wheel.y, grip.below), z: wheel.z },
        { x: end, y: sum<Dimension>(wheel.y, grip.above), z: wheel.z },
      );
      sites.push({
        id: `${side}Yoke${horn === "left" ? "Left" : "Right"}Grip`,
        symmetry: "round",
        at: {
          part: `${side}-yoke-${horn}-grip`,
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: grip.diameter,
        length: sum<never>(grip.below, grip.above),
      });
    }
    const wheelParts = [
      `${side}-yoke`,
      ...horns.map(({ horn }) => `${side}-yoke-${horn}-grip`),
    ];
    const hub = { part: null, offset: { x: place, ...wheel } } as const;
    joints.push(
      {
        id: `${side}Column`,
        kind: "slider",
        at: {
          ...hub,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: yoke.pull,
        reverse: yoke.push,
        carries: [`${side}-column`],
        rides: null,
      },
      {
        id: `${side}Yoke`,
        kind: "hinge",
        at: {
          ...hub,
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: yoke.turn,
        reverse: yoke.turn,
        carries: wheelParts,
        rides: `${side}Column`,
      },
    );

    // ---- the pedals
    const { pedal } = fittings;
    for (const [foot, across] of [
      ["left", scaled<never>(0.5, pedals.apart)],
      ["right", scaled<never>(0.5, scaled<never>(-1, pedals.apart))],
    ] as const) {
      const id = `${side}-seat-${foot}-pedal`;
      box(
        id,
        [pedal.width, pedal.height, pedal.thickness],
        {
          x: sum<never>(place, across),
          y: floor,
          z: sum<Dimension>(front, pedals.ahead),
        },
        { y: "min", z: "min" },
        dark,
      );
      sites.push({
        id: `${side}Seat${foot === "left" ? "Left" : "Right"}Pedal`,
        at: {
          part: id,
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: pedal.width,
        depth: pedal.height,
      });
    }
  }
  for (const [foot, ahead] of [
    ["left", 1],
    ["right", -1],
  ] as const)
    joints.push({
      id: `${foot}Pedal`,
      kind: "slider",
      at: {
        part: `left-seat-${foot}-pedal`,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: ahead } },
      },
      travel: pedals.travel,
      reverse: pedals.travel,
      carries: SIDES.map(({ side }) => `${side}-seat-${foot}-pedal`),
      rides: null,
    });

  // ---- the panel with its two hand controls
  const face = sum<Dimension>(front, panel.ahead);
  box(
    "panel",
    [breadth, difference<never>(panel.height, fittings.panel.shield), fittings.panel.thickness],
    { y: difference<Dimension>(cowl, fittings.panel.shield), z: face },
    { y: "max", z: "min" },
    dark,
  );
  box(
    "glare-shield",
    [breadth, fittings.panel.shield, difference<Dimension>(firewall, face)],
    { y: cowl, z: face },
    { y: "max", z: "min" },
    dark,
  );
  const { knob } = fittings;
  const shelf = difference<Dimension>(cowl, knob.below);
  for (const [id, across] of [
    ["throttle", knob.across],
    ["flap-lever", scaled<never>(-1, knob.across)],
  ] as const) {
    const tip = {
      x: across,
      y: shelf,
      z: difference<Dimension>(face, knob.reach),
    };
    bar(id, scaled<never>(0.5, knob.stem), { x: across, y: shelf, z: face }, tip);
    parts.push({
      id: `${id}-knob`,
      ...dark,
      shape: { type: "sphere", radius: scaled<never>(0.5, knob.diameter) },
    });
    connections.push({
      parent: { part: null, offset: tip },
      child: { part: `${id}-knob` },
    });
    sites.push({
      id: id === "throttle" ? "throttleKnob" : "flapKnob",
      symmetry: "round",
      at: {
        part: `${id}-knob`,
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      aperture: knob.diameter,
    });
  }
  joints.push(
    {
      id: "throttle",
      kind: "slider",
      at: {
        part: "throttle-knob",
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: knob.push,
      carries: ["throttle", "throttle-knob"],
      rides: null,
    },
    {
      id: "flapLever",
      kind: "hinge",
      at: {
        part: null,
        offset: { x: scaled<never>(-1, knob.across), y: shelf, z: face },
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      travel: knob.turn,
      carries: ["flap-lever", "flap-lever-knob"],
      rides: null,
    },
  );
  return {
    parts,
    fits: [
      {
        parts: ["windshield", "cowling", "glare-shield", "cabin-roof"],
        depth: scaled<never>(0.5, fittings.glass.windshield),
      },
      {
        parts: ["panel", "left-column", "right-column"],
        depth: smaller(scaled<never>(0.5, fittings.panel.thickness), scaled<never>(0.5, fittings.yoke.column)),
      },
      ...SIDES.map(({ side }) => ({
        parts: [
          `${side}-column`,
          `${side}-yoke`,
          `${side}-yoke-left-grip`,
          `${side}-yoke-right-grip`,
        ],
        depth: larger(
          scaled<never>(0.5, fittings.yoke.column),
          larger(scaled<never>(0.5, fittings.yoke.bar), scaled<never>(0.5, fittings.yoke.grip.diameter)),
        ),
      })),
      {
        parts: ["throttle", "throttle-knob"],
        depth: larger(scaled<never>(0.5, knob.diameter), scaled<never>(0.5, knob.stem)),
      },
      {
        parts: ["flap-lever", "flap-lever-knob"],
        depth: larger(scaled<never>(0.5, knob.diameter), scaled<never>(0.5, knob.stem)),
      },
    ],
    connections,
    joints,
    couplings: [
      stroked<Dimension>("rightColumn", "leftColumn"),
      stroked<Dimension>("rightYoke", "leftYoke"),
      stroked<Dimension>("rightPedal", "leftPedal"),
    ],
    sites,
  };
}
