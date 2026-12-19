import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { combine } from "../model-laws/combine";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_CARGO_DOORS } from "./CAR_RECIPE_CARGO_DOORS";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_TAILGATE } from "./CAR_RECIPE_TAILGATE";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { declareCarWall } from "./declareCarWall";
import { shiftCarAnchor } from "./shiftCarAnchor";

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AFT = { x: 0, y: 0, z: -1 };
const LEFT = { x: 1, y: 0, z: 0 };
const RIGHT = { x: -1, y: 0, z: 0 };

/** The boot's floor above the cabin floor, metres. */
const LOAD: number = 0.1;

/** What the class carries behind its cabin: a boot, a cargo body or a bed. */
export function declareCarRear(l: ICarLayout): ICarGroup {
  if (l.kind === "van") return van(l);
  return l.kind === "pickup" ? bed(l) : boot(l);
}

/**
 * A boot under a sedan's lid or behind a hatchback's tailgate. The sedan's lid
 * lies on the boot and lifts at its rear edge; the tailgate stands at the back
 * and swings up from the roof.
 */
function boot(l: ICarLayout): ICarGroup {
  const { half, floor, at } = l;
  const sedan: boolean = l.kind === "sedan";
  const lid: number = sedan ? 0.03 : 0.04;
  // The rim's height above the cabin floor.
  const rim: number = sedan
    ? combine([1, l.belt], [-1, floor])
    : combine([1, l.top], [-1, 0.04], [-1, floor]);
  const body = CAR_LOOKS.body;
  const deck = { y: LOAD } as const;
  const wallHeight: number = combine([1, rim], [-1, LOAD]);
  const inset: number = combine([1, l.d.width], [-1, 0.04]);
  const side: number = combine([1, half], [-1, 0.02]);
  const middle: number = combine([0.5, LOAD], [0.5, rim]);
  const { parts, connections } = declareBoxes([
    ...(sedan
      ? [
          {
            id: "boot-back",
            size: [l.d.width, wallHeight, 0.04],
            on: shiftCarAnchor(at.rear, deck),
            by: { y: "min", z: "min" },
            ...body,
          } as const,
        ]
      : [
          {
            id: "boot-lid",
            size: [inset, wallHeight, lid],
            on: shiftCarAnchor(at.rear, deck),
            by: { y: "min", z: "min" },
            ...body,
          } as const,
        ]),
  ]);
  const board = (
    id: string,
    width: number,
    thickness: number,
    up: number,
  ): IAutoMovieModelElement => ({
    id,
    shape: {
      type: "plate",
      width,
      thickness,
      from: shiftCarAnchor(at.rear, { y: up }),
      to: shiftCarAnchor(at.back, { y: up }),
      lies: "above",
    },
    ...body,
  });
  return {
    parts: [
      ...parts,
      board("boot", l.d.width, LOAD, 0),
      ...(
        [
          ["boot-left", 1],
          ["boot-right", -1],
        ] as const
      ).map(([id, sign]) => {
        const x: number = combine([sign, side]);
        const y: number = middle;
        return declareCarWall({
          id,
          width: 0.04,
          height: wallHeight,
          from: shiftCarAnchor(at.rear, { x, y }),
          to: shiftCarAnchor(at.back, { x, y }),
          ...body,
        });
      }),
      ...(sedan
        ? [board("boot-lid", inset, lid, rim)]
        : [
            board(
              "boot-roof",
              l.d.width,
              combine([1, l.top], [-1, floor], [-1, rim]),
              rim,
            ),
          ]),
    ],
    connections,
    joints: [
      {
        id: "boot",
        kind: "hinge",
        at: {
          part: "boot-lid",
          align: sedan ? { y: "max", z: "max" } : { y: "max" },
          facing: { out: LEFT, along: sedan ? AFT : DOWN },
        },
        carries: ["boot-lid"],
        rides: null,
        travel: l.d.bootSwing,
      },
    ],
    sites: [
      {
        // The opener stands behind the car and hooks the lid's free edge.
        id: "bootGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "boot-lid",
          align: sedan ? { z: "min" } : { y: "min", z: "min" },
          facing: { out: AFT, along: LEFT },
        },
        grip: "hook",
        aperture: lid,
        length: CAR_RECIPE_HANDLE.length,
      },
      {
        id: "load",
        kind: "surface",
        at: { part: "boot", align: { y: "max" } },
        width: combine([1, l.d.width], [-1, 0.08]),
        depth: { between: [shiftCarAnchor(at.rear, { z: 0.04 }), at.back] },
      },
    ],
  };
}

/**
 * A bulkhead behind the seats, the cargo floor, the side walls with the sliding
 * door's opening on the kerb side, and two rear doors.
 */
