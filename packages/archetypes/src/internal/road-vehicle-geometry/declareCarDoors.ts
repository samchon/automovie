import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { CarDimension } from "./CarDimension";
import type { ICarDoorFitting } from "./ICarDoorFitting";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { cutCarRearDoor } from "./cutCarRearDoor";
import { declareCarDoorLatch } from "./declareCarDoorLatch";
import { declareCarDoorMirror } from "./declareCarDoorMirror";
import { declareCarPanel } from "./declareCarPanel";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const AFT = { x: 0, y: 0, z: -1 };

/**
 * The hinged doors with their handles and sliding windows, and a load room's sliding
 * door on its kerb side.
 */
export function declareCarDoors(l: ICarLayout, cockpit: boolean): ICarGroup {
  const groups: ICarGroup[] = [
    ...doors(l).map((door) => hinged(l, door, cockpit)),
    ...(l.body.sliding ? [sliding(l)] : []),
  ];
  return {
    parts: groups.flatMap((group) => group.parts),
    fits: groups.flatMap((group) => group.fits ?? []),
    connections: groups.flatMap((group) => group.connections ?? []),
    joints: groups.flatMap((group) => group.joints ?? []),
    sites: groups.flatMap((group) => group.sites ?? []),
  };
}

/** A hinged door between the station of its hinge and its rear edge. */
interface IDoor {
  role: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;

  /** Whether its edges stand upright; one over the wheel is cut there. */
  square: boolean;

  /** The hinge's station. */
  hinge: Bind<IAutoMovieModelAnchor>;

  /** The leaf's rear edge, ahead of the opening's by the shut line. */
  end: Bind<IAutoMovieModelAnchor>;

  /** The leaf's length from its hinge to its rear edge. */
  span: Bind<number>;
}

/** The front pair and, beside a second row, the rear pair. */
function doors(l: ICarLayout): IDoor[] {
  const { at, z } = l;
  const { gap } = l.build.door;
  const single: boolean = l.body.rows === 1;
  // The inner corner of a leaf's rear edge swings past the edge at first, into the shut line.
  const front = {
    square: true,
    hinge: at.hinge,
    end: shiftCarAnchor(single ? at.doorEnd : at.pillar, { z: gap }),
    span: difference(z.hinge, sum(single ? z.doorEnd : z.pillar, gap)),
  };
  const rear = {
    square: !l.body.passes,
    hinge: at.pillar,
    end: shiftCarAnchor(at.doorEnd, { z: gap }),
    span: difference(z.pillar, sum(z.doorEnd, gap)),
  };
  return [
    { role: "driver", name: "driver", sign: l.side, ...front },
    { role: "passenger", name: "passenger", sign: l.side > 0 ? -1 : 1, ...front },
    ...(single
      ? []
      : ([
          { role: "rearLeft", name: "rear-left", sign: 1, ...rear },
          { role: "rearRight", name: "rear-right", sign: -1, ...rear },
        ] as const)),
  ];
}

