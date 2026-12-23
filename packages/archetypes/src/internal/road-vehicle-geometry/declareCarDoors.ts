import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";
import type { CarDimension } from "./CarDimension";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { ICarDoorFitting } from "./ICarDoorFitting";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { cutCarRearDoor } from "./declareCarArches";
import { declareCarDoorLatch } from "./declareCarDoorLatch";
import { declareCarDoorMirror } from "./declareCarDoorMirror";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const AFT = { x: 0, y: 0, z: -1 };

/** A door leaf's thickness, metres. */
const PANEL = 0.04;

/** The glass's inset from the leaf's edges, metres. */
const INSET = 0.03;

/** The sliding leaf's stand-off from the body's side, clear of its wall, metres. */
const STAND = 0.04;

/** A hinged door between the station of its hinge and its rear edge. */
interface IDoor {
  role: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;

  /** A front door, whose edges stand upright; a rear one's passes the wheel. */
  front: boolean;

  /** The hinge's station. */
  hinge: Bind<IAutoMovieModelAnchor>;

  /** The rear edge's station. */
  end: Bind<IAutoMovieModelAnchor>;

  /** The leaf's length from its hinge to its rear edge. */
  span: Bind<number>;
}

/**
 * The hinged doors with their handles and sliding windows, and a van's sliding
 * door on its kerb side.
 */
export function declareCarDoors(l: ICarLayout, cockpit: boolean): ICarGroup {
  const groups: ICarGroup[] = [
    ...doors(l).map((door) => hinged(l, door, cockpit)),
    ...(l.kind === "van" ? [sliding(l)] : []),
  ];
  return {
    parts: groups.flatMap((group) => group.parts),
    connections: groups.flatMap((group) => group.connections ?? []),
    joints: groups.flatMap((group) => group.joints ?? []),
    sites: groups.flatMap((group) => group.sites ?? []),
  };
}

/** The front pair and, except on a van, the rear pair. */
function doors(l: ICarLayout): IDoor[] {
  const { at, z } = l;
  const van: boolean = l.kind === "van";
  const front = {
    front: true,
    hinge: at.hinge,
    end: van ? at.doorEnd : at.pillar,
    span: difference(z.hinge, van ? z.doorEnd : z.pillar),
  };
  const rear = {
    front: false,
    hinge: at.pillar,
    end: at.doorEnd,
    span: difference(z.pillar, z.doorEnd),
  };
  return [
    { role: "driver", name: "driver", sign: l.side, ...front },
    { role: "passenger", name: "passenger", sign: l.side > 0 ? -1 : 1, ...front },
    ...(van
      ? []
      : ([
          { role: "rearLeft", name: "rear-left", sign: 1, ...rear },
          { role: "rearRight", name: "rear-right", sign: -1, ...rear },
        ] as const)),
  ];
}

function hinged(
  l: ICarLayout,
  { role, name, sign, front, hinge, end, span }: IDoor,
  cockpit: boolean,
): ICarGroup {
  const { half, floor, belt, top } = l;
  const { windowHeight } = l.d;
  const x = scaled(sign, half);
  // The handle and the pillar stand 0.03 m in from the body's side.
  const inside = scaled(sign, difference(half, 0.03));
  const out = { x: sign, y: 0, z: 0 };
  const across = { x: 0, y: 0, z: sign };
  const leaf: string = `door-${name}`;
  const handle: string = `door-handle-${name}`;
  const glass: string = `window-${name}`;
  // The leaf's height above the floor.
  const height = difference(belt, floor);
  const reach: Bind<number> = scaled(0.5, CAR_RECIPE_HANDLE.length);
  const grip = {
    x: scaled(sign, sum(half, 0.03)),
    y: difference(height, CAR_RECIPE_HANDLE.drop),
  };
  const { parts, connections } = declareBoxes<CarDimension>([
    ...(front
      ? [
          {
            id: leaf,
            size: [PANEL, height, span] as const,
            on: shiftCarAnchor(hinge, { x }),
            by: { y: "min", z: "max" } as const,
            ...CAR_LOOKS.door,
          },
        ]
      : []),
    {
      id: glass,
      size: [0.01, windowHeight, difference(span, 2 * INSET)],
      on: shiftCarAnchor(hinge, { x, y: height, z: -INSET }),
      by: { y: "min", z: "max" },
      ...CAR_LOOKS.glass,
    },
  ]);
  // The rear leaf's lower corner gives way to the wheel arch.
  const cut: Bind<IAutoMovieModelElement>[] = front
    ? []
    : [
        {
          id: leaf,
          shape: {
            type: "convex",
            points: [-0.5, 0.5].flatMap((share) => {
              const face = sum(x, share * PANEL);
              const { foot, head } = cutCarRearDoor(l, face);
              return [
                shiftCarAnchor(hinge, { x: face }),
                shiftCarAnchor(hinge, { x: face, y: height }),
                shiftCarAnchor(end, { x: face, y: height }),
                head,
                foot,
              ];
            }),
          },
          ...CAR_LOOKS.door,
        },
      ];
  // The middle pillar stands at a front door's rear edge.
  const pillar: boolean = l.kind !== "van" && front;
  const lie = { facing: { out: UP, along: across } } as const;
  // Every door has an inside latch, and a front door an outside mirror.
  const fittings: readonly ICarDoorFitting[] = cockpit
    ? [
        declareCarDoorLatch({
          role,
          name,
          sign,
          end,
          half,
          height,
          pull: l.d.latchPull,
        }),
        ...(role === "driver" || role === "passenger"
          ? [declareCarDoorMirror({ role, name, sign, hinge, half, height })]
          : []),
      ]
    : [];
  return {
    parts: [
      ...parts,
      ...cut,
      ...fittings.flatMap((fitting) => fitting.parts),
      ...declareBars<CarDimension>([
        {
          id: handle,
          radius: 0.01,
          from: shiftCarAnchor(end, { ...grip, z: sum(CAR_RECIPE_HANDLE.aft, reach) }),
          to: shiftCarAnchor(end, {
            ...grip,
            z: difference(CAR_RECIPE_HANDLE.aft, reach),
          }),
          ...CAR_LOOKS.metal,
        },
        ...(pillar
          ? [
              {
                id: `pillar-mid-${name}`,
                radius: 0.03,
                from: shiftCarAnchor(end, { x: inside, y: height }),
                to: shiftCarAnchor(end, {
                  x: inside,
                  y: difference(difference(top, CAR_SHEETS.roof), floor),
                }),
                ...CAR_LOOKS.body,
              },
            ]
          : []),
      ]),
    ],
    connections: [
      ...connections,
      ...fittings.flatMap((fitting) => fitting.connections),
    ],
    joints: [
      ...fittings.flatMap((fitting) => fitting.joints),
      {
        id: `${role}Door`,
        kind: "hinge",
        at: {
          part: leaf,
          align: { x: "center", y: "center", z: "max" },
          facing: { out: { x: 0, y: -sign, z: 0 }, along: AFT },
        },
        carries: [
          leaf,
          handle,
          ...fittings.flatMap((fitting) => fitting.fixed),
        ],
        rides: null,
        travel: l.d.doorSwing,
      },
      {
        // The glass slides down into the door, a rear one as far as the wheel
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
        travel: front ? windowHeight : l.d.rearWindowTravel,
      },
    ],
    sites: [
      ...fittings.flatMap((fitting) => fitting.sites),
      {
        id: `${role}DoorHandle`,
        kind: "handle",
        symmetry: "none",
        at: { part: handle, axes: "model", facing: { out, along: AHEAD } },
        grip: "hook",
        aperture: 0.02,
        length: CAR_RECIPE_HANDLE.length,
      },
      {
        id: `${role}Aperture`,
        kind: "aperture",
        at: {
          part: leaf,
          align: { x: "center", y: "min", z: "center" },
          ...lie,
        },
        width: span,
        height: sum(height, windowHeight),
      },
      ...(role === "rearLeft" || role === "rearRight" ? [sill(l, role, sign)] : []),
      {
        // The opening's threshold rides the glass's top edge.
        id: `${role}WindowOpening`,
        kind: "aperture",
        at: { part: glass, align: { y: "max" }, ...lie },
        width: difference(span, 2 * INSET),
        height: windowHeight,
      },
    ],
  };
}