function van(l: ICarLayout): ICarGroup {
  const { half, floor, belt, top, at } = l;
  const kerb = l.side > 0 ? -1 : 1;
  const wall: number = CAR_RECIPE_VAN_WALL;
  // The cargo floor's and the walls' heights above the cabin floor.
  const cargo: number = combine([1, l.d.cargoFloor], [-1, floor]);
  const opening = shiftCarAnchor(at.pillar, {
    z: -l.d.sideDoorWidth,
  });
  const cabin: number = combine([1, top], [-1, floor]);
  const upper: number = combine([1, cabin], [-1, cargo]);
  const flank: number = combine([1, half], [-0.5, wall]);
  // A rear leaf's middle stands half the half-width from the centre line.
  const leafMiddle: number = combine([0.5, half]);
  const gripHeight: number = combine(
    [1, belt],
    [-1, CAR_RECIPE_HANDLE.drop],
    [-1, floor],
  );
  const body = CAR_LOOKS.body;
  const leaves = [
    { side: "Left", sign: 1, outer: "max", inward: RIGHT, axis: DOWN },
    { side: "Right", sign: -1, outer: "min", inward: LEFT, axis: UP },
  ] as const;
  const grips = leaves.map(({ side, sign }) => ({
    id: `rear-door-handle-${side.toLowerCase()}`,
    sign,
    x: combine([sign, CAR_RECIPE_HANDLE.aft]),
    y: gripHeight,
  }));
  const reach: number = combine([0.5, CAR_RECIPE_HANDLE.length]);
  // Each end mount stands a centimetre past its rod's end.
  const mount: number = combine([1, reach], [1, 0.01]);
  const { parts, connections } = declareBoxes([
    {
      id: "bulkhead",
      size: [l.d.width, cabin, CAR_RECIPE_PARTITION],
      on: at.pillar,
      by: { y: "min", z: "min" },
      ...body,
    },
    ...leaves.map(({ side, sign }) => ({
      id: `rear-door-${side.toLowerCase()}`,
      size: [half, upper, CAR_RECIPE_REAR_PANEL] as const,
      on: shiftCarAnchor(at.rear, {
        x: combine([sign, leafMiddle]),
        y: cargo,
      }),
      by: { y: "min", z: "min" } as const,
      ...CAR_LOOKS.door,
    })),
    // Each grip's end mounts bear on the leaf and on the ends of its rod.
    ...grips.flatMap(({ id, x, y }) =>
      (
        [
          ["right", -1],
          ["left", 1],
        ] as const
      ).map(([end, side]) => ({
        id: `${id}-${end}`,
        size: [0.02, 0.02, 0.04] as const,
        on: shiftCarAnchor(at.rear, {
          x: combine([1, x], [side, mount]),
          y,
        }),
        by: { z: "max" } as const,
        ...CAR_LOOKS.metal,
      })),
    ),
    // A wall whose depth is the load length, which the model states.
    {
      id: "side-driver",
      size: [wall, upper, l.d.loadLength],
      on: shiftCarAnchor(at.back, {
        x: combine([l.side, flank]),
        y: cargo,
      }),
      by: { y: "min", z: "min" },
      ...body,
    },
    {
      id: "side-kerb-rear",
      size: [
        wall,
        upper,
        combine([1, l.d.loadLength], [-1, l.d.sideDoorWidth]),
      ],
      on: shiftCarAnchor(at.back, {
        x: combine([kerb, flank]),
        y: cargo,
      }),
      by: { y: "min", z: "min" },
      ...body,
    },
  ]);
  return {
    parts: [
      ...parts,
      // The chassis floor stays exposed at the sliding threshold.
      cargoFloor(
        "cargo-floor",
        combine([1, l.d.width], [-1, wall]),
        combine([l.side, combine([0.5, wall])]),
        at.pillar,
      ),
      cargoFloor(
        "cargo-floor-kerb",
        wall,
        combine([kerb, flank]),
        opening,
      ),
      ...declareBars(
        grips.map(({ id, x, y }) => ({
          id,
          radius: 0.01,
          from: shiftCarAnchor(at.rear, {
            x: combine([1, x], [-1, reach]),
            y,
            z: -0.03,
          }),
          to: shiftCarAnchor(at.rear, {
            x: combine([1, x], [1, reach]),
            y,
            z: -0.03,
          }),
          ...CAR_LOOKS.metal,
        })),
      ),
    ],
    connections,
    // The hinge at the inner face's outer edge swings the panel's thickness
    // away from the seam.
    joints: leaves.map(({ side, outer, inward, axis }, index) => ({
      id: `cargo${side}Door` as const,
      kind: "hinge",
      at: {
        part: `rear-door-${side.toLowerCase()}`,
        align: { x: outer, z: "max" },
        facing: { out: axis, along: inward },
      },
      carries: [
        `rear-door-${side.toLowerCase()}`,
        grips[index]!.id,
        `${grips[index]!.id}-right`,
        `${grips[index]!.id}-left`,
      ],
      rides: null,
      travel: CAR_RECIPE_CARGO_DOORS,
    })),
    sites: [
      ...leaves.map(
        ({ side }, index) =>
          ({
            id: `cargo${side}DoorHandle`,
            kind: "handle",
            symmetry: "none",
            at: {
              part: grips[index]!.id,
              axes: "model",
              facing: { out: AFT, along: LEFT },
            },
            grip: "hook",
            aperture: 0.02,
            length: CAR_RECIPE_HANDLE.length,
          }) as const,
      ),
      {
        id: "cargo",
        kind: "surface",
        at: shiftCarAnchor(at.back, {
          y: cargo,
          z: combine([0.5, l.d.loadLength]),
        }),
        width: combine([1, l.d.width], [-2, wall]),
        depth: l.d.loadLength,
      },
    ],
  };

  /** A slab of the cargo floor, `x` from the centre line, up to `end`. */
  function cargoFloor(
    id: string,
    width: number,
    x: number,
    end: IAutoMovieModelAnchor,
  ): IAutoMovieModelElement {
    return {
      id,
      shape: {
        type: "plate",
        width,
        thickness: cargo,
        from: shiftCarAnchor(at.rear, { x }),
        to: shiftCarAnchor(end, { x }),
        lies: "above",
      },
      ...body,
    };
  }
}