function hinged(
  l: ICarLayout,
  { role, name, sign, square, hinge, end, span }: IDoor,
  cockpit: boolean,
): ICarGroup {
  const { half, floor, belt, top } = l;
  const { windowHeight } = l.d;
  const { panel, pocket, gap, rebate } = l.build.door;
  // The leaf is an outer sheet and a frame, whose hole is the handle's pocket, on an inner
  // sheet that closes it and has the glass in its middle.
  const core = panel - pocket.depth;
  const x = scaled(sign, difference(half, panel - core / 2));
  const inside = scaled(sign, difference(half, l.build.pillar.inset));
  const out = { x: sign, y: 0, z: 0 };
  const across = { x: 0, y: 0, z: sign };
  const leaf: string = `door-${name}`;
  const skin: string = `door-skin-${name}`;
  const frame: string = `door-frame-${name}`;
  const handle: string = `door-handle-${name}`;
  const glass: string = `window-${name}`;
  // The leaf's height above the floor.
  const height = difference(belt, floor);
  const reach: Bind<number> = scaled(0.5, l.build.handle.length);
  // The rod runs across its pocket, from end to end, and touches the plane of the side.
  const grip = {
    x: scaled(sign, difference(half, l.build.door.rod)),
    y: difference(height, l.build.handle.drop),
  };
  const ends = {
    fore: sum(l.build.handle.aft, reach),
    aft: difference(l.build.handle.aft, reach),
  };
  const { parts, connections } = declareBoxes<CarDimension>([
    ...(square
      ? [
          {
            id: leaf,
            size: [core, height, difference(span, rebate)] as const,
            on: shiftCarAnchor(hinge, { x }),
            by: { y: "min", z: "max" } as const,
            ...l.looks.door,
          },
        ]
      : []),
    {
      id: glass,
      size: [l.build.door.glass, windowHeight, difference(span, 2 * l.build.door.inset)],
      on: shiftCarAnchor(hinge, { x, y: height, z: -l.build.door.inset }),
      by: { y: "min", z: "max" },
      ...l.looks.glass,
    },
  ]);
  // The lower corner of a leaf over the wheel gives way to the arch.
  const cut: Bind<IAutoMovieModelElement>[] = square
    ? []
    : [
        {
          id: leaf,
          shape: {
            type: "convex",
            points: [-0.5, 0.5].flatMap((share) => {
              const face = sum(x, share * core);
              const { foot, head } = cutCarRearDoor(l, face, gap + rebate);
              return [
                shiftCarAnchor(hinge, { x: face }),
                shiftCarAnchor(hinge, { x: face, y: height }),
                shiftCarAnchor(end, { x: face, y: height, z: rebate }),
                head,
                foot,
              ];
            }),
          },
          ...l.looks.door,
        },
      ];
  // The outer sheet and the frame behind it, whose rear edge stands ahead of the sheet's.
  const covers = [
    { id: skin, from: l.build.door.skin, to: 0, ahead: 0 },
    { id: frame, from: pocket.depth, to: l.build.door.skin, ahead: rebate },
  ].map(({ id, from, to, ahead }) => {
    const { foot, head } = cutCarRearDoor(l, 0, gap + ahead);
    return declareCarPanel({
      id,
      sign,
      inside: difference(half, from),
      thickness: from - to,
      outer: [
        hinge,
        shiftCarAnchor(hinge, { y: height }),
        shiftCarAnchor(end, { y: height, z: ahead }),
        ...(square ? [shiftCarAnchor(end, { z: ahead })] : [head, foot]),
      ],
      holes: [
        (
          [
            [ends.aft, -0.5],
            [ends.fore, -0.5],
            [ends.fore, 0.5],
            [ends.aft, 0.5],
          ] as const
        ).map(([z, share]) =>
          shiftCarAnchor(end, { y: sum(grip.y, share * pocket.height), z }),
        ),
      ],
      ...l.looks.door,
    });
  });
  // The middle pillar stands between the doors of two rows.
  const pillar: boolean =
    l.body.rows === 2 && (role === "driver" || role === "passenger");
  const lie = { facing: { out: UP, along: across } } as const;
  // Every door has an inside latch, and a front door an outside mirror.
  const fittings: readonly ICarDoorFitting[] = cockpit
    ? [
        declareCarDoorLatch({ l, role, name, sign, end, height }),
        ...(role === "driver" || role === "passenger"
          ? [declareCarDoorMirror({ l, role, name, sign, hinge, height })]
          : []),
      ]
    : [];
  return {
    parts: [
      ...parts,
      ...cut,
      ...covers.map(({ part }) => part),
      ...fittings.flatMap((fitting) => fitting.parts),
      ...declareBars<CarDimension>([
        {
          id: handle,
          radius: l.build.door.rod,
          from: shiftCarAnchor(end, { ...grip, z: ends.fore }),
          to: shiftCarAnchor(end, { ...grip, z: ends.aft }),
          ...l.looks.metal,
        },
        ...(pillar
          ? [
              {
                id: `pillar-mid-${name}`,
                radius: l.build.pillar.radius,
                from: shiftCarAnchor(end, { x: inside, y: height }),
                to: shiftCarAnchor(end, {
                  x: inside,
                  y: difference(difference(top, l.build.sheet.roof), floor),
                }),
                ...l.looks.body,
              },
            ]
          : []),
      ]),
    ],
    fits: fittings.flatMap((fitting) => fitting.fits ?? []),
    connections: [
      ...connections,
      ...covers.map(({ connection }) => connection),
      ...fittings.flatMap((fitting) => fitting.connections),
    ],
    joints: [
      ...fittings.flatMap((fitting) => fitting.joints),
      {
        // On the leaf's outer edge, so that a leaf flush with the side swings off the wing.
        id: `${role}Door`,
        kind: "hinge",
        at: {
          ...shiftCarAnchor(hinge, { x: scaled(sign, half), y: scaled(0.5, height) }),
          facing: { out: { x: 0, y: -sign, z: 0 }, along: AFT },
        },
        carries: [
          leaf,
          frame,
          skin,
          handle,
          ...fittings.flatMap((fitting) => fitting.fixed),
        ],
        rides: null,
        travel: l.d.doorSwing,
      },
      {
        // The glass slides down into the door, one over the wheel as far as the
        // arch leaves it room.
        id: `${role}Window`,
        kind: "slider",
        at: {
          part: glass,
          align: { y: "max" },
          facing: { out, along: DOWN },
        },
        carries: [glass],
        rides: `${role}Door`,
        travel: square ? windowHeight : l.d.rearWindowTravel,
      },
    ],
    sites: [
      ...fittings.flatMap((fitting) => fitting.sites),
      {
        id: `${role}DoorGrip`,
        symmetry: "none",
        at: { part: handle, axes: "model", facing: { out, along: AHEAD } },
        aperture: 2 * l.build.door.rod,
        length: l.build.handle.length,
      },
      {
        id: `${role}Aperture`,
        at: {
          part: leaf,
          align: { x: "center", y: "min", z: "center" },
          // The middle of the outer sheet, which goes further back than the leaf inside it.
          offset: { z: -0.5 * rebate },
          ...lie,
        },
        width: span,
        height: sum(height, windowHeight),
      },
      ...(role === "rearLeft" || role === "rearRight" ? [sill(l, role, sign)] : []),
      {
        // The opening's threshold rides the glass's top edge.
        id: `${role}WindowMouth`,
        at: { part: glass, align: { y: "max" }, ...lie },
        width: difference(span, 2 * l.build.door.inset),
        height: windowHeight,
      },
    ],
  };
}

