import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelPoint,
  IAutoMovieVector2,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { outlineForm } from "../detail-forms/outlineForm";
import { stroked } from "../rig-ties/stroked";
import { roundedRectangle } from "../vehicle-detail/roundedRectangle";
import type { HelicopterLength } from "./HelicopterLength";
import type { IHelicopterPieces } from "./IHelicopterPieces";

type Dimension = AutoMovieArchetypeHelicopter.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;
type Outline = Bind<IAutoMovieModelOutlinePoint>[];
type Spot = Readonly<Record<"x" | "y" | "z", HelicopterLength>>;

/** A cross-section of the nose: where it stands, its half-width and its heights. */
interface IRib {
  z: HelicopterLength;
  half: HelicopterLength;
  low: HelicopterLength;
  high: HelicopterLength;
}

type Drawing = Bind<IAutoMovieModelDrawing>;
type Ring = Parameters<typeof outlineForm<Dimension>>[0];

/** Radii of a door's and a pane's corners, metres. Design choices. */
const ROUND = { door: 0.06, pane: 0.03 } as const;

/**
 * One half of the nose, of metal below the waist or of glass above it, whose edges along the
 * hull are round.
 *
 * @param wall Its thickness, metres.
 */
function shell(
  ribs: readonly IRib[],
  waistOf: (low: HelicopterLength, high: HelicopterLength) => HelicopterLength,
  upper: boolean,
  wall: number,
): Drawing["form"] {
  const outward: 1 | -1 = upper ? 1 : -1;
  return AutoMovieArchetypeSketch.loft<Dimension>(
    ribs.map(({ z, half, low, high }) => {
      const radius = scaled<Dimension>(0.25, half);
      const end = upper ? high : low;
      const turned = sum<Dimension>(end, scaled(-outward, radius));
      // From the waist up one side and over to the middle, and the same back on the other side.
      const face = (inset: number) => {
        const x = difference<Dimension>(half, inset);
        const y = sum<Dimension>(end, scaled<never>(-outward, inset));
        const diagonal = sum<Dimension>(scaled(difference<never>(1, Math.SQRT1_2), radius), scaled<never>(Math.SQRT1_2, inset));
        const right = [
          { x, y: waistOf(low, high), corner: true },
          { x, y: turned, corner: true },
          { x: difference<Dimension>(half, diagonal), y: sum<Dimension>(end, scaled(-outward, diagonal)) },
          { x: difference<Dimension>(half, radius), y, corner: true },
        ];
        return [...right, ...[...right].reverse().map((knot) => ({ ...knot, x: scaled<Dimension>(-1, knot.x) }))];
      };
      const ring = [...face(0), ...face(wall).reverse()].map((
        { x, y, ...knot },
      ) =>
        ({ ...knot, point: [y, x] as const }));
      return AutoMovieArchetypeSketch.section<Dimension>(z, upper ? ring : ring.reverse());
    }),
    { type: "straight", origin: { x: 0, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 }, v: { x: 1, y: 0, z: 0 } },
  );
}

/** The two sides, left at +X, with the edge of a part that meets the skin. */
const SIDES = [
  { side: "left", sign: 1, outer: "min", inner: "max" },
  { side: "right", sign: -1, outer: "max", inner: "min" },
] as const;

/** Side view, model Z along local X, for a panel that stands along the cabin. */
const SIDEWAYS = { y: -90 } as const;

/**
 * The cabin: floor, roof, a wall to the engine, a nose that is glass above the
 * waist, and two sides, each with a front and a rear door. Inside stand two rows
 * of two seats, a console and both front seats' controls.
 *
 * The right collective lever and the left pedals lead; the others follow.
 */
