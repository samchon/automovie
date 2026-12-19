import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreEnvironmentCompiler,
  AutoMovieCoreFraming,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironment,
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeTable } from "../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";

interface IBox {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

/** The roles each kit's JSDoc names. */
const ROLES: Readonly<Record<string, readonly string[]>> = {
  living: ["sofa", "coffee", "armchair-left", "armchair-right", "bookcase"],
  bedroom: ["bed", "wardrobe", "chest"],
  kitchen: ["refrigerator", "counter-1", "range", "counter-2"],
  office: [
    "filing",
    "bookcase",
    "desk-1",
    "desk-1/chair",
    "desk-2",
    "desk-2/chair",
    "desk-3",
    "desk-3/chair",
  ],
};

type Result = ReturnType<typeof AutoMovieArchetypeEnvironment.create>;
type KitResult = ReturnType<
  typeof AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit
>;

function attempt(content: KitResult): Result {
  if (!content.success)
    return {
      success: false,
      value: null,
      errors: content.errors,
    };
  return AutoMovieArchetypeEnvironment.create({
    id: "flat",
    entries: [{ id: "room", content: content.value }],
  });
}

function build(content: KitResult): IAutoMovieEnvironment {
  const result = attempt(content);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function modelOf(environment: IAutoMovieEnvironment, role: string): IAutoMovieModel {
  return environment.runtime.models.find(
    (model: IAutoMovieModel): boolean => model.id === `flat/room/${role}`,
  )!;
}

function restOf(environment: IAutoMovieEnvironment, role: string): IAutoMoviePropBox {
  return AutoMovieCoreFraming.computeModelRestExtent(modelOf(environment, role))!;
}

/** A piece's rest box carried to world metres, enclosed per axis. */
function box(environment: IAutoMovieEnvironment, role: string): IBox {
  const frame: IAutoMovieTransform = environment.anchors[`room/${role}`]!;
  const rest: IAutoMoviePropBox = restOf(environment, role);
  const corners: IAutoMovieVector3[] = [];
  for (const x of [rest.min.x, rest.max.x])
    for (const y of [rest.min.y, rest.max.y])
      for (const z of [rest.min.z, rest.max.z]) {
        const turned: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          frame.rotation,
          { x, y, z },
        );
        corners.push({
          x: frame.translation.x + turned.x,
          y: frame.translation.y + turned.y,
          z: frame.translation.z + turned.z,
        });
      }
  const pick = (
    axis: "x" | "y" | "z",
    reduce: (...values: number[]) => number,
  ): number => reduce(...corners.map((p: IAutoMovieVector3): number => p[axis]));
  return {
    min: { x: pick("x", Math.min), y: pick("y", Math.min), z: pick("z", Math.min) },
    max: { x: pick("x", Math.max), y: pick("y", Math.max), z: pick("z", Math.max) },
  };
}

/** Every role stands inside the room and every affordance is an anchor. */
function assertFits(
  environment: IAutoMovieEnvironment,
  kit: string,
  size: { width: number; depth: number },
): void {
  for (const role of ROLES[kit]!) {
    const b: IBox = box(environment, role);
    assert.ok(b.min.x >= -size.width / 2 - 1e-9, `${role} inside -x`);
    assert.ok(b.max.x <= size.width / 2 + 1e-9, `${role} inside +x`);
    assert.ok(b.min.z >= -size.depth / 2 - 1e-9, `${role} inside -z`);
    assert.ok(b.max.z <= size.depth / 2 + 1e-9, `${role} inside +z`);
    assert.ok(b.min.y >= -1e-9, `${role} stands on the floor`);
    for (const affordance of (modelOf(environment, role).affordances ??
      []) as readonly IAutoMovieAffordance[])
      assert.ok(
        environment.anchors[`room/${role}/${affordance.id}`] !== undefined,
        `${role}/${affordance.id} is an anchor`,
      );
  }
}

const LIVING = { width: 5, depth: 4.5 };
const OFFICE = { width: 8, depth: 7 };

describe("AutoMovieArchetypeEnvironmentFurnishing room kits", (): void => {
  test("each kit fits a stated room with every role and affordance", (): void => {
    assertFits(
      build(AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ room: LIVING })),
      "living",
      LIVING,
    );
    assertFits(
      build(
        AutoMovieArchetypeEnvironmentFurnishing.officeKit({
          room: OFFICE,
          desks: 3,
        }),
      ),
      "office",
      OFFICE,
    );
  });

