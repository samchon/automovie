import { boxBetween } from "../vehicle-structures/boxBetween";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { mirrored } from "../vehicle-structures/mirrored";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_CARGO_DOORS } from "./CAR_RECIPE_CARGO_DOORS";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_TAILGATE } from "./CAR_RECIPE_TAILGATE";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AFT = { x: 0, y: 0, z: -1 };
const LEFT = { x: 1, y: 0, z: 0 };
const RIGHT = { x: -1, y: 0, z: 0 };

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
  const sedan: boolean = l.kind === "sedan";
  const lid: number = sedan ? 0.03 : 0.04;
  const load: number = l.floor + 0.1;
  const rim: number = sedan ? l.belt : l.top - 0.04;
  const x = [-l.half, l.half] as const;
  const inset = [0.02 - l.half, l.half - 0.02] as const;
  const z = [l.rear, l.back] as const;
  return {
    ...declareBoxes([
      boxBetween("boot", x, [l.floor, load], z, CAR_LOOKS.body),
      ...(
        [
          ["boot-left", 1],
          ["boot-right", -1],
        ] as const
      ).map(([id, sign]) =>
        boxBetween(
          id,
          mirrored(sign, l.half - 0.04, l.half),
          [load, rim],
          z,
          CAR_LOOKS.body,
        ),
      ),
      ...(sedan
        ? [
            boxBetween(
              "boot-back",
              x,
              [load, rim],
              [l.rear, l.rear + 0.04],
              CAR_LOOKS.body,
            ),
            boxBetween("boot-lid", inset, [rim, rim + lid], z, CAR_LOOKS.body),
          ]
        : [
            boxBetween("boot-roof", x, [rim, l.top], z, CAR_LOOKS.body),
            boxBetween(
              "boot-lid",
              inset,
              [load, rim],
              [l.rear, l.rear + lid],
              CAR_LOOKS.body,
            ),
          ]),
    ]),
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
        width: l.d.width - 0.08,
        depth: l.back - l.rear - 0.04,
      },
    ],
  };
}

/**
 * A bulkhead behind the seats, the cargo floor, the side walls with the sliding
 * door's opening on the kerb side, and two rear doors.
 */
function van(l: ICarLayout): ICarGroup {
  const kerb = l.side > 0 ? -1 : 1;
  const cargo: number = l.d.cargoFloor;
  const opening: number = l.pillar - l.d.sideDoorWidth;
  const inner: number = l.half - CAR_RECIPE_VAN_WALL;
  const floor = [l.floor, cargo] as const;
  const wall = [cargo, l.top] as const;
  const leaves = [
    { side: "Left", sign: 1, outer: "max", inward: RIGHT, axis: DOWN },
    { side: "Right", sign: -1, outer: "min", inward: LEFT, axis: UP },
  ] as const;
  const grips = leaves.map(({ side, sign }) => ({
    id: `rear-door-handle-${side.toLowerCase()}`,
    x: sign * CAR_RECIPE_HANDLE.aft,
    y: l.belt - CAR_RECIPE_HANDLE.drop,
    z: l.rear - 0.03,
  }));
  const reach: number = CAR_RECIPE_HANDLE.length / 2;
  const { parts, connections } = declareBoxes([
    boxBetween(
      "bulkhead",
      [-l.half, l.half],
      [l.floor, l.top],
      [l.pillar, l.pillar + CAR_RECIPE_PARTITION],
      CAR_LOOKS.body,
    ),
    // The chassis floor stays exposed at the sliding threshold.
    boxBetween(
      "cargo-floor",
      mirrored(l.side, -inner, l.half),
      floor,
      [l.rear, l.pillar],
      CAR_LOOKS.body,
    ),
    boxBetween(
      "cargo-floor-kerb",
      mirrored(kerb, inner, l.half),
      floor,
      [l.rear, opening],
      CAR_LOOKS.body,
    ),
    ...leaves.map(({ side, sign }) =>
      boxBetween(
        `rear-door-${side.toLowerCase()}`,
        mirrored(sign, 0, l.half),
        wall,
        [l.rear, l.back],
        CAR_LOOKS.door,
      ),
    ),
    // Each grip's end mounts bear on the leaf and on the ends of its rod.
    ...grips.flatMap(({ id, x, y }) =>
      (
        [
          ["right", -1],
          ["left", 1],
        ] as const
      ).map(([end, sign]) => {
        const [low, high] = mirrored(sign, reach, reach + 0.02);
        return boxBetween(
          `${id}-${end}`,
          [x + low, x + high],
          [y - 0.01, y + 0.01],
          [l.rear - 0.04, l.rear],
          CAR_LOOKS.metal,
        );
      }),
    ),
    boxBetween(
      "side-driver",
      mirrored(l.side, inner, l.half),
      wall,
      [l.back, l.pillar],
      CAR_LOOKS.body,
    ),
    boxBetween(
      "side-kerb-rear",
      mirrored(kerb, inner, l.half),
      wall,
      [l.back, opening],
      CAR_LOOKS.body,
    ),
  ]);
  return {
    parts: [
      ...parts,
      ...declareBars(
        grips.map(({ id, x, y, z }) => ({
          id,
          radius: 0.01,
          from: { part: null, offset: { x: x - reach, y, z } },
          to: { part: null, offset: { x: x + reach, y, z } },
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
        at: {
          part: null,
          offset: { y: cargo, z: (l.pillar + l.back) / 2 },
        },
        width: 2 * inner,
        depth: l.pillar - l.back,
      },
    ],
  };
}

/** A pickup's bed behind its cab, with the tailgate hinged at its foot. */
function bed(l: ICarLayout): ICarGroup {
  const { bedWidth, bedFloor, bedLength } = l.d;
  const pivot: number = l.rear + CAR_RECIPE_REAR_PANEL;
  const x = [-bedWidth / 2, bedWidth / 2] as const;
  return {
    ...declareBoxes([
      boxBetween(
        "cab-back",
        [-l.half, l.half],
        [l.floor, l.top],
        [l.back, l.back + CAR_RECIPE_PARTITION],
        CAR_LOOKS.body,
      ),
      boxBetween(
        "bed-floor",
        x,
        [bedFloor - 0.06, bedFloor],
        [pivot, l.back],
        CAR_LOOKS.body,
      ),
      ...(
        [
          ["bed-left", 1],
          ["bed-right", -1],
        ] as const
      ).map(([id, sign]) =>
        boxBetween(
          id,
          mirrored(sign, bedWidth / 2, l.half),
          [bedFloor - 0.06, l.belt],
          [l.rear, l.back],
          CAR_LOOKS.body,
        ),
      ),
      boxBetween(
        "tailgate",
        x,
        [bedFloor, l.belt],
        [l.rear, pivot],
        CAR_LOOKS.body,
      ),
    ]),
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