/**
 * The strip of floor inside a rear door's opening, from the wheel arch to the
 * hinge.
 */
function sill(l: ICarLayout, role: "rearLeft" | "rearRight", sign: -1 | 1) {
  const { foot } = cutCarRearDoor(l, 0);
  return {
    id: `${role}Sill`,
    kind: "surface",
    materialPart: "floor",
    at: {
      // Half of the cut's foot and half of the hinge's: their middle.
      part: null,
      spread: { index: 1, count: 3, to: foot },
      offset: {
        x: scaled(sign, difference(l.half, 0.5 * PANEL)),
        y: scaled(0.5, l.floor),
        z: scaled(0.5, l.z.pillar),
      },
      facing: { out: UP, along: { x: 0, y: 0, z: sign } },
    },
    width: { between: [foot, l.at.pillar] },
    depth: PANEL,
  } as const;
}

/**
 * The van's side door runs back outside its opening on a straight track, whose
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
  const trim = 0.01;
  const side = scaled(kerb, half);
  // A return at the opening's front edge, or at its rear edge `width` behind.
  const jamb = (id: string, edge: "min" | "max", z: Bind<number>) => ({
    id,
    size: [STAND, height, trim] as const,
    on: shiftCarAnchor(at.pillar, { x: side, z }),
    by: { x: inner, y: "min", z: edge } as const,
    ...CAR_LOOKS.door,
  });
  return {
    ...declareBoxes<CarDimension>([
      jamb("sliding-jamb-front", "min", 0),
      jamb("sliding-jamb-rear", "max", scaled(-1, width)),
      {
        id: "sliding-sill",
        size: [STAND, PANEL, width],
        on: shiftCarAnchor(at.pillar, { x: side }),
        by: { x: inner, y: "max", z: "max" },
        ...CAR_LOOKS.door,
      },
      {
        id: "sliding-header",
        size: [
          CAR_RECIPE_VAN_WALL,
          difference(difference(difference(top, CAR_SHEETS.roof), l.floor), height),
          width,
        ],
        on: shiftCarAnchor(at.pillar, { x: side, y: height }),
        by: { x: outer, y: "min", z: "max" },
        ...CAR_LOOKS.door,
      },
      {
        id: "sliding-track",
        size: [STAND + PANEL, PANEL, scaled(2, width)],
        on: { part: "sliding-header", align: { x: outer, y: "min", z: "max" } },
        by: { x: inner, y: "min", z: "max" },
        ...CAR_LOOKS.door,
      },
      {
        id: "door-sliding",
        size: [PANEL, height, width],
        on: { part: "sliding-sill", align: { x: outer, y: "max", z: "max" } },
        by: { x: inner, y: "min", z: "max" },
        ...CAR_LOOKS.door,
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
        grip: "hook",
        travel: width,
      },
    ],
    sites: [
      {
        id: "slidingAperture",
        kind: "aperture",
        at: {
          ...shiftCarAnchor(at.pillar, { x: side, z: scaled(-0.5, width) }),
          facing: { out: UP, along: { x: 0, y: 0, z: -kerb } },
        },
        width,
        height,
      },
    ],
  };
}