/** A pickup's bed behind its cab, with the tailgate hinged at its foot. */
function bed(l: ICarLayout): ICarGroup {
  const { half, floor, belt, top, at } = l;
  const { bedWidth, bedFloor, bedDepth, bedLength } = l.d;
  // The bed floor's underside above the cabin floor.
  const under: number = combine([1, bedFloor], [-1, 0.06], [-1, floor]);
  const cabin: number = combine([1, top], [-1, floor]);
  const gateFoot: number = combine([1, under], [1, 0.06]);
  const sideHeight: number = combine([1, under], [0.5, bedDepth], [1, 0.03]);
  const sideWidth: number = combine([1, half], [-0.5, bedWidth]);
  const wallHeight: number = combine([1, belt], [-1, bedFloor], [1, 0.06]);
  // A side wall's middle lies halfway between the bed's edge and the body's.
  const sideMiddle: number = combine([0.25, bedWidth], [0.5, half]);
  const { parts, connections } = declareBoxes([
    {
      id: "cab-back",
      size: [l.d.width, cabin, CAR_RECIPE_PARTITION],
      on: at.back,
      by: { y: "min", z: "min" },
      ...CAR_LOOKS.body,
    },
    {
      id: "bed-floor",
      size: [bedWidth, 0.06, bedLength],
      on: shiftCarAnchor(at.rear, { y: under, z: CAR_RECIPE_REAR_PANEL }),
      by: { y: "min", z: "min" },
      ...CAR_LOOKS.body,
    },
    {
      id: "tailgate",
      size: [bedWidth, bedDepth, CAR_RECIPE_REAR_PANEL],
      on: shiftCarAnchor(at.rear, { y: gateFoot }),
      by: { y: "min", z: "min" },
      ...CAR_LOOKS.body,
    },
  ]);
  return {
    parts: [
      ...parts,
      ...(
        [
          ["bed-left", 1],
          ["bed-right", -1],
        ] as const
      ).map(([id, sign]) => {
        const x: number = combine([sign, sideMiddle]);
        const y: number = sideHeight;
        return declareCarWall({
          id,
          width: sideWidth,
          height: wallHeight,
          from: shiftCarAnchor(at.rear, { x, y }),
          to: shiftCarAnchor(at.back, { x, y }),
          ...CAR_LOOKS.body,
        });
      }),
    ],
    connections,
    joints: [
      {
        // About the inner bottom edge, so the open gate lies flush with the
        // floor.
        id: "tailgate",
        kind: "hinge",
        at: {
          part: "tailgate",
          align: { y: "min", z: "max" },
          facing: { out: RIGHT, along: UP },
        },
        carries: ["tailgate"],
        rides: null,
        travel: CAR_RECIPE_TAILGATE,
      },
    ],
    sites: [
      {
        // The opener stands behind the car and hooks the tailgate's top edge.
        id: "tailgateGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "tailgate",
          align: { y: "max", z: "min" },
          facing: { out: AFT, along: LEFT },
        },
        grip: "hook",
        aperture: CAR_RECIPE_REAR_PANEL,
        length: CAR_RECIPE_HANDLE.length,
      },
      {
        id: "bed",
        kind: "surface",
        at: { part: "bed-floor", align: { y: "max" } },
        width: bedWidth,
        depth: bedLength,
      },
    ],
  };
}
