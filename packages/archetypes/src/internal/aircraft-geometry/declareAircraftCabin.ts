import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { AircraftLength } from "./AircraftLength";
import type { IAircraftPieces } from "./IAircraftPieces";

type Dimension = AutoMovieArchetypeAircraft.Dimension;
type Outline = IAutoMovieModelDeclaration.IBind<
  IAutoMovieModelOutlinePoint,
  Dimension
>[];

const GLASS: string = "#a9c4d6";
const TRIM: string = "#55595f";
const CLOTH: string = "#7d7468";
const DARK: string = "#26282b";

/** Free room round a door in its frame and the width of the frame's rail, metres. */
const LEAF = { play: 0.005, rail: 0.06 } as const;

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
  color: string;
  firewall: AircraftLength;
  lead: AircraftLength;
  trail: AircraftLength;
  strut: AircraftLength;
  bottom: AircraftLength;
  roof: AircraftLength;
  cowl: AircraftLength;
  half: AircraftLength;
}): IAircraftPieces {
  const { build, color, firewall, lead, trail, bottom, roof, cowl, half } =
    props;
  const { skin, door, seat, panel, yoke, pedals } = build;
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
    radius: number,
    from: Readonly<{ x: AircraftLength; y: AircraftLength; z: AircraftLength }>,
    to: Readonly<{ x: AircraftLength; y: AircraftLength; z: AircraftLength }>,
  ): void => {
    parts.push({
      id,
      color: DARK,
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
    color: GLASS,
    shape: {
      type: "strut",
      section: { width: scaled(2, inside), depth: 0.006 },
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
      const [z0, z1] = [sum<Dimension>(from, by), difference<Dimension>(to, by)];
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
      scaled(1 - door.window, difference<Dimension>(high, low)),
    );
    const pane = frame(rear, front, waist, high, LEAF.rail);
    plate(
      `${side}-door`,
      frame(rear, front, low, high, LEAF.play),
      pane,
      skin,
      color,
    );
    plate(`${side}-door-window`, pane, [], 0.004, GLASS);
    const grasp = {
      y: difference<Dimension>(waist, 0.04),
      z: sum<Dimension>(rear, 0.14),
    };
    const lever = [0.03, 0.025, 0.12] as const;
    box(`${side}-door-handle`, lever, { x, ...grasp }, { x: outer }, {
      color: TRIM,
    });
    box(`${side}-door-pull`, lever, { x: lining, ...grasp }, { x: inner }, {
      color: TRIM,
    });
    joints.push({
      id: `${side}Door`,
      kind: "hinge",
      at: {
        part: null,
        offset: {
          x,
          y: scaled(0.5, sum<Dimension>(low, high)),
          z: difference<Dimension>(front, LEAF.play),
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
      [`${side}DoorHandle`, `${side}-door-handle`, sign],
      [`${side}DoorPull`, `${side}-door-pull`, -sign],
    ] as const)
      sites.push({
        id,
        kind: "handle",
        symmetry: "none",
        at: {
          part,
          axes: "model",
          facing: { out: { x: out, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "hook",
        aperture: lever[1],
        length: lever[2],
      });
    sites.push({
      id: `${side}Sill`,
      kind: "ledge",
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
    const place = sign * seat.across;
    const brow = difference<Dimension>(front, seat.behind);
    const top = sum<Dimension>(floor, seat.height);
    const cushion = 0.4 * seat.height;
    box(
      `${side}-seat`,
      [seat.width, cushion, seat.depth],
      { x: place, y: top, z: brow },
      { y: "max", z: "max" },
      { color: CLOTH, surface: "fabric" },
    );
    box(
      `${side}-seat-base`,
      [0.7 * seat.width, seat.height - cushion, 0.7 * seat.depth],
      { x: place, y: floor, z: difference<Dimension>(brow, 0.5 * seat.depth) },
      { y: "min" },
      { color: TRIM },
    );
    box(
      `${side}-seat-back`,
      [seat.width, seat.back + cushion, 0.08],
      {
        x: place,
        y: difference<Dimension>(top, cushion),
        z: difference<Dimension>(brow, seat.depth),
      },
      { y: "min", z: "max" },
      { color: CLOTH, surface: "fabric" },
    );
    sites.push({
      id: `${side}Seat`,
      kind: "seat",
      at: { part: `${side}-seat`, align: { y: "max", z: "max" } },
      width: seat.width,
      depth: seat.depth,
      back: seat.back,
    });

    // ---- the yoke
    const face = sum<Dimension>(front, panel.ahead);
    const wheel = {
      y: sum<Dimension>(floor, yoke.height),
      z: difference<Dimension>(face, yoke.push + 0.06),
    };
    // The column reaches through the panel as far as it is ever drawn out.
    bar(
      `${side}-column`,
      0.012,
      { x: place, ...wheel },
      { x: place, y: wheel.y, z: sum<Dimension>(face, yoke.pull + 0.05) },
    );
    bar(
      `${side}-yoke`,
      0.015,
      { x: place - yoke.width / 2, ...wheel },
      { x: place + yoke.width / 2, ...wheel },
    );
    const horns = [
      { horn: "left", x: place + yoke.width / 2 },
      { horn: "right", x: place - yoke.width / 2 },
    ] as const;
    for (const { horn, x: end } of horns) {
      bar(
        `${side}-yoke-${horn}-grip`,
        0.014,
        { x: end, y: difference<Dimension>(wheel.y, 0.04), z: wheel.z },
        { x: end, y: sum<Dimension>(wheel.y, 0.1), z: wheel.z },
      );
      sites.push({
        id: `${side}Yoke${horn === "left" ? "Left" : "Right"}Grip`,
        kind: "bar",
        symmetry: "round",
        at: {
          part: `${side}-yoke-${horn}-grip`,
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: 0.028,
        length: 0.14,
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
        ...(side === "right"
          ? { follows: { type: "stroke", id: "leftColumn" } }
          : {}),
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
        ...(side === "right"
          ? { follows: { type: "stroke", id: "leftYoke" } }
          : {}),
        carries: wheelParts,
        rides: `${side}Column`,
      },
    );

    // ---- the pedals
    for (const [foot, across] of [
      ["left", pedals.apart / 2],
      ["right", -pedals.apart / 2],
    ] as const) {
      const id = `${side}-seat-${foot}-pedal`;
      box(
        id,
        [0.09, 0.2, 0.02],
        {
          x: place + across,
          y: floor,
          z: sum<Dimension>(front, pedals.ahead),
        },
        { y: "min", z: "min" },
        { color: DARK },
      );
      sites.push({
        id: `${side}Seat${foot === "left" ? "Left" : "Right"}Pedal`,
        kind: "surface",
        at: {
          part: id,
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: 0.09,
        depth: 0.2,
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
      ...(foot === "right"
        ? { follows: { type: "stroke", id: "leftPedal" } }
        : {}),
      carries: SIDES.map(({ side }) => `${side}-seat-${foot}-pedal`),
      rides: null,
    });

  // ---- the panel with its two hand controls
  const face = sum<Dimension>(front, panel.ahead);
  box(
    "panel",
    [scaled(2, inside), panel.height, 0.03],
    { y: cowl, z: face },
    { y: "max", z: "min" },
    { color: DARK },
  );
  box(
    "glare-shield",
    [scaled(2, inside), 0.015, difference<Dimension>(firewall, face)],
    { y: cowl, z: face },
    { y: "max", z: "min" },
    { color: DARK },
  );
  const shelf = difference<Dimension>(cowl, 0.7 * panel.height);
  for (const [id, across] of [
    ["throttle", 0.04],
    ["flap-lever", -0.04],
  ] as const) {
    const tip = { x: across, y: shelf, z: difference<Dimension>(face, 0.09) };
    bar(id, 0.006, { x: across, y: shelf, z: face }, tip);
    parts.push({
      id: `${id}-knob`,
      color: DARK,
      shape: { type: "sphere", radius: 0.016 },
    });
    connections.push({
      parent: { part: null, offset: tip },
      child: { part: `${id}-knob` },
    });
    sites.push({
      id: id === "throttle" ? "throttleKnob" : "flapKnob",
      kind: "handle",
      symmetry: "round",
      at: {
        part: `${id}-knob`,
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      grip: "precision",
      aperture: 0.032,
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
      travel: 0.07,
      carries: ["throttle", "throttle-knob"],
      rides: null,
    },
    {
      id: "flapLever",
      kind: "hinge",
      at: {
        part: null,
        offset: { x: -0.04, y: shelf, z: face },
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
      },
      travel: 45,
      carries: ["flap-lever", "flap-lever-knob"],
      rides: null,
    },
  );
  return { parts, connections, joints, sites };
}
