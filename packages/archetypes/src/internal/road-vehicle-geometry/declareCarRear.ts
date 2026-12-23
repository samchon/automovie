import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";
import type { CarDimension } from "./CarDimension";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_CARGO_DOORS } from "./CAR_RECIPE_CARGO_DOORS";
import { CAR_RECIPE_HANDLE } from "./CAR_RECIPE_HANDLE";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_TAILGATE } from "./CAR_RECIPE_TAILGATE";
import { CAR_RECIPE_VAN_WALL } from "./CAR_RECIPE_VAN_WALL";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { cutCarRearDoor } from "./cutCarRearDoor";
import { outlineCarArch } from "./outlineCarArch";
import { thickenCarFlank } from "./thickenCarFlank";
import { declareCarDeck } from "./declareCarDeck";
import { declareCarPanel } from "./declareCarPanel";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };
const DOWN = { x: 0, y: -1, z: 0 };
const AFT = { x: 0, y: 0, z: -1 };
const LEFT = { x: 1, y: 0, z: 0 };
const RIGHT = { x: -1, y: 0, z: 0 };

/** The boot's floor above the cabin floor, metres. */
const LOAD = 0.1;

/** Authored thickness of a pickup bed's floor, metres. */
const BED_FLOOR = 0.06;

/** What the class carries behind its cabin: a boot, a cargo body or a bed. */
export function declareCarRear(l: ICarLayout): ICarGroup {
  if (l.kind === "van") return van(l);
  return l.kind === "pickup" ? bed(l) : boot(l);
}

/**
 * The two rear side panels with their wheel arches, from the floor up. `front`
 * runs from the panel's foot ahead of the arch up to its top.
 */
function flanks(
  l: ICarLayout,
  ids: Record<"left" | "right", string>,
  rear: Bind<number>,
  top: Bind<number>,
  front: (sign: -1 | 1) => readonly Bind<IAutoMovieModelOutlinePoint>[],
) {
  const thickness = thickenCarFlank(l);
  return (
    [
      ["left", 1],
      ["right", -1],
    ] as const
  ).map(([side, sign]) =>
    declareCarPanel({
      id: ids[side],
      sign,
      inside: difference(l.half, thickness),
      thickness,
      outer: [
        { x: rear, y: l.floor },
        ...outlineCarArch(l, "rear"),
        ...front(sign),
        { x: rear, y: top },
      ],
      ...CAR_LOOKS.body,
    }),
  );
}

/** A load floor's edge round the rear wheelhouses, from its rear to its front. */
function shoulders(
  l: ICarLayout,
  rear: Bind<number>,
  half: Bind<number>,
): readonly (readonly [z: Bind<number>, half: Bind<number>])[] {
  const aft = difference(l.arch.rear, sum(l.arch.radius, CAR_SHEETS.liner));
  return [
    [rear, half],
    [aft, half],
    [aft, l.arch.inside.rear],
  ];
}

/**
 * A boot under a sedan's lid or behind a hatchback's tailgate. The sedan's lid
 * lies on the boot and lifts at its rear edge; the tailgate stands at the back
 * and swings up from the roof.
 */
function boot(l: ICarLayout): ICarGroup {
  const { half, floor, at, z } = l;
  const sedan: boolean = l.kind === "sedan";
  const lid = sedan ? 0.03 : 0.04;
  const rim: Bind<number> = sedan ? l.belt : difference(l.top, CAR_SHEETS.roof);
  // The rim's height above the cabin floor.
  const height = difference(rim, floor);
  const inner = sum(z.rear, CAR_RECIPE_REAR_PANEL);
  const inset = difference(l.d.width, 0.04);
  const body = CAR_LOOKS.body;
  const panel = {
    on: shiftCarAnchor(at.rear, { y: LOAD }),
    by: { y: "min", z: "min" },
    ...body,
  } as const;
  const { parts, connections } = declareBoxes<CarDimension>([
    sedan
      ? {
          id: "boot-back",
          size: [l.d.width, difference(height, LOAD), CAR_RECIPE_REAR_PANEL],
          ...panel,
        }
      : { id: "boot-lid", size: [inset, difference(height, LOAD), lid], ...panel },
  ]);
  const { foot, head } = cutCarRearDoor(l, 0);
  const walls = flanks(l, { left: "boot-left", right: "boot-right" }, inner, rim, () => [
    foot,
    head,
    { x: z.back, y: l.belt },
    ...(sedan ? [] : [{ x: z.back, y: rim }]),
  ]);
  const deck = declareCarDeck({
    id: "boot",
    top: sum(floor, LOAD),
    bottom: floor,
    edge: [
      // It runs under the rear panel to the body's sides.
      [z.rear, half],
      [inner, half],
      ...shoulders(l, inner, difference(half, CAR_SHEETS.skin)),
      [z.back, l.arch.inside.rear],
    ],
    ...body,
  });
  const board = (
    id: string,
    width: Bind<number>,
    thickness: Bind<number>,
  ): Bind<IAutoMovieModelElement> => ({
    id,
    shape: {
      type: "plate",
      width,
      thickness,
      from: shiftCarAnchor(at.rear, { y: height }),
      to: shiftCarAnchor(at.back, { y: height }),
      lies: "above",
    },
    ...body,
  });
  return {
    parts: [
      ...parts,
      deck.part,
      ...walls.map(({ part }) => part),
      sedan
        ? board("boot-lid", inset, lid)
        : board("boot-roof", l.d.width, CAR_SHEETS.roof),
    ],
    connections: [
      ...connections,
      deck.connection,
      ...walls.map(({ connection }) => connection),
    ],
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
        // Between the wheelhouses, from the rear panel to the cabin.
        id: "load",
        kind: "surface",
        materialPart: "boot",
        at: {
          part: null,
          offset: { y: sum(floor, LOAD), z: scaled(0.5, sum(inner, z.back)) },
        },
        width: scaled(2, l.arch.inside.rear),
        depth: difference(z.back, inner),
      },
    ],
  };
}

