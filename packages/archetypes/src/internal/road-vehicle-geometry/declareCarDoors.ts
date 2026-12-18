import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_HUB_PROJECTION } from "./CAR_RECIPE_HUB_PROJECTION";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { declareCarWall } from "./declareCarWall";
import { shiftCarAnchor } from "./shiftCarAnchor";

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const AFT = { x: 0, y: 0, z: -1 };

/** A door leaf's thickness, metres. */
const PANEL: number = 0.04;

/** The glass's inset from the leaf's edges, metres. */
const INSET: number = 0.03;

/** A hinged door between the station of its hinge and its rear edge. */
interface IDoor {
  role: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;

  /** The hinge's station. */
  hinge: IAutoMovieModelAnchor;

  /** The rear edge's station. */
  end: IAutoMovieModelAnchor;

  /**
   * The leaf's depth when it follows from the doors before it, else absent and
   * the stations give it. A rear door's follows the front door beside it.
   */
  span?: number;

  /** The front leaf the door lies behind, if it does. */
  behind?: string;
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
  const { at } = l;
  const van: boolean = l.kind === "van";
  const front = {
    hinge: at.hinge,
    // The cab partition takes the place of the last row's rear jamb.
    end: van ? shiftCarAnchor(at.pillar, { z: CAR_RECIPE_PARTITION }) : at.pillar,
    ...(van ? {} : { span: CAR_RECIPE_DOOR_SPAN }),
  };
  const rear = {
    hinge: at.pillar,
    end:
      l.kind === "pickup"
        ? shiftCarAnchor(at.back, { z: CAR_RECIPE_PARTITION })
        : at.back,
    ...(l.kind === "pickup"
      ? {}
      : { span: CAR_RECIPE_REAR_DOOR - CAR_RECIPE_DOOR_SPAN }),
  };
  const leaf = (sign: -1 | 1): string =>
    sign === l.side ? "door-driver" : "door-passenger";
  return [
    { role: "driver", name: "driver", sign: l.side, ...front },
    {
      role: "passenger",
      name: "passenger",
      sign: l.side > 0 ? -1 : 1,
      ...front,
    },
    ...(van
      ? []
      : ([
          {
            role: "rearLeft",
            name: "rear-left",
            sign: 1,
            behind: leaf(1),
            ...rear,
          },
          {
            role: "rearRight",
            name: "rear-right",
            sign: -1,
            behind: leaf(-1),
            ...rear,
          },
        ] as const)),
  ];
}