/**
 * The strip of floor inside a rear door's opening, from its rear edge or the wheel arch
 * to the hinge.
 */
function sill(l: ICarLayout, role: "rearLeft" | "rearRight", sign: -1 | 1) {
  const foot = l.body.passes ? cutCarRearDoor(l, 0).foot : l.at.doorEnd;
  return {
    id: `${role}SillEdge`,
    materialPart: "floor",
    at: {
      // Half of the cut's foot and half of the hinge's: their middle.
      part: null,
      spread: { index: 1, count: 3, to: foot },
      offset: {
        x: scaled(sign, difference(l.half, 0.5 * l.build.door.panel)),
        y: scaled(0.5, l.floor),
        z: scaled(0.5, l.z.pillar),
      },
      facing: { out: UP, along: { x: 0, y: 0, z: sign } },
    },
    width: { between: [foot, l.at.pillar] },
    depth: l.build.door.panel,
  } as const;
}

/**
 * A load room's side door runs back outside its opening on a straight track, whose
 * lower face carries the leaf over the full stroke.
 */
function sliding(l: ICarLayout): ICarGroup {
  const { half, top, at } = l;
  const kerb = l.side > 0 ? -1 : 1;
  const outer = kerb > 0 ? "max" : "min";
  const inner = kerb > 0 ? "min" : "max";
  const width: Bind<number> = l.d.sideDoorWidth;
  const height: Bind<number> = l.d.sideDoorHeight;
  // Thin returns reach the leaf's inner plane.
  const { panel, stand, trim } = l.build.sliding;
  const side = scaled(kerb, half);
  // A return at the opening's front edge, or at its rear edge `width` behind.
  const jamb = (id: string, edge: "min" | "max", z: Bind<number>) => ({
    id,
    size: [stand, height, trim] as const,
    on: shiftCarAnchor(at.cab, { x: side, z }),
    by: { x: inner, y: "min", z: edge } as const,
    ...l.looks.door,
  });
  return {
    ...declareBoxes<CarDimension>([
      jamb("sliding-jamb-front", "min", 0),
      jamb("sliding-jamb-rear", "max", scaled(-1, width)),
      {
        id: "sliding-sill",
        size: [stand, panel, width],
        on: shiftCarAnchor(at.cab, { x: side }),
        by: { x: inner, y: "max", z: "max" },
        ...l.looks.door,
      },
      {
        id: "sliding-header",
        size: [
          l.build.sheet.wall,
          difference(difference(difference(top, l.build.sheet.roof), l.floor), height),
          width,
        ],
        on: shiftCarAnchor(at.cab, { x: side, y: height }),
        by: { x: outer, y: "min", z: "max" },
        ...l.looks.door,
      },
      {
        id: "sliding-track",
        size: [stand + panel, panel, scaled(2, width)],
        on: { part: "sliding-header", align: { x: outer, y: "min", z: "max" } },
        by: { x: inner, y: "min", z: "max" },
        ...l.looks.door,
      },
      {
        id: "door-sliding",
        size: [panel, height, width],
        on: { part: "sliding-sill", align: { x: outer, y: "max", z: "max" } },
        by: { x: inner, y: "min", z: "max" },
        ...l.looks.door,
      },
    ]),
    joints: [
      {
        id: "slidingDoor",
        kind: "slider",
        at: {
          part: "door-sliding",
          facing: { out: { x: kerb, y: 0, z: 0 }, along: AFT },
        },
        carries: ["door-sliding"],
        rides: null,
        travel: width,
      },
    ],
    sites: [
      {
        id: "slidingAperture",
        at: {
          ...shiftCarAnchor(at.cab, { x: side, z: scaled(-0.5, width) }),
          facing: { out: UP, along: { x: 0, y: 0, z: -kerb } },
        },
        width,
        height,
      },
    ],
  };
}