export function declareHelicopterCabin(props: {
  build: AutoMovieArchetypeHelicopter.IBuild;
  colors: Readonly<Record<AutoMovieArchetypeHelicopter.Colored, string>>;
  back: HelicopterLength;
  shoulder: HelicopterLength;
  floor: HelicopterLength;
  roof: HelicopterLength;
  half: HelicopterLength;
  /** The foremost section. */
  nose: IRib;
}): IHelicopterPieces {
  const { build, colors, back, shoulder, roof, half, nose } = props;
  const { skin, glass, door, handle, seat, cyclic, collective, pedals } = build;
  const parts: IHelicopterPieces["parts"] = [];
  const connections: IHelicopterPieces["connections"] = [];
  const joints: IHelicopterPieces["joints"] = [];
  const sites: IHelicopterPieces["sites"] = [];

  const box = (
    id: string,
    size: readonly [HelicopterLength, HelicopterLength, HelicopterLength],
    at: Readonly<{ x?: HelicopterLength; y: HelicopterLength; z: HelicopterLength }>,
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
  const bar = (id: string, radius: number, from: Spot, to: Spot): void => {
    parts.push({
      id,
      color: colors.controls,
      shape: {
        type: "strut",
        radius,
        from: { part: null, offset: from },
        to: { part: null, offset: to },
      },
    });
  };

  const inside = difference<Dimension>(half, skin);
  const breadth = scaled<Dimension>(2, inside);
  const ground = sum<Dimension>(props.floor, skin);
  const ceiling = difference<Dimension>(roof, skin);
  const run = difference<Dimension>(shoulder, back);
  const waistOf = (low: HelicopterLength, high: HelicopterLength) =>
    sum<Dimension>(low, scaled(build.waist, difference<Dimension>(high, low)));
  const waist = waistOf(props.floor, roof);

  // ---- the shell
  box(
    "cabin-floor",
    [breadth, skin, run],
    { y: props.floor, z: back },
    { y: "min", z: "min" },
    { color: colors.body },
  );
  box(
    "cabin-roof",
    [breadth, skin, run],
    { y: roof, z: back },
    { y: "max", z: "min" },
    { color: colors.body },
  );
  box(
    "cabin-back",
    [breadth, difference<Dimension>(ceiling, ground), skin],
    { y: ground, z: back },
    { y: "min", z: "min" },
    { color: colors.body },
  );
  const ribs: readonly IRib[] = [
    { z: shoulder, half, low: props.floor, high: roof },
    nose,
  ];
  /** Down one side from the waist, across and up the other, a wall thick. */
  const strip = (upper: boolean, inset: number) =>
    ribs.map((rib): Bind<IAutoMovieModelPoint>[] => {
      const x = difference<Dimension>(rib.half, inset);
      const middle = waistOf(rib.low, rib.high);
      const end = upper
        ? difference<Dimension>(rib.high, inset)
        : sum<Dimension>(rib.low, inset);
      return [
        { x, y: middle, z: rib.z },
        { x, y: end, z: rib.z },
        { x: scaled(-1, x), y: end, z: rib.z },
        { x: scaled(-1, x), y: middle, z: rib.z },
      ];
    });
  const brim = waistOf(nose.low, nose.high);
  for (const [id, face, upper, wall, color] of [
    ["nose-shell", "nose-plate", false, skin, colors.body],
    ["windshield", "nose-pane", true, glass, colors.glass],
  ] as const) {
    parts.push({
      id,
      color,
      shape: { type: "loft", outer: strip(upper, 0), inner: strip(upper, wall) },
    });
    const [low, high] = upper ? [brim, nose.high] : [nose.low, brim];
    box(
      face,
      [scaled(2, nose.half), difference<Dimension>(high, low), wall],
      { y: low, z: nose.z },
      { y: "min", z: "min" },
      { color },
    );
  }

  const low = sum<Dimension>(props.floor, door.sill);
  const high = difference<Dimension>(roof, door.header);
  const frontHinge = difference<Dimension>(shoulder, door.ahead);
  const frontEnd = difference<Dimension>(frontHinge, door.front);
  const rearHinge = difference<Dimension>(frontEnd, door.post);
  const rows = [
    {
      row: "Front",
      id: "front",
      hinge: frontHinge,
      end: frontEnd,
      width: door.front,
      brow: difference<Dimension>(frontHinge, seat.frontBehind),
    },
    {
      row: "Rear",
      id: "rear",
      hinge: rearHinge,
      end: difference<Dimension>(rearHinge, door.rear),
      width: door.rear,
      brow: difference<Dimension>(rearHinge, seat.rearBehind),
    },
  ] as const;
  /** From where to where a rectangle in side view reaches, moved in from its edges. */
  const within = (
    from: HelicopterLength,
    to: HelicopterLength,
    foot: HelicopterLength,
    head: HelicopterLength,
    by: number,
  ) => [
    [sum<Dimension>(from, by), difference<Dimension>(to, by)],
    [sum<Dimension>(foot, by), difference<Dimension>(head, by)],
  ] as const;
  const frame = (
    ...edges: Parameters<typeof within>
  ): Bind<IAutoMovieVector2>[] => {
    const [[z0, z1], [y0, y1]] = within(...edges);
    return [
      { x: z0, y: y0 },
      { x: z1, y: y0 },
      { x: z1, y: y1 },
      { x: z0, y: y1 },
    ];
  };

  for (const { side, sign, outer, inner } of SIDES) {
    const x = scaled<Dimension>(sign, half);
    const lining = scaled<Dimension>(sign, inside);
    /** A panel along the cabin whose outer face is the skin. */
    const plate = (
      id: string,
      outline: Outline,
      holes: readonly Outline[],
      thickness: number,
      color: string,
    ): void => {
      parts.push({
        id,
        color,
        shape: {
          type: "extrusion",
          outer: outline,
          ...(holes.length === 0 ? {} : { holes }),
          depth: thickness,
        },
      });
      connections.push({
        parent: { part: null, offset: { x }, turn: SIDEWAYS },
        child: { part: id, align: { z: outer } },
      });
    };
    plate(
      `cabin-${side}`,
      frame(back, shoulder, props.floor, roof, 0),
      rows.map(({ end, hinge }) => frame(end, hinge, low, high, 0)),
      skin,
      colors.body,
    );

    for (const { row, id: at, hinge, end, width, brow } of rows) {
      // ---- the door
      const name = `${side}-${at}-door`;
      const pane = frame(end, hinge, waist, high, door.rail);
      plate(
        name,
        frame(end, hinge, low, high, door.play),
        [pane],
        skin,
        colors.body,
      );
      plate(`${name}-window`, pane, [], glass, colors.glass);
      const grasp = {
        y: difference<Dimension>(waist, handle.below),
        z: sum<Dimension>(end, handle.inset),
      };
      const lever = [handle.proud, handle.height, handle.length] as const;
      box(
        `${name}-handle`,
        lever,
        { x, ...grasp },
        { x: outer },
        {
          color: colors.trim,
        },
      );
      box(
        `${name}-pull`,
        lever,
        { x: lining, ...grasp },
        { x: inner },
        {
          color: colors.trim,
        },
      );
      joints.push({
        id: `${side}${row}Door`,
        kind: "hinge",
        at: {
          part: null,
          offset: {
            x,
            y: scaled(0.5, sum<Dimension>(low, high)),
            z: difference<Dimension>(hinge, door.play),
          },
          facing: {
            out: { x: 0, y: -sign, z: 0 },
            along: { x: 0, y: 0, z: -1 },
          },
        },
        travel: door.swing,
        carries: [name, `${name}-window`, `${name}-handle`, `${name}-pull`],
        rides: null,
      });
      for (const [site, part, out] of [
        [`${side}${row}DoorGrip`, `${name}-handle`, sign],
        [`${side}${row}DoorPull`, `${name}-pull`, -sign],
      ] as const)
        sites.push({
          id: site,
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
        id: `${side}${row}SillEdge`,
        at: {
          part: null,
          offset: { x, y: low, z: scaled(0.5, sum<Dimension>(end, hinge)) },
          facing: {
            out: { x: 0, y: 1, z: 0 },
            along: { x: 0, y: 0, z: -sign },
          },
        },
        length: width,
        rides: null,
      });

      // ---- the seat
      const place = scaled<never>(sign, seat.across);
      const chair = `${side}-${at}-seat`;
      const top = sum<Dimension>(ground, seat.height);
      box(
        chair,
        [seat.width, seat.cushion, seat.depth],
        { x: place, y: top, z: brow },
        { y: "max", z: "max" },
        { color: colors.seats, surface: "fabric" },
      );
      box(
        `${chair}-base`,
        [seat.base, difference<never>(seat.height, seat.cushion), seat.base],
        {
          x: place,
          y: ground,
          z: difference<Dimension>(brow, scaled<never>(0.5, seat.depth)),
        },
        { y: "min" },
        { color: colors.trim },
      );
      box(
        `${chair}-back`,
        [seat.width, sum<never>(seat.back, seat.cushion), seat.backThickness],
        {
          x: place,
          y: difference<Dimension>(top, seat.cushion),
          z: difference<Dimension>(brow, seat.depth),
        },
        { y: "min", z: "max" },
        { color: colors.seats, surface: "fabric" },
      );
      sites.push(
        sitting({
          id: `${side}${row}Seat`,
          at: { part: chair, align: { y: "max", z: "max" } },
          width: seat.width,
          depth: seat.depth,
        }),
      );
    }

    // ---- the front seat's collective lever, on its left
    const brow = rows[0].brow;
    const lever = `${side}-collective`;
    const along = sum<never>(sum<never>(scaled<never>(sign, seat.across), scaled<never>(0.5, seat.width)), collective.beside);
    const pivot = {
      x: along,
      y: sum<Dimension>(ground, collective.height),
      z: difference<Dimension>(brow, collective.behind),
    };
    const neck = sum<Dimension>(pivot.z, difference<never>(collective.length, collective.grip));
    const tip = sum<Dimension>(pivot.z, collective.length);
    bar(lever, collective.rod, pivot, { ...pivot, z: neck });
    bar(
      `${lever}-grip`,
      collective.radius,
      { ...pivot, z: neck },
      { ...pivot, z: tip },
    );
    joints.push({
      id: `${side}Collective`,
      kind: "hinge",
      at: {
        part: null,
        offset: pivot,
        facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel: collective.raise,
      carries: [lever, `${lever}-grip`],
      rides: null,
    });
    sites.push({
      id: `${side}CollectiveGrip`,
      symmetry: "round",
      at: {
        part: `${lever}-grip`,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      aperture: scaled<never>(2, collective.radius),
      length: collective.grip,
    });

    // ---- the pedals
    for (const [foot, across] of [
      ["left", scaled<never>(0.5, pedals.apart)],
      ["right", scaled<never>(-0.5, pedals.apart)],
    ] as const) {
      const id = `${side}-seat-${foot}-pedal`;
      box(
        id,
        [pedals.width, pedals.tall, pedals.thickness],
        {
          x: sum<never>(scaled<never>(sign, seat.across), across),
          y: sum<Dimension>(ground, pedals.height),
          z: sum<Dimension>(brow, pedals.ahead),
        },
        { z: "min" },
        { color: colors.controls },
      );
      sites.push({
        id: `${side}Seat${foot === "left" ? "Left" : "Right"}Pedal`,
        at: {
          part: id,
          align: { z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
        },
        width: pedals.width,
        depth: pedals.tall,
      });
    }

    // ---- the grip on this side of the cyclic's bar
    const bend = scaled<never>(sign, cyclic.reach);
    const upright = sum<Dimension>(rows[0].brow, cyclic.ahead);
    const crown = sum<Dimension>(ground, cyclic.height);
    bar(
      `${side}-cyclic-grip`,
      cyclic.radius,
      { x: bend, y: crown, z: upright },
      { x: bend, y: difference<Dimension>(crown, cyclic.grip), z: upright },
    );
    sites.push({
      id: `${side}CyclicGrip`,
      symmetry: "round",
      at: {
        part: `${side}-cyclic-grip`,
        axes: "model",
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
      },
      aperture: scaled<never>(2, cyclic.radius),
      length: cyclic.grip,
    });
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
      // Each foot goes as far as its share of the tail blades' whole turn.
      reverse: { operator: "/" as const, left: scaled<never>(pedals.travel, build.tailRotor.right), right: build.tailRotor.left },
      carries: SIDES.map(({ side }) => `${side}-seat-${foot}-pedal`),
      rides: null,
    });

  // ---- the cyclic: one stick between the seats with a bar across it
  const post = {
    x: 0,
    y: ground,
    z: sum<Dimension>(rows[0].brow, cyclic.ahead),
  };
  const crown = sum<Dimension>(ground, cyclic.height);
  bar("cyclic", cyclic.radius, post, { ...post, y: crown });
  bar(
    "cyclic-bar",
    cyclic.radius,
    { ...post, x: scaled<never>(-1, cyclic.reach), y: crown },
    { ...post, x: cyclic.reach, y: crown },
  );
  joints.push(
    {
      id: "cyclicPitch",
      kind: "hinge",
      at: {
        part: null,
        offset: post,
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: cyclic.pitch,
      reverse: cyclic.pitch,
      carries: ["cyclic"],
      rides: null,
    },
    {
      id: "cyclicRoll",
      kind: "hinge",
      at: {
        part: null,
        offset: { ...post, y: crown },
        facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
      },
      travel: cyclic.roll,
      reverse: cyclic.roll,
      carries: ["cyclic-bar", "left-cyclic-grip", "right-cyclic-grip"],
      rides: "cyclicPitch",
    },
  );
  box(
    "console",
    [build.console.width, build.console.height, build.console.depth],
    {
      y: sum<Dimension>(props.floor, build.console.base),
      z: sum<Dimension>(rows[0].brow, build.console.ahead),
    },
    { y: "min", z: "min" },
    { color: colors.controls },
  );
  /** What both sides show: a wall, its doors and their panes with round corners. */
  const drawings = (): Drawing[] => {
    const cut = (
      depth: number,
      outer: Ring,
      ...holes: Ring[]
    ): Drawing["form"] =>
      outlineForm<Dimension>(
        outer,
        depth,
        [
          [0, 1],
          [1, 1],
        ],
        holes,
      );
    const wall = cut(
      skin,
      frame(back, shoulder, props.floor, roof, 0),
      ...rows.map(({ end, hinge }) => roundedRectangle(...within(end, hinge, low, high, 0), ROUND.door)),
    );
    const doors = rows.map(({ id, end, hinge }) => {
      const pane = roundedRectangle(
        ...within(end, hinge, waist, high, door.rail),
        ROUND.pane,
      );
      return {
        id,
        door: cut(
          skin,
          roundedRectangle(
            ...within(end, hinge, low, high, door.play),
            ROUND.door,
          ),
          pane,
        ),
        pane: cut(glass, pane),
      };
    });
    return [
      { part: "nose-shell", form: shell(ribs, waistOf, false, skin) },
      { part: "windshield", form: shell(ribs, waistOf, true, glass) },
      ...SIDES.flatMap(({ side }): Drawing[] => [
        { part: `cabin-${side}`, form: wall },
        ...doors.flatMap(({ id, door: leaf, pane }) => [
          { part: `${side}-${id}-door`, form: leaf },
          { part: `${side}-${id}-door-window`, form: pane },
        ]),
      ]),
    ];
  };
  return {
    parts,
    drawings,
    fits: [
      {
        parts: ["cyclic", "cyclic-bar", "left-cyclic-grip", "right-cyclic-grip"],
        depth: cyclic.radius,
      },
    ],
    connections,
    joints,
    couplings: [
      stroked<Dimension>("leftCollective", "rightCollective"),
      stroked<Dimension>("rightPedal", "leftPedal"),
    ],
    sites,
  };
}
