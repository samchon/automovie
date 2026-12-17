import { boxBetween } from "../vehicle-structures/boxBetween";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { mirrored } from "../vehicle-structures/mirrored";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_HUB_PROJECTION } from "./CAR_RECIPE_HUB_PROJECTION";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const AFT = { x: 0, y: 0, z: -1 };

/** A door leaf's thickness, metres. */
const PANEL: number = 0.04;

/** A hinged door between the station of its hinge and its rear edge. */
interface IDoor {
  role: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;
  hinge: number;
  end: number;
}

/**
 * The hinged doors with their handles and sliding windows, and a van's sliding
 * door on its kerb side.
 */
export function declareCarDoors(l: ICarLayout): ICarGroup {
  const groups: ICarGroup[] = [
    ...doors(l).map((door) => hinged(l, door)),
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
  const front = {
    hinge: l.door,
    // The cab partition takes the place of the last row's rear jamb.
    end: l.kind === "van" ? l.pillar + CAR_RECIPE_PARTITION : l.pillar,
  };
  const rear = {
    hinge: l.pillar,
    end: l.kind === "pickup" ? l.back + CAR_RECIPE_PARTITION : l.back,
  };
  return [
    { role: "driver", name: "driver", sign: l.side, ...front },
    {
      role: "passenger",
      name: "passenger",
      sign: l.side > 0 ? -1 : 1,
      ...front,
    },
    ...(l.kind === "van"
      ? []
      : ([
          { role: "rearLeft", name: "rear-left", sign: 1, ...rear },
          { role: "rearRight", name: "rear-right", sign: -1, ...rear },
        ] as const)),
  ];
}

function hinged(l: ICarLayout, { role, name, sign, hinge, end }: IDoor): ICarGroup {
  const x: number = sign * l.half;
  const middle: number = (hinge + end) / 2;
  const out = { x: sign, y: 0, z: 0 };
  const across = { x: 0, y: 0, z: sign };
  const leaf: string = `door-${name}`;
  const handle: string = `door-handle-${name}`;
  const glass: string = `window-${name}`;
  const grip = {
    x: x + sign * 0.03,
    y: l.belt - CAR_RECIPE_HANDLE.drop,
    z: end + CAR_RECIPE_HANDLE.aft,
  };
  const reach: number = CAR_RECIPE_HANDLE.length / 2;
  const jamb = { x: sign * (l.half - 0.03), z: end };
  const { parts, connections } = declareBoxes([
    boxBetween(
      leaf,
      [x - PANEL / 2, x + PANEL / 2],
      [l.floor, l.belt],
      [end, hinge],
      CAR_LOOKS.door,
    ),
    boxBetween(
      glass,
      [x - 0.005, x + 0.005],
      [l.belt, l.window],
      [end + 0.03, hinge - 0.03],
      CAR_LOOKS.glass,
    ),
  ]);
  return {
    parts: [
      ...parts,
      ...declareBars([
        {
          id: handle,
          radius: 0.01,
          from: { part: null, offset: { ...grip, z: grip.z + reach } },
          to: { part: null, offset: { ...grip, z: grip.z - reach } },
          ...CAR_LOOKS.metal,
        },
        // The middle pillar stands at a front door's rear edge.
        ...(l.kind !== "van" && (role === "driver" || role === "passenger")
          ? [
              {
                id: `pillar-mid-${name}`,
                radius: 0.03,
                from: { part: null, offset: { ...jamb, y: l.belt } },
                to: { part: null, offset: { ...jamb, y: l.top - 0.04 } },
                ...CAR_LOOKS.body,
              },
            ]
          : []),
      ]),
    ],
    connections,
    joints: [
      {
        id: `${role}Door`,
        kind: "hinge",
        at: {
          part: leaf,
          align: { z: "max" },
          facing: { out: { x: 0, y: -sign, z: 0 }, along: AFT },
        },
        carries: [leaf, handle],
        rides: null,
        travel: l.d.doorSwing,
      },
      {
        // The glass slides down into the door.
        id: `${role}Window`,
        kind: "slider",
        at: { part: glass, align: { y: "max" }, facing: { out, along: DOWN } },
        carries: [glass],
        rides: `${role}Door`,
        travel: l.window - l.belt,
      },
    ],
    sites: [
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
          part: null,
          offset: { x, y: l.floor, z: middle },
          facing: { out: UP, along: across },
        },
        width: hinge - end,
        height: l.window - l.floor,
      },
      ...(role === "rearLeft" || role === "rearRight"
        ? [
            {
              id: `${role}Sill`,
              kind: "surface",
              materialPart: "floor",
              at: {
                part: null,
                offset: {
                  x: x - (sign * PANEL) / 2,
                  y: l.floor,
                  z: middle,
                },
                facing: { out: UP, along: across },
              },
              width: hinge - end,
              depth: PANEL,
            } as const,
          ]
        : []),
      {
        // The opening's threshold rides the glass's top edge.
        id: `${role}WindowOpening`,
        kind: "aperture",
        at: {
          part: glass,
          align: { y: "max" },
          facing: { out: UP, along: across },
        },
        width: hinge - end - 0.06,
        height: l.window - l.belt,
      },
    ],
  };
}

/**
 * The van's side door runs back outside its opening on a straight track, whose
 * lower face carries the leaf over the full stroke.
 */
function sliding(l: ICarLayout): ICarGroup {
  const kerb = l.side > 0 ? -1 : 1;
  const width: number = l.d.sideDoorWidth;
  const height: number = l.d.sideDoorHeight;
  // An estimated 10 mm running clearance past the rear hub.
  const outside: number = l.half + CAR_RECIPE_HUB_PROJECTION + 0.01;
  const head: number = l.floor + height;
  const end: number = l.pillar - width;
  // Thin returns reach the leaf's inner plane and stay ahead of the rear tyre.
  const trim: number = 0.01;
  const upright = [l.floor, head] as const;
  const opening = [end, l.pillar] as const;
  return {
    ...declareBoxes([
      boxBetween(
        "sliding-jamb-front",
        mirrored(kerb, l.half, outside),
        upright,
        [l.pillar, l.pillar + trim],
        CAR_LOOKS.door,
      ),
      boxBetween(
        "sliding-jamb-rear",
        mirrored(kerb, l.half, outside),
        upright,
        [end - trim, end],
        CAR_LOOKS.door,
      ),
      boxBetween(
        "sliding-sill",
        mirrored(kerb, l.half, outside),
        [l.floor - PANEL, l.floor],
        opening,
        CAR_LOOKS.door,
      ),
      boxBetween(
        "sliding-header",
        mirrored(kerb, l.half - CAR_RECIPE_VAN_WALL, l.half),
        [head, l.top],
        opening,
        CAR_LOOKS.door,
      ),
      boxBetween(
        "sliding-track",
        mirrored(kerb, l.half, outside + PANEL),
        [head, head + PANEL],
        [end - width, l.pillar],
        CAR_LOOKS.door,
      ),
      boxBetween(
        "door-sliding",
        mirrored(kerb, outside, outside + PANEL),
        upright,
        opening,
        CAR_LOOKS.door,
      ),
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
          part: null,
          offset: {
            x: kerb * l.half,
            y: l.floor,
            z: l.pillar - width / 2,
          },
          facing: { out: UP, along: { x: 0, y: 0, z: -kerb } },
        },
        width,
        height,
      },
    ],
  };
}