  test("a bedroom 0.10 m wider than the bed and both side clearances fits, and one 0.10 m narrower is refused", (): void => {
    const roomy = build(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({
        room: { width: 6, depth: 4.2 },
      }),
    );
    const bed: IAutoMoviePropBox = restOf(roomy, "bed");
    const bound: number = bed.max.x - bed.min.x + 2 * 0.76;
    const wide = { width: bound + 0.1, depth: 4.2 };
    assertFits(
      build(AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ room: wide })),
      "bedroom",
      wide,
    );
    const narrow = attempt(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({
        room: { width: bound - 0.1, depth: 4.2 },
      }),
    );
    assert.ok(!narrow.success);
    assert.ok(
      narrow.errors.some(({ reason }) => /side/.test(reason)),
      JSON.stringify(narrow.errors),
    );
  });

  test("a kitchen leaving 1.10 m before its run serves one cook and refuses two at the work aisle", (): void => {
    const wide = build(
      AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({
        room: { width: 8, depth: 3 },
      }),
    );
    const runWidth: number = ROLES.kitchen!.reduce(
      (sum: number, role: string): number => {
        const rest: IAutoMoviePropBox = restOf(wide, role);
        return sum + rest.max.x - rest.min.x;
      },
      0,
    );
    const frontage: number = Math.max(
      ...["counter-1", "range", "counter-2"].map((role: string): number => {
        const rest: IAutoMoviePropBox = restOf(wide, role);
        return rest.max.z - rest.min.z;
      }),
    );
    const room = { width: runWidth + 0.3, depth: frontage + 1.1 };
    assertFits(
      build(AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ room, cooks: 1 })),
      "kitchen",
      room,
    );
    const two = attempt(
      AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ room, cooks: 2 }),
    );
    assert.ok(!two.success);
    assert.ok(
      two.errors.some(({ reason }) => /work aisle/.test(reason)),
      JSON.stringify(two.errors),
    );
  });

  test("each office chair faces its desk and the filing cabinet's clear floor holds no chair", (): void => {
    const office = build(
      AutoMovieArchetypeEnvironmentFurnishing.officeKit({
        room: OFFICE,
        desks: 3,
      }),
    );
    for (const index of [1, 2, 3]) {
      const chair: IAutoMovieTransform = office.anchors[`room/desk-${index}/chair`]!;
      const desk: IBox = box(office, `desk-${index}`);
      const forward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        chair.rotation,
        { x: 0, y: 0, z: 1 },
      );
      assert.ok(
        forward.x * ((desk.min.x + desk.max.x) / 2 - chair.translation.x) +
          forward.z * ((desk.min.z + desk.max.z) / 2 - chair.translation.z) >
          0,
        `chair ${index} faces its desk`,
      );
    }
    const filing: IBox = box(office, "filing");
    const centre: number = (filing.min.z + filing.max.z) / 2;
    const clear: IBox = {
      min: { x: filing.max.x, y: 0, z: centre - 0.38 },
      max: { x: filing.max.x + 1.22, y: 0, z: centre + 0.38 },
    };
    for (const index of [1, 2, 3]) {
      const chair: IBox = box(office, `desk-${index}/chair`);
      assert.ok(
        Math.min(chair.max.x, clear.max.x) - Math.max(chair.min.x, clear.min.x) <=
          1e-9 ||
          Math.min(chair.max.z, clear.max.z) -
            Math.max(chair.min.z, clear.min.z) <=
            1e-9,
        `chair ${index} keeps out of the filing cabinet's clear floor`,
      );
    }
  });

  test("reseeding changes the sofa and the coffee table follows it at tableGap", (): void => {
    const depthOf = (seed: number): number => {
      const rest = restOf(
        build(
          AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(
            { room: LIVING },
            seed,
          ),
        ),
        "sofa",
      );
      return rest.max.z - rest.min.z;
    };
    assert.ok(Math.abs(depthOf(3) - depthOf(4)) > 1e-3, "the seed changes the sofa");
    for (const gap of [undefined, 0.6])
      for (const seed of [3, 4]) {
        const room = build(
          AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(
            {
              room: LIVING,
              ...(gap === undefined ? {} : { tableGap: gap }),
            },
            seed,
          ),
        );
        const sofa: IBox = box(room, "sofa");
        const coffee: IBox = box(room, "coffee");
        assert.ok(
          nclose((coffee.min.x + coffee.max.x) / 2, (sofa.min.x + sofa.max.x) / 2, 1e-9),
          `the coffee table stays centred on the sofa (seed ${seed})`,
        );
        assert.ok(
          nclose(coffee.min.z - sofa.max.z, gap ?? 0.45, 1e-9),
          `the table stands ${gap ?? 0.45} m of clear floor out (seed ${seed})`,
        );
      }
  });

  test("the same seed repeats every kit's stage, models and props", (): void => {
    const kits = [
      (seed?: number) =>
        AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(
          { room: LIVING },
          seed,
        ),
      (seed?: number) =>
        AutoMovieArchetypeEnvironmentFurnishing.kitchenKit(
          {
            room: { width: 8, depth: 4 },
            cooks: 1,
          },
          seed,
        ),
      (seed?: number) =>
        AutoMovieArchetypeEnvironmentFurnishing.officeKit(
          { room: OFFICE, desks: 3 },
          seed,
        ),
    ];
    for (const kit of kits) {
      const [a, b] = [build(kit(3)), build(kit(3))];
      assert.equal(JSON.stringify(a.stage), JSON.stringify(b.stage));
      assert.equal(JSON.stringify(a.runtime.models), JSON.stringify(b.runtime.models));
      assert.equal(JSON.stringify(a.runtime.props), JSON.stringify(b.runtime.props));
    }
  });

  test("a bedroom centres the bed's head on the -z wall, sets the wardrobe then the chest on +z, and honours chestGap", (): void => {
    const room = { width: 6, depth: 4.2 };
    const spacing = (env: IAutoMovieEnvironment): number => {
      const wardrobe = box(env, "wardrobe");
      const chest = box(env, "chest");
      return chest.min.x >= wardrobe.max.x
        ? chest.min.x - wardrobe.max.x
        : wardrobe.min.x - chest.max.x;
    };
    const made = build(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({
        room,
        chestGap: 0.6,
      }),
    );
    const bed = box(made, "bed");
    assert.ok(nclose(bed.min.z, -room.depth / 2, 1e-9), "the bed's head meets the -z wall");
    assert.ok(nclose((bed.min.x + bed.max.x) / 2, 0, 1e-9), "the bed is centred across the room");
    for (const role of ["wardrobe", "chest"])
      assert.ok(
        nclose(box(made, role).max.z, room.depth / 2, 1e-9),
        `${role} meets the +z wall`,
      );
    assert.ok(nclose(spacing(made), 0.6, 1e-9), "the stated chest gap separates the two pieces");
    const standard = build(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ room }),
    );
    assert.ok(Math.abs(spacing(standard) - 0.6) > 1e-3, "the default gap differs from the stated one");
    assert.ok(spacing(standard) > 0);
  });

  test("a kitchen stands the range top level with its counters across seeds", (): void => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const kitchen = build(
        AutoMovieArchetypeEnvironmentFurnishing.kitchenKit(
          { room: { width: 8, depth: 4 } },
          seed,
        ),
      );
      const range: number = box(kitchen, "range").max.y;
      for (const counter of ["counter-1", "counter-2"])
        assert.ok(
          nclose(range, box(kitchen, counter).max.y, 1e-9),
          `seed ${seed}: the range top ${range} is level with ${counter}'s ${box(kitchen, counter).max.y}`,
        );
    }
  });

  test("a living room centres the bookcase on the -x wall, keeps both table gaps and spaces the armchairs about the sofa", (): void => {
    for (const gap of [0.45, 0.7])
      for (const seed of [1, 2, 3]) {
        const room = build(
          AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(
            { room: { width: 6, depth: 6 }, tableGap: gap },
            seed,
          ),
        );
        const [sofa, coffee, left, right] = ["sofa", "coffee", "armchair-left", "armchair-right"].map(
          (role: string): IBox => box(room, role),
        ) as [IBox, IBox, IBox, IBox];
        const label: string = `gap ${gap}, seed ${seed}`;
        assert.ok(
          nclose(coffee.min.z - sofa.max.z, gap, 1e-9),
          `${label}: sofa to coffee ${coffee.min.z - sofa.max.z}`,
        );
        for (const [name, armchair] of [["left", left], ["right", right]] as const)
          assert.ok(
            nclose(armchair.min.z - coffee.max.z, gap, 1e-9),
            `${label}: coffee to armchair-${name} ${armchair.min.z - coffee.max.z}`,
          );
        const middle: number = (sofa.min.x + sofa.max.x) / 2;
        assert.ok(
          nclose(right.min.x - left.max.x, gap, 1e-9),
          `${label}: between the armchairs ${right.min.x - left.max.x}`,
        );
        assert.ok(
          nclose(middle - left.max.x, right.min.x - middle, 1e-9),
          `${label}: the armchairs stand about the sofa's middle`,
        );
        const bookcase = box(room, "bookcase");
        assert.ok(
          nclose(bookcase.min.x, -6 / 2, 1e-9) &&
            nclose((bookcase.min.z + bookcase.max.z) / 2, 0, 1e-9),
          `${label}: the bookcase's back is centred on the -x wall`,
        );
      }
  });

  test("a cafe centres its counter on -z, sets each chair's front against its table and keeps groups past the approach", (): void => {
    const room = { width: 8, depth: 7 };
    const cafe = build(
      AutoMovieArchetypeEnvironmentFurnishing.cafeKit(
        { room, tables: 2 },
        1,
      ),
    );
    const counter = box(cafe, "counter");
    assert.ok(nclose(counter.min.z, -room.depth / 2, 1e-9), "the counter's back meets the -z wall");
    assert.ok(nclose((counter.min.x + counter.max.x) / 2, 0, 1e-9), "the counter is centred across the room");
    const table = box(cafe, "table-1");
    const near = box(cafe, "table-1/chair-near");
    const far = box(cafe, "table-1/chair-far");
    assert.ok(nclose(near.min.z, table.max.z, 1e-9), "the near chair's front meets the table's +Z edge");
    assert.ok(nclose(far.max.z, table.min.z, 1e-9), "the far chair's front meets the table's -Z edge");
    assert.ok(table.min.z > counter.max.z, "the dining groups stand beyond the counter's approach");
  });

  test("a gym sets a dumbbell on each side of the bench on the floor and refuses more stations than fit", (): void => {
    const room = { width: 8, depth: 7 };
    const gym = build(
      AutoMovieArchetypeEnvironmentFurnishing.gymKit(
        { room, stations: 2 },
        1,
      ),
    );
    for (const index of [1, 2]) {
      const bench = box(gym, `bench-${index}`);
      const left = box(gym, `bench-${index}/dumbbell-left`);
      const right = box(gym, `bench-${index}/dumbbell-right`);
      assert.ok(left.min.x >= bench.max.x - 1e-9, `station ${index}: left dumbbell on the +X side`);
      assert.ok(right.max.x <= bench.min.x + 1e-9, `station ${index}: right dumbbell on the -X side`);
      for (const piece of [bench, left, right])
        assert.ok(piece.min.y >= -1e-9, `station ${index}: stands on the floor`);
    }
    const compile = (stations: number) =>
      attempt(
        AutoMovieArchetypeEnvironmentFurnishing.gymKit(
          { room, stations },
          1,
        ),
      );
    const crowded = compile(50);
    assert.ok(!crowded.success);
    const error = crowded.errors.find(({ domain }) => domain === "archetype");
    assert.ok(error !== undefined && "axis" in error);
    assert.equal(error.axis, "rows.bench.count");
    assert.equal(error.feasible?.kind, "range");
    const fits = error.feasible.maximum!;
    assert.ok(fits >= 1);
    assert.ok(compile(fits).success);
    assert.ok(!compile(fits + 1).success);
  });

  test("an office stands the filing cabinet and bookcase on their walls and refuses more desks than fit", (): void => {
    const room = { width: 8, depth: 7 };
    const office = build(
      AutoMovieArchetypeEnvironmentFurnishing.officeKit(
        { room, desks: 3 },
        1,
      ),
    );
    const filing = box(office, "filing");
    const bookcase = box(office, "bookcase");
    assert.ok(nclose(filing.min.x, -room.width / 2, 1e-9), "the filing cabinet meets the -x wall");
    assert.ok(nclose(bookcase.max.x, room.width / 2, 1e-9), "the bookcase's back meets the +x wall");
    const compile = (desks: number) =>
      attempt(
        AutoMovieArchetypeEnvironmentFurnishing.officeKit(
          { room, desks },
          1,
        ),
      );
    const crowded = compile(50);
    assert.ok(!crowded.success);
    const error = crowded.errors.find(({ domain }) => domain === "archetype");
    assert.ok(error !== undefined && "axis" in error);
    assert.equal(error.axis, "rows.desk.count");
    assert.equal(error.feasible?.kind, "range");
    const fits = error.feasible.maximum!;
    assert.ok(fits >= 1);
    assert.ok(compile(fits).success);
    assert.ok(!compile(fits + 1).success);
  });

  test("a prop publishes each model affordance as an anchor under its occurrence and leaves unstated articulation null", (): void => {
    const table = AutoMovieArchetypeTable.create({ kind: "dining" }, 1);
    assert.ok(table.success);
    const object = AutoMovieArchetypeEnvironmentFurnishing.prop({
      model: table.value,
    });
    assert.equal(object.type, "object");
    assert.equal(object.prop?.articulation, null);
    assert.equal(object.prop?.placement, undefined);
    assert.equal(object.prop?.modelRef, undefined);
    const placed = AutoMovieArchetypeEnvironment.create({
      id: "dining",
      entries: [
        {
          id: "table",
          place: { offset: { x: 1, y: 0, z: 2 } },
          content: object,
        },
      ],
    });
    assert.ok(placed.success, JSON.stringify(placed));
    for (const affordance of table.value.affordances)
      assert.ok(
        placed.value.anchors[`table/${affordance.id}`] !== undefined,
        `table/${affordance.id} is an anchor`,
      );
    assert.deepEqual(
      placed.value.runtime.props.map(({ node }) => node),
      ["dining/table"],
    );
    assert.ok(
      nclose(
        placed.value.anchors["table/stack"]!.translation.x,
        1 + table.value.affordance("stack").frame.translation.x,
        1e-9,
      ),
    );
    assert.ok(
      nclose(
        placed.value.anchors["table/stack"]!.translation.z,
        2 + table.value.affordance("stack").frame.translation.z,
        1e-9,
      ),
    );
    const bare = AutoMovieArchetypeEnvironmentFurnishing.prop({
      model: {
        id: "bare",
        name: null,
        origin: "generated",
        parts: [
          {
            id: "body",
            name: null,
            material: null,
            attachedBone: null,
            geometry: {
              type: "primitive",
              shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
            },
            transform: {
              translation: { x: 0, y: 0.1, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
          },
        ],
        skeleton: null,
        body: null,
        materials: [],
        asset: null,
      },
    });
    const alone = AutoMovieArchetypeEnvironment.create({
      id: "bare",
      entries: [{ id: "bare", content: bare }],
    });
    assert.ok(alone.success, JSON.stringify(alone));
    assert.deepEqual(
      Object.keys(alone.value.anchors).filter((key) => key.includes("/")),
      [],
    );
  });

  test("a furnished room meets the four walls inward", (): void => {
    const room = { width: 8, depth: 6 };
    const piece = (width: number, depth: number): IAutoMovieModel => ({
      id: "box",
      name: null,
      origin: "generated",
      parts: [
        {
          id: "body",
          name: null,
          material: null,
          attachedBone: null,
          geometry: {
            type: "primitive",
            shape: { type: "box", width, height: 1, depth },
          },
          transform: {
            translation: { x: 0, y: 0.5, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    });
    const table = piece(1, 0.6);
    const made = AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
      room,
      pieces: {
        north: { model: table, place: { kind: "wall", wall: "+z" } },
        east: { model: table, place: { kind: "wall", wall: "+x" } },
        south: { model: table, place: { kind: "wall", wall: "-z" } },
        west: { model: table, place: { kind: "wall", wall: "-x" } },
      },
    });
    assert.ok(made.success, JSON.stringify(made));
    const placed = AutoMovieCoreEnvironmentCompiler.compile({
      id: "flat",
      entries: [{ id: "room", content: made.value }],
    });
    assert.ok(placed.success, JSON.stringify(placed));
    const north = box(placed.value, "north");
    const east = box(placed.value, "east");
    const south = box(placed.value, "south");
    const west = box(placed.value, "west");
    assert.ok(nclose(north.max.z, 3, 1e-9), "the +z wall piece's back meets the wall");
    assert.ok(nclose(east.max.x, 4, 1e-9), "the +x wall piece's back meets the wall");
    assert.ok(nclose(south.min.z, -3, 1e-9), "the -z wall piece's back meets the wall");
    assert.ok(nclose(west.min.x, -4, 1e-9), "the -x wall piece's back meets the wall");
    assert.ok(
      north.min.z < 3 &&
        east.min.x < 4 &&
        south.max.z > -3 &&
        west.max.x > -4,
      "every piece extends into the room",
    );
  });
});