/**
 * A bulkhead behind the seats, the cargo floor, the side walls with the sliding
 * door's opening on the kerb side, and two rear doors.
 */
function van(l: ICarLayout): ICarGroup {
  const { half, floor, belt, top, at, z } = l;
  const { cargoFloor, loadLength } = l.d;
  // The cargo floor and the roof's underside above the cabin floor.
  const cargo = difference(cargoFloor, floor);
  const eaves = difference(top, CAR_SHEETS.roof);
  const cabin = difference(eaves, floor);
  // A rear leaf's middle stands half the half-width from the centre line.
  const leafMiddle = scaled(0.5, half);
  const gripHeight = difference(difference(belt, CAR_RECIPE_HANDLE.drop), floor);
  const body = CAR_LOOKS.body;
  const leaves = [
    { side: "Left", sign: 1, outer: "max", inward: RIGHT, axis: DOWN },
    { side: "Right", sign: -1, outer: "min", inward: LEFT, axis: UP },
  ] as const;
  const grips = leaves.map(({ side, sign }) => ({
    id: `rear-door-handle-${side.toLowerCase()}`,
    sign,
    x: sign * CAR_RECIPE_HANDLE.aft,
    y: gripHeight,
  }));
  const reach: Bind<number> = scaled(0.5, CAR_RECIPE_HANDLE.length);
  // Each end mount stands a centimetre past its rod's end.
  const mount = sum(reach, 0.01);
  // The kerb side's wall ends at the sliding door's opening.
  const walls = flanks(
    l,
    l.side > 0
      ? { left: "side-driver", right: "side-kerb-rear" }
      : { left: "side-kerb-rear", right: "side-driver" },
    z.back,
    eaves,
    (sign) => {
      const front =
        sign === l.side ? z.pillar : difference(z.pillar, l.d.sideDoorWidth);
      return [
        { x: front, y: floor },
        { x: front, y: eaves },
      ];
    },
  );
  const side = difference(half, CAR_RECIPE_VAN_WALL);
  const past = sum(l.arch.rear, sum(l.arch.radius, CAR_SHEETS.liner));
  const deck = declareCarDeck({
    id: "cargo-floor",
    top: cargoFloor,
    bottom: floor,
    edge: [
      // It runs under the rear doors to the body's sides.
      [z.rear, half],
      [z.back, half],
      ...shoulders(l, z.back, side),
      [past, l.arch.inside.rear],
      [past, side],
      [z.pillar, side],
    ],
    ...body,
  });
  const { parts, connections } = declareBoxes<CarDimension>([
    {
      id: "bulkhead",
      size: [l.d.width, cabin, CAR_RECIPE_PARTITION],
      on: at.pillar,
      by: { y: "min", z: "min" },
      ...body,
    },
    ...leaves.map(({ side: name, sign }) => ({
      id: `rear-door-${name.toLowerCase()}`,
      size: [half, difference(top, cargoFloor), CAR_RECIPE_REAR_PANEL] as const,
      on: shiftCarAnchor(at.rear, { x: scaled(sign, leafMiddle), y: cargo }),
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
      ).map(([end, sign]) => ({
        id: `${id}-${end}`,
        size: [0.02, 0.02, 0.04] as const,
        on: shiftCarAnchor(at.rear, { x: sum(x, scaled(sign, mount)), y }),
        by: { z: "max" } as const,
        ...CAR_LOOKS.metal,
      })),
    ),
  ]);
  return {
    parts: [
      ...parts,
      deck.part,
      ...walls.map(({ part }) => part),
      ...declareBars<CarDimension>(
        grips.map(({ id, x, y }) => ({
          id,
          radius: 0.01,
          from: shiftCarAnchor(at.rear, { x: difference(x, reach), y, z: -0.03 }),
          to: shiftCarAnchor(at.rear, { x: sum(x, reach), y, z: -0.03 }),
          ...CAR_LOOKS.metal,
        })),
      ),
    ],
    connections: [
      ...connections,
      deck.connection,
      ...walls.map(({ connection }) => connection),
    ],
    // The hinge at the inner face's outer edge swings the panel's thickness
    // away from the seam.
    joints: leaves.map(({ side: name, outer, inward, axis }, index) => ({
      id: `cargo${name}Door` as const,
      kind: "hinge",
      at: {
        part: `rear-door-${name.toLowerCase()}`,
        align: { x: outer, z: "max" },
        facing: { out: axis, along: inward },
      },
      carries: [
        `rear-door-${name.toLowerCase()}`,
        grips[index]!.id,
        `${grips[index]!.id}-right`,
        `${grips[index]!.id}-left`,
      ],
      rides: null,
      travel: CAR_RECIPE_CARGO_DOORS,
    })),
    sites: [
      ...leaves.map(
        ({ side: name }, index) =>
          ({
            id: `cargo${name}DoorHandle`,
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
        // Between the wheelhouses, from the rear doors to the bulkhead.
        id: "cargo",
        kind: "surface",
        materialPart: "cargo-floor",
        at: shiftCarAnchor(at.back, { y: cargo, z: scaled(0.5, loadLength) }),
        width: scaled(2, l.arch.inside.rear),
        depth: loadLength,
      },
    ],
  };
}

/** A pickup's bed behind its cab, with the tailgate hinged at its foot. */
function bed(l: ICarLayout): ICarGroup {
  const { half, floor, belt, at, z } = l;
  const { bedWidth, bedFloor, bedDepth, bedLength } = l.d;
  const inside = scaled(0.5, bedWidth);
  const inner = sum(z.rear, CAR_RECIPE_REAR_PANEL);
  const eaves = difference(l.top, CAR_SHEETS.roof);
  const body = CAR_LOOKS.body;
  const { parts, connections } = declareBoxes<CarDimension>([
    {
      id: "tailgate",
      size: [bedWidth, bedDepth, CAR_RECIPE_REAR_PANEL],
      on: shiftCarAnchor(at.rear, { y: difference(bedFloor, floor) }),
      by: { y: "min", z: "min" },
      ...body,
    },
  ]);
  const { foot, head } = cutCarRearDoor(l, 0);
  const walls = flanks(l, { left: "bed-left", right: "bed-right" }, z.rear, belt, () => [
    foot,
    head,
    { x: z.doorEnd, y: belt },
  ]);
  const deck = declareCarDeck({
    id: "bed-floor",
    top: bedFloor,
    bottom: difference(bedFloor, BED_FLOOR),
    edge: [...shoulders(l, inner, inside), [z.back, l.arch.inside.rear]],
    ...body,
  });
  // The cab's back stands between the wheelhouses, then between the bed's
  // walls, and over their rail it is as wide as the cab.
  const profile: readonly (readonly [Bind<number>, Bind<number>])[] = [
    [l.arch.inside.rear, floor],
    [l.arch.inside.rear, l.arch.crown],
    [inside, l.arch.crown],
    [inside, belt],
    [half, belt],
    [half, eaves],
  ];
  return {
    parts: [
      ...parts,
      deck.part,
      ...walls.map(({ part }) => part),
      {
        id: "cab-back",
        shape: {
          type: "extrusion",
          outer: [
            ...profile.map(([x, y]) => ({ x, y })),
            ...[...profile].reverse().map(([x, y]) => ({ x: scaled(-1, x), y })),
          ],
          depth: CAR_RECIPE_PARTITION,
        },
        ...body,
      },
    ],
    connections: [
      ...connections,
      deck.connection,
      ...walls.map(({ connection }) => connection),
      {
        parent: { part: null, offset: { z: z.back } },
        child: { part: "cab-back", align: { z: "min" } },
      },
    ],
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
        // Between the wheelhouses, from the tailgate to the cab.
        id: "bed",
        kind: "surface",
        materialPart: "bed-floor",
        at: {
          part: null,
          offset: { y: bedFloor, z: sum(inner, scaled(0.5, bedLength)) },
        },
        width: scaled(2, l.arch.inside.rear),
        depth: bedLength,
      },
    ],
  };
}