function hinged(
  l: ICarLayout,
  { role, name, sign, hinge, end, span, behind }: IDoor,
): ICarGroup {
  const { half, floor, belt, top } = l;
  const x: number = sumArchetypeTerms([sign, half]);
  const out = { x: sign, y: 0, z: 0 };
  const across = { x: 0, y: 0, z: sign };
  const leaf: string = `door-${name}`;
  const handle: string = `door-handle-${name}`;
  const glass: string = `window-${name}`;
  // The leaf's height above the floor, and the middle of it.
  const height: number = sumArchetypeTerms([1, belt], [-1, floor]);
  // A leaf the stations span is a bar from its rear edge to its hinge, whose
  // section stands upright; a leaf of a given depth is a box on its neighbour.
  const bar: boolean = span === undefined;
  const reach: number = CAR_RECIPE_HANDLE.length / 2;
  const grip = {
    x: sumArchetypeTerms([1, x], [sign * 0.03]),
    y: sumArchetypeTerms([1, belt], [-CAR_RECIPE_HANDLE.drop], [-1, floor]),
    z: CAR_RECIPE_HANDLE.aft,
  };
  const pane = {
    y: sumArchetypeTerms([1, height], [CAR_RECIPE_WINDOW / 2]),
  };
  const halfway: number = sumArchetypeTerms([0.5, height]);
  const { parts, connections } = declareBoxes(
    span === undefined
      ? []
      : [
          {
            id: leaf,
            size: [PANEL, height, span],
            on:
              behind === undefined
                ? shiftCarAnchor(hinge, { x })
                : { part: behind, align: { y: "min", z: "min" } },
            by: { y: "min", z: "max" },
            ...CAR_LOOKS.door,
          },
          {
            id: glass,
            size: [
              0.01,
              CAR_RECIPE_WINDOW,
              sumArchetypeTerms([1, span], [-2 * INSET]),
            ],
            on: {
              part: leaf,
              align: { y: "max", z: "max" },
              offset: { z: -INSET },
            },
            by: { y: "min", z: "max" },
            ...CAR_LOOKS.glass,
          },
        ],
  );
  const slab: IAutoMovieModelElement[] = bar
    ? [
        declareCarWall({
          id: leaf,
          width: PANEL,
          height,
          from: shiftCarAnchor(end, { x, y: halfway }),
          to: shiftCarAnchor(hinge, { x, y: halfway }),
          ...CAR_LOOKS.door,
        }),
        declareCarWall({
          id: glass,
          width: 0.01,
          height: CAR_RECIPE_WINDOW,
          from: shiftCarAnchor(end, { x, ...pane, z: INSET }),
          to: shiftCarAnchor(hinge, { x, ...pane, z: -INSET }),
          ...CAR_LOOKS.glass,
        }),
      ]
    : [];
  // The middle pillar stands at a front door's rear edge.
  const pillar = l.kind !== "van" && (role === "driver" || role === "passenger");
  // Frames read in the model's axes, for a bar lies turned in its own.
  const upright = { axes: "model" } as const;
  const lie = { ...upright, facing: { out: UP, along: across } } as const;
  // The leaf's foot, its middle along the door, and the glass's top edge: the
  // box's `y` or the bar's `z`, which the bar's section stands upright.
  const foot: Pick<IAutoMovieModelAnchor, "part" | "align"> = {
    part: leaf,
    align: bar ? { z: "max" } : { y: "min" },
  };
  const lid: IAutoMovieModelAnchor["align"] = bar ? { z: "min" } : { y: "max" };
  return {
    parts: [
      ...parts,
      ...slab,
      ...declareBars([
        {
          id: handle,
          radius: 0.01,
          from: shiftCarAnchor(end, {
            ...grip,
            z: sumArchetypeTerms([1, grip.z], [reach]),
          }),
          to: shiftCarAnchor(end, {
            ...grip,
            z: sumArchetypeTerms([1, grip.z], [-reach]),
          }),
          ...CAR_LOOKS.metal,
        },
        ...(pillar
          ? [
              {
                id: `pillar-mid-${name}`,
                radius: 0.03,
                from: shiftCarAnchor(end, {
                  x: sumArchetypeTerms([sign, half], [-sign * 0.03]),
                  y: height,
                }),
                to: shiftCarAnchor(end, {
                  x: sumArchetypeTerms([sign, half], [-sign * 0.03]),
                  y: sumArchetypeTerms([1, top], [-0.04], [-1, floor]),
                }),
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
          align: bar ? { y: "max" } : { z: "max" },
          ...upright,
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
        at: {
          part: glass,
          align: lid,
          ...upright,
          facing: { out, along: DOWN },
        },
        carries: [glass],
        rides: `${role}Door`,
        travel: CAR_RECIPE_WINDOW,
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
        at: { ...foot, ...lie },
        width: { between: [end, hinge] },
        height: sumArchetypeTerms([1, height], [CAR_RECIPE_WINDOW]),
      },
      ...(role === "rearLeft" || role === "rearRight"
        ? [
            {
              id: `${role}Sill`,
              kind: "surface",
              materialPart: "floor",
              at: { ...foot, offset: { x: (-sign * PANEL) / 2 }, ...lie },
              width: { between: [end, hinge] },
              depth: PANEL,
            } as const,
          ]
        : []),
      {
        // The opening's threshold rides the glass's top edge.
        id: `${role}WindowOpening`,
        kind: "aperture",
        at: { part: glass, align: lid, ...lie },
        width: {
          between: [
            shiftCarAnchor(end, { z: INSET }),
            shiftCarAnchor(hinge, { z: -INSET }),
          ],
        },
        height: CAR_RECIPE_WINDOW,
      },
    ],
  };
}

/**
 * The van's side door runs back outside its opening on a straight track, whose
 * lower face carries the leaf over the full stroke.
 */
function sliding(l: ICarLayout): ICarGroup {
  const { half, top, at } = l;
  const kerb = l.side > 0 ? -1 : 1;
  const width: number = l.d.sideDoorWidth;
  const height: number = l.d.sideDoorHeight;
  // An estimated 10 mm running clearance past the rear hub.
  const outside: number = sumArchetypeTerms(
    [1, half],
    [CAR_RECIPE_HUB_PROJECTION],
    [0.01],
  );
  // Thin returns reach the leaf's inner plane and stay ahead of the rear tyre.
  const trim: number = 0.01;
  const depth: number = sumArchetypeTerms([1, outside], [-1, half]);
  const centre: number = sumArchetypeTerms(
    [kerb / 2, half],
    [kerb / 2, outside],
  );
  // A return at the opening's front edge, or at its rear edge `width` behind.
  const jamb = (id: string, edge: "min" | "max", z: number) => ({
    id,
    size: [depth, height, trim] as const,
    on: shiftCarAnchor(at.pillar, { x: centre, z }),
    by: { y: "min", z: edge } as const,
    ...CAR_LOOKS.door,
  });
  return {
    ...declareBoxes([
      jamb("sliding-jamb-front", "min", 0),
      jamb("sliding-jamb-rear", "max", sumArchetypeTerms([-1, width])),
      {
        id: "sliding-sill",
        size: [depth, PANEL, width],
        on: shiftCarAnchor(at.pillar, { x: centre }),
        by: { y: "max", z: "max" },
        ...CAR_LOOKS.door,
      },
      {
        id: "sliding-header",
        size: [
          CAR_RECIPE_VAN_WALL,
          sumArchetypeTerms([1, top], [-1, l.floor], [-1, height]),
          width,
        ],
        on: shiftCarAnchor(at.pillar, {
          x: sumArchetypeTerms(
            [kerb, half],
            [(-kerb * CAR_RECIPE_VAN_WALL) / 2],
          ),
          y: height,
        }),
        by: { y: "min", z: "max" },
        ...CAR_LOOKS.door,
      },
      {
        id: "sliding-track",
        size: [
          sumArchetypeTerms([1, depth], [PANEL]),
          PANEL,
          sumArchetypeTerms([2, width]),
        ],
        on: shiftCarAnchor(at.pillar, {
          x: sumArchetypeTerms([1, centre], [(kerb * PANEL) / 2]),
          y: height,
        }),
        by: { y: "min", z: "max" },
        ...CAR_LOOKS.door,
      },
      {
        id: "door-sliding",
        size: [PANEL, height, width],
        on: shiftCarAnchor(at.pillar, {
          x: sumArchetypeTerms([kerb, outside], [(kerb * PANEL) / 2]),
        }),
        by: { y: "min", z: "max" },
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
          ...shiftCarAnchor(at.pillar, {
            x: sumArchetypeTerms([kerb, half]),
            z: sumArchetypeTerms([-0.5, width]),
          }),
          facing: { out: UP, along: { x: 0, y: 0, z: -kerb } },
        },
        width,
        height,
      },
    ],
  };
}
