import { ROOM_INPUTS } from "../executable/cases/internal/ROOM_INPUTS";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentRoomSpaceSize,
  IAutoMovieModelDeclaration,
  IAutoMoviePropBox,
  IAutoMoviePropPlacement,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeTable } from "../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";
import { requireDrawnFaults } from "../executable/cases/internal/requireDrawnFaults";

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

type Result = ReturnType<typeof compileEnvironment>;
type KitResult = ReturnType<
  typeof AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit
>;

function attempt(content: KitResult): Result {
  return compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 57, column: 10 },
    id: "flat",
    seed: 1,
    entries: [{ id: "room", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 59, column: 29 }, content }],
  });
}

function build(content: KitResult): IAutoMovieCompiledEnvironment {
  const result = attempt(content);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function placement(
  environment: IAutoMovieCompiledEnvironment,
  role: string,
): IAutoMovieCompiledEnvironment["placements"][number] {
  const piece = environment.placements.find(({ id }) => id === `flat/room/${role}`);
  assert.ok(piece, role);
  return piece;
}

function restOf(environment: IAutoMovieCompiledEnvironment, role: string): IAutoMoviePropBox {
  const model = placement(environment, role).model;
  assert.ok(model, role);
  return requireArchetypeFixture(environmentCompiler.model.product(model, { type: "restExtent" }));
}

function box(environment: IAutoMovieCompiledEnvironment, role: string): IBox {
  const bounds = placement(environment, role).bounds;
  assert.ok(bounds, role);
  return bounds;
}
/** Every role stands inside the room and every affordance is an anchor. */
function assertFits(
  environment: IAutoMovieCompiledEnvironment,
  kit: string,
  size: IAutoMovieEnvironmentRoomSpaceSize,
): void {
  for (const role of ROLES[kit]!) {
    const b: IBox = box(environment, role);
    assert.ok(b.min.x >= -size.width / 2 - 1e-9, `${role} inside -x`);
    assert.ok(b.max.x <= size.width / 2 + 1e-9, `${role} inside +x`);
    assert.ok(b.min.z >= -size.depth / 2 - 1e-9, `${role} inside -z`);
    assert.ok(b.max.z <= size.depth / 2 + 1e-9, `${role} inside +z`);
    assert.ok(b.min.y >= -1e-9, `${role} stands on the floor`);
    const model = placement(environment, role).model;
    assert.ok(model);
    const sites: readonly IAutoMovieAffordance[] = requireArchetypeFixture(
      environmentCompiler.model.product(model, { type: "affordances" }),
    );
    for (const affordance of sites)
      assert.ok(
        environmentAnchor(environment, "room", ...role.split("/"), affordance.id),
        `${role}/${affordance.id} is an anchor`,
      );
  }
}

/** A 0.2 m cube standing on its origin. */
function cube(id: string, width = 0.2, height = 0.2, depth = 0.2): IAutoMovieModelDeclaration {
  return {
    type: "model",
    location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 112, column: 5 },
    id,
    name: id,
    draw: { family: "box", units: {} },
    parts: [{ id: "body", shape: { type: "box", width, height, depth } }],
    stands: true,
    physics: null,
  };
}

const LIVING: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 5, depth: 4.5 };
/** Where the kits of the author's own models are asked for. */
const HERE = {
  file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts",
  line: 1,
  column: 1,
};
const OFFICE: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 7 };

describe("AutoMovieArchetypeEnvironmentFurnishing room kits", (): void => {
  test("each kit fits a stated room with every role and affordance", (): void => {
    assertFits(
      build(AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 129, column: 13 }, { ...ROOM_INPUTS.living, room: LIVING })),
      "living",
      LIVING,
    );
    assertFits(
      build(
        AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 135, column: 9 }, { ...ROOM_INPUTS.office,
          room: OFFICE, aisle: 0.915,
          desks: 3,
        }),
      ),
      "office",
      OFFICE,
    );
  });

  test("a bedroom 0.10 m wider than the bed and both side clearances fits, and one 0.10 m narrower is reported", (): void => {
    const roomy = build(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 147, column: 7 }, {
        ...ROOM_INPUTS.bedroom,
        room: { type: "size", width: 6, depth: 4.2 },
      }),
    );
    const bed: IAutoMoviePropBox = restOf(roomy, "bed");
    const bound: number = bed.max.x - bed.min.x + 2 * 0.76;
    const wide: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: bound + 0.1, depth: 4.2 };
    assertFits(
      build(AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 155, column: 13 }, { ...ROOM_INPUTS.bedroom, room: wide })),
      "bedroom",
      wide,
    );
    const narrow = attempt(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 160, column: 7 }, {
        ...ROOM_INPUTS.bedroom,
        room: { type: "size", width: bound - 0.1, depth: 4.2 },
      }),
    );
    const faults = requireDrawnFaults(narrow);
    assert.ok(
      faults.some(({ reason }) => /side/.test(reason)),
      JSON.stringify(faults),
    );
  });

  test("a kitchen leaving 1.10 m before its run serves one cook and reports two at the work aisle", (): void => {
    const wide = build(
      AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 173, column: 7 }, { ...ROOM_INPUTS.kitchen, 
        room: { type: "size", width: 8, depth: 3 },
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
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: runWidth + 0.3, depth: frontage + 1.1 };
    assertFits(
      build(AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 192, column: 13 }, { ...ROOM_INPUTS.kitchen,  room })),
      "kitchen",
      room,
    );
    const two = attempt(
      AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 197, column: 7 }, { ...ROOM_INPUTS.kitchen,  room, workAisle: AutoMovieArchetypeEnvironmentFurnishing.CLEARANCES.sharedWorkAisle.depth }),
    );
    const faults = requireDrawnFaults(two);
    assert.ok(
      faults.some(({ reason }) => /work aisle/.test(reason)),
      JSON.stringify(faults),
    );
  });

  test("each office chair faces its desk and the filing cabinet's clear floor holds no chair", (): void => {
    const office = build(
      AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 208, column: 7 }, { ...ROOM_INPUTS.office,
        room: OFFICE, aisle: 0.915,
        desks: 3,
      }),
    );
    for (const index of [1, 2, 3]) {
      const chair: IAutoMovieRigidTransform = environmentAnchor(office, "room", `desk-${index}`, "chair");
      const desk: IBox = box(office, `desk-${index}`);
      const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        chair.rotation,
        { x: 0, y: 0, z: 1 },
      );
      assert.ok(
        forward.x * ((desk.min.x + desk.max.x) / 2 - chair.position.x) +
          forward.z * ((desk.min.z + desk.max.z) / 2 - chair.position.z) >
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

  test("the coffee table follows a deeper sofa at tableGap", (): void => {
    const { sofa: stock } = ROOM_INPUTS.living;
    for (const gap of [0.45, 0.6]) {
      const fronts = [stock.seatDepth, stock.seatDepth + 0.1].map((seatDepth): number => {
        const room = build(
          AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 256, column: 11 },
            { ...ROOM_INPUTS.living,
              room: LIVING,
              sofa: { ...stock, seatDepth },
              tableGap: gap,
            },
          ),
        );
        const sofa: IBox = box(room, "sofa");
        const coffee: IBox = box(room, "coffee");
        assert.ok(
          nclose((coffee.min.x + coffee.max.x) / 2, (sofa.min.x + sofa.max.x) / 2, 1e-9),
          `the coffee table stays centred on a sofa ${seatDepth} m deep`,
        );
        assert.ok(
          nclose(coffee.min.z - sofa.max.z, gap, 1e-9),
          `the table stands ${gap} m of clear floor out of a sofa ${seatDepth} m deep`,
        );
        return sofa.max.z;
      });
      assert.ok(
        nclose(fronts[1]! - fronts[0]!, 0.1, 1e-9),
        "the sofa's front moves by what its seat is deeper",
      );
    }
  });

  test("the same seed repeats every kit's stage, models and props", (): void => {
    const kits = [
      (seed?: number) =>
        AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 287, column: 9 },
          { ...ROOM_INPUTS.living, room: LIVING },
          seed,
        ),
      (seed?: number) =>
        AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 292, column: 9 },
          { ...ROOM_INPUTS.kitchen, 
            room: { type: "size", width: 8, depth: 4 },
          },
          seed,
        ),
      (seed?: number) =>
        AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 300, column: 9 },
          { ...ROOM_INPUTS.office, room: OFFICE, aisle: 0.915, desks: 3 },
          seed,
        ),
    ];
    for (const kit of kits) {
      const [a, b] = [build(kit(3)), build(kit(3))];
      assert.deepEqual(a.placements, b.placements);
      assert.deepEqual(a.spaces, b.spaces);
      assert.deepEqual(environmentCompiler.environment.display(a), environmentCompiler.environment.display(b));
      assert.deepEqual(environmentCompiler.environment.props(a), environmentCompiler.environment.props(b));
    }
  });

  test("a bedroom centres the bed's head on the -z wall, sets the wardrobe then the chest on +z, and honours chestGap", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 6, depth: 4.2 };
    const spacing = (env: IAutoMovieCompiledEnvironment): number => {
      const wardrobe = box(env, "wardrobe");
      const chest = box(env, "chest");
      return chest.min.x >= wardrobe.max.x
        ? chest.min.x - wardrobe.max.x
        : wardrobe.min.x - chest.max.x;
    };
    const made = build(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 324, column: 7 }, {
        ...ROOM_INPUTS.bedroom,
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
    const closer = build(
      AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 339, column: 7 }, { ...ROOM_INPUTS.bedroom, room }),
    );
    assert.ok(nclose(spacing(closer), 0.1, 1e-9), "a closer chest gap is honoured");
  });

  test("a kitchen stands the range top level with its counters across seeds", (): void => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const kitchen = build(
        AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 348, column: 9 },
          { ...ROOM_INPUTS.kitchen,  room: { type: "size", width: 8, depth: 4 } },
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
    const authored = build(
      AutoMovieArchetypeEnvironmentFurnishing.kitchenKit(
        { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 363, column: 9 },
        { ...ROOM_INPUTS.kitchen, counterHeight: 0.914, room: { type: "size", width: 8, depth: 4 } },
        1,
      ),
    );
    assert.ok(nclose(box(authored, "range").max.y, 0.914, 1e-9));
    assert.ok(nclose(box(authored, "counter-1").max.y, 0.914, 1e-9));
  });

  test("a living room centres the bookcase on the -x wall, keeps both table gaps and spaces the armchairs about the sofa", (): void => {
    for (const gap of [0.45, 0.7])
      for (const seed of [1, 2, 3]) {
        const room = build(
          AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 366, column: 11 },
            { ...ROOM_INPUTS.living, room: { type: "size", width: 6, depth: 6 }, tableGap: gap },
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
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 7 };
    const cafe = build(
      AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 405, column: 7 },
        { ...ROOM_INPUTS.cafe, room, aisle: 0.915, tables: 2 },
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

  test("a gym sets a dumbbell on each side of the bench on the floor and reports more stations than fit", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 7 };
    const gym = build(
      AutoMovieArchetypeEnvironmentFurnishing.gymKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 424, column: 7 },
        { room, aisle: 0.915, ...ROOM_INPUTS.gym, stations: 2 },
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
        AutoMovieArchetypeEnvironmentFurnishing.gymKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 440, column: 9 },
          { room, aisle: 0.915, ...ROOM_INPUTS.gym, stations },
          1,
        ),
      );
    const crowded = compile(50);
    const faults = requireDrawnFaults(crowded);
    const error = faults.find(({ domain }) => domain === "compiler");
    assert.ok(error !== undefined && "feasible" in error);
    assert.equal(error.path, "$.entries.room.content.rows.bench.count");
    assert.ok(error.feasible?.kind === "range");
    assert.equal(error.feasible.minimum, 1);
    assert.equal(error.feasible.whole, true);
    assert.equal(error.feasible.unit, "");
    const fits = error.feasible.maximum!;
    assert.ok(fits >= 1);
    assert.ok(compile(fits).success);
    requireDrawnFaults(compile(fits + 1));
  });

  test("an office stands the filing cabinet and bookcase on their walls and reports more desks than fit", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 7 };
    const office = build(
      AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 460, column: 7 },
        { ...ROOM_INPUTS.office, room, aisle: 0.915, desks: 3 },
        1,
      ),
    );
    const filing = box(office, "filing");
    const bookcase = box(office, "bookcase");
    assert.ok(nclose(filing.min.x, -room.width / 2, 1e-9), "the filing cabinet meets the -x wall");
    assert.ok(nclose(bookcase.max.x, room.width / 2, 1e-9), "the bookcase's back meets the +x wall");
    const compile = (desks: number) =>
      attempt(
        AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 471, column: 9 },
          { ...ROOM_INPUTS.office, room, aisle: 0.915, desks },
          1,
        ),
      );
    const crowded = compile(50);
    const faults = requireDrawnFaults(crowded);
    const error = faults.find(({ domain }) => domain === "compiler");
    assert.ok(error !== undefined && "feasible" in error);
    assert.equal(error.path, "$.entries.room.content.rows.desk.count");
    assert.ok(error.feasible?.kind === "range");
    assert.equal(error.feasible.minimum, 1);
    assert.equal(error.feasible.whole, true);
    assert.equal(error.feasible.unit, "");
    const fits = error.feasible.maximum!;
    assert.ok(fits >= 1);
    assert.ok(compile(fits).success);
    requireDrawnFaults(compile(fits + 1));
  });

  test("repeated groups stand one aisle from the walls and from each other, and a wider aisle widens both", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 9, depth: 8 };
    /** The plan box around every piece of one gym station. */
    const station = (gym: IAutoMovieCompiledEnvironment, index: number): IBox => {
      const parts: IBox[] = ["", "/dumbbell-left", "/dumbbell-right"].map(
        (suffix: string): IBox => box(gym, `bench-${index}${suffix}`),
      );
      const pick = (axis: "x" | "z", end: "min" | "max"): number =>
        (end === "min" ? Math.min : Math.max)(...parts.map((part: IBox): number => part[end][axis]));
      return {
        min: { x: pick("x", "min"), y: 0, z: pick("z", "min") },
        max: { x: pick("x", "max"), y: 0, z: pick("z", "max") },
      };
    };
    for (const aisle of [0.915, 1.4]) {
      const gym = build(
        AutoMovieArchetypeEnvironmentFurnishing.gymKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 505, column: 9 },
          { room, aisle, ...ROOM_INPUTS.gym, stations: 2 },
          1,
        ),
      );
      const [first, second] = [station(gym, 1), station(gym, 2)];
      for (const group of [first, second]) {
        const walls: number[] = [
          group.min.x + room.width / 2,
          room.width / 2 - group.max.x,
          group.min.z + room.depth / 2,
          room.depth / 2 - group.max.z,
        ];
        assert.ok(Math.min(...walls) >= aisle - 1e-9, `aisle ${aisle}: ${walls}`);
      }
      const apart: number = Math.max(
        second.min.x - first.max.x,
        first.min.x - second.max.x,
        second.min.z - first.max.z,
        first.min.z - second.max.z,
      );
      assert.ok(apart >= aisle - 1e-9, `aisle ${aisle}: groups ${apart} apart`);
    }
  });

  test("a kit reports a row of no group by the row's count", (): void => {
    const empty = attempt(
      AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 532, column: 7 }, { ...ROOM_INPUTS.cafe, room: OFFICE, aisle: 0.915, tables: 0 }, 1),
    );
    const faults = requireDrawnFaults(empty);
    assert.deepEqual(
      faults.map(({ path }) => path),
      ["$.entries.room.content.rows.table.count"],
    );
  });

  test("an office chair's front meets its desk's front edge, and a cafe group keeps an aisle clear of the counter", (): void => {
    const office = build(
      AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 543, column: 7 }, { ...ROOM_INPUTS.office, room: OFFICE, aisle: 0.915, desks: 2 }, 1),
    );
    for (const index of [1, 2])
      assert.ok(
        nclose(box(office, `desk-${index}/chair`).min.z, box(office, `desk-${index}`).max.z, 1e-9),
        `chair ${index} meets its desk`,
      );
    const cafe = build(
      AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 551, column: 7 }, { ...ROOM_INPUTS.cafe, room: OFFICE, aisle: 0.915, tables: 2 }, 1),
    );
    // The approach: an aisle deep out of the counter's front, as wide as the
    // counter and at least an aisle wide, about its middle.
    const counter: IBox = box(cafe, "counter");
    const middle: number = (counter.min.x + counter.max.x) / 2;
    const half: number = Math.max(counter.max.x - counter.min.x, 0.915) / 2;
    const approach = {
      minX: middle - half,
      maxX: middle + half,
      minZ: counter.max.z,
      maxZ: counter.max.z + 0.915,
    };
    for (const index of [1, 2])
      for (const role of [`table-${index}`, `table-${index}/chair-near`, `table-${index}/chair-far`]) {
        const piece: IBox = box(cafe, role);
        const across: number =
          Math.min(piece.max.x, approach.maxX) - Math.max(piece.min.x, approach.minX);
        const along: number =
          Math.min(piece.max.z, approach.maxZ) - Math.max(piece.min.z, approach.minZ);
        assert.ok(across <= 1e-9 || along <= 1e-9, `${role} enters the counter's approach`);
      }
  });

  test("a furnished room hangs a wall piece at its stated elevation and reports repeated or empty clearances by name", (): void => {
    const panel = cube("panel", 1, 0.6, 0.05);
    const hung = build(
      AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
        room: { type: "size", width: 4, depth: 4 },
        pieces: [
          { id: "board", model: panel, relation: { type: "wall", wall: "+x", along: { align: "start" }, elevation: 1.2 } },
        ],
      }),
    );
    const board: IBox = box(hung, "board");
    assert.ok(nclose(board.min.y, 1.2, 1e-9), `${board.min.y}`);
    assert.ok(nclose(board.max.x, 2, 1e-9), "its back meets the +x wall");
    const faulty = attempt(
      AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
        room: { type: "size", width: 4, depth: 4 },
        pieces: [
          {
            id: "board",
            model: panel,
            relation: { type: "wall", wall: "-z", along: { align: "start" } },
            clear: [
              { name: "reach", side: "front", depth: 0.5 },
              { name: "reach", side: "front", depth: 0.5 },
              { name: "none", side: "front", depth: 0 },
            ],
          },
        ],
      }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.deepEqual(
      faults.map(({ path }) => path),
      [
        "$.entries.room.content.pieces.board.clear.none.depth",
        "$.entries.room.content.pieces.board.clear.reach",
      ],
    );
  });

  test("a cafe of its author's own models seats the stated sides and keeps its stated approach", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 7 };
    const cafe = (approach: number) =>
      attempt(
        AutoMovieArchetypeEnvironmentFurnishing.cafeKit(HERE, {
          room,
          aisle: 0.915,
          tables: 2,
          counter: { source: cube("own-counter", 2, 1, 0.6) },
          table: { source: cube("own-table", 0.8, 0.75, 0.7) },
          chair: { source: cube("own-chair", 0.4, 0.9, 0.5) },
          seats: ["left", "right"],
          approach,
        }),
      );
    const made = cafe(2);
    assert.ok(made.success, JSON.stringify(made));
    const counter: IBox = box(made.value, "counter");
    assert.ok(nclose(counter.max.x - counter.min.x, 2, 1e-9), "the counter is the author's own");
    for (const index of [1, 2]) {
      const table: IBox = box(made.value, `table-${index}`);
      const left: IBox = box(made.value, `table-${index}/chair-left`);
      const right: IBox = box(made.value, `table-${index}/chair-right`);
      assert.ok(nclose(left.min.x, table.max.x, 1e-9), "the left chair meets the table's +X edge");
      assert.ok(nclose(right.max.x, table.min.x, 1e-9), "the right chair meets the table's -X edge");
      for (const piece of [table, left, right])
        assert.ok(
          Math.min(piece.max.x, counter.max.x) - Math.max(piece.min.x, counter.min.x) <= 1e-9 ||
            piece.min.z >= counter.max.z + 2 - 1e-9,
          "a group enters the stated approach",
        );
    }
    assert.deepEqual(
      made.value.placements.filter(({ id }) => /chair-(near|far)$/.test(id)).map(({ id }) => id),
      [],
    );
    const deep = cafe(7);
    const faults = requireDrawnFaults(deep);
    assert.ok(faults.some(({ reason }) => /service approach/.test(reason)), JSON.stringify(faults));
  });

  test("a bedroom of its author's own models keeps the stated floor beside the bed and before the wardrobe", (): void => {
    const bedroom = (
      width: number,
      change: Partial<AutoMovieArchetypeEnvironmentFurnishing.IBedroomKitParams> = {},
    ) =>
      attempt(
        AutoMovieArchetypeEnvironmentFurnishing.bedroomKit(HERE, {
          room: { type: "size", width, depth: 4.2 },
          bed: { source: cube("own-bed", 1.6, 0.5, 2) },
          wardrobe: { source: cube("own-wardrobe", 1, 2, 0.6) },
          chest: { source: cube("own-chest", 0.8, 0.8, 0.5) },
          chestGap: 0.1,
          bedSide: { depth: 0.5, width: 1 },
          approach: { depth: 1, width: 0.6 },
          ...change,
        }),
      );
    const made = bedroom(2.7);
    assert.ok(made.success, JSON.stringify(made));
    const bed: IBox = box(made.value, "bed");
    assert.ok(nclose(bed.max.x - bed.min.x, 1.6, 1e-9), "the bed is the author's own");
    for (const [faulty, name] of [
      [bedroom(2.5), /side/],
      [bedroom(2.7, { bedSide: undefined }), /side/],
      [bedroom(2.7, { approach: { depth: 1.8, width: 0.6 } }), /forward approach/],
    ] as const) {
      const faults = requireDrawnFaults(faulty);
      assert.ok(faults.some(({ reason }) => name.test(reason)), JSON.stringify(faults));
    }
  });

  test("an office's filing cabinet stands off its corner by the width its author keeps free", (): void => {
    for (const width of [1, 1.6]) {
      const office = build(
        AutoMovieArchetypeEnvironmentFurnishing.officeKit(HERE, {
          room: OFFICE,
          aisle: 0.915,
          desks: 1,
          desk: { source: cube("own-desk", 1.4, 0.75, 0.7) },
          chair: { source: cube("own-chair", 0.5, 0.9, 0.5) },
          filing: { source: cube("own-filing", 0.45, 1.3, 0.6) },
          bookcase: { source: cube("own-bookcase", 0.9, 1.8, 0.3) },
          approach: { depth: 0.8, width },
        }),
      );
      const filing: IBox = box(office, "filing");
      assert.ok(
        nclose(Math.abs((filing.min.z + filing.max.z) / 2), (OFFICE.depth - width) / 2, 1e-9),
        `${filing.min.z} to ${filing.max.z} for ${width} m`,
      );
    }
  });

  test("a gym lays each weight the stated reach from the bench", (): void => {
    const gym = build(
      AutoMovieArchetypeEnvironmentFurnishing.gymKit(HERE, {
        room: OFFICE,
        aisle: 0.915,
        stations: 2,
        bench: { source: cube("own-bench", 0.4, 0.45, 1.2) },
        dumbbell: { source: cube("own-weight", 0.15, 0.15, 0.3) },
        reach: 0.25,
      }),
    );
    for (const index of [1, 2]) {
      const bench: IBox = box(gym, `bench-${index}`);
      const left: IBox = box(gym, `bench-${index}/dumbbell-left`);
      const right: IBox = box(gym, `bench-${index}/dumbbell-right`);
      assert.ok(nclose(left.min.x - bench.max.x, 0.25, 1e-9), `station ${index}: left weight`);
      assert.ok(nclose(bench.min.x - right.max.x, 0.25, 1e-9), `station ${index}: right weight`);
    }
  });

  test("a living room of its author's own models spaces its armchairs apart from the table's gap", (): void => {
    const living = build(
      AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(HERE, {
        room: { type: "size", width: 6, depth: 6 },
        sofa: { source: cube("own-sofa", 2, 0.8, 0.9) },
        coffee: { source: cube("own-coffee", 1, 0.4, 0.6) },
        armchair: { source: cube("own-armchair", 0.8, 0.8, 0.8) },
        bookcase: { source: cube("own-bookcase", 0.9, 1.8, 0.3) },
        tableGap: 0.45,
        armchairGap: 0.9,
      }),
    );
    const coffee: IBox = box(living, "coffee");
    const left: IBox = box(living, "armchair-left");
    const right: IBox = box(living, "armchair-right");
    assert.ok(nclose(right.min.x - left.max.x, 0.9, 1e-9), "the armchairs stand as far apart as stated");
    assert.ok(nclose(left.min.z - coffee.max.z, 0.45, 1e-9), "the table keeps its own gap");
  });

  test("a kitchen of its author's own models leaves each as high as it is", (): void => {
    const kitchen = build(
      AutoMovieArchetypeEnvironmentFurnishing.kitchenKit(HERE, {
        room: { type: "size", width: 8, depth: 4 },
        refrigerator: { source: cube("own-refrigerator", 0.7, 1.8, 0.7) },
        counter: { source: cube("own-counter", 1.2, 0.8, 0.6) },
        range: { source: cube("own-range", 0.6, 0.9, 0.6) },
        counterHeight: 0.914,
        workAisle: 1.1,
      }),
    );
    for (const [role, height] of [
      ["refrigerator", 1.8],
      ["counter-1", 0.8],
      ["range", 0.9],
      ["counter-2", 0.8],
    ] as const)
      assert.ok(nclose(box(kitchen, role).max.y, height, 1e-9), role);
  });

  test("a prop publishes each model affordance as an anchor under its occurrence and leaves unstated articulation null", (): void => {
    const table = AutoMovieArchetypeTable.create({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 615, column: 19 },  kind: "dining", mass: 34 }, 1);
    const sites = requireArchetypeFixture(environmentCompiler.model.product(table, { type: "affordances" }));
    const object = AutoMovieArchetypeEnvironmentFurnishing.prop({
      model: table,
    });
    const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 667, column: 20 },
      id: "dining",
      entries: [
        {
          id: "table",
          place: { offset: { x: 1, y: 0, z: 2 } },
          type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 673, column: 11 }, content: object,
        },
      ],
    });
    assert.ok(placed.success, JSON.stringify(placed));
    for (const affordance of sites)
      assert.ok(
        environmentAnchor(placed.value, "table", affordance.id),
        `table/${affordance.id} is an anchor`,
      );
    assert.deepEqual(
      requireArchetypeFixture(environmentCompiler.environment.props(placed.value)).map(({ node, articulation }) => [node, articulation]),
      [["dining/table", null]],
    );
    assert.ok(
      nclose(
        environmentAnchor(placed.value, "table", "stack").position.x,
        1 + sites.find(({ id }) => id === "stack")!.frame.translation.x,
        1e-9,
      ),
    );
    assert.ok(
      nclose(
        environmentAnchor(placed.value, "table", "stack").position.z,
        2 + sites.find(({ id }) => id === "stack")!.frame.translation.z,
        1e-9,
      ),
    );
    const bare = AutoMovieArchetypeEnvironmentFurnishing.prop({
      model: cube("bare"),
    });
    const alone = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 704, column: 19 },
      id: "bare",
      entries: [{ id: "bare", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 706, column: 31 }, content: bare }],
    });
    assert.ok(alone.success, JSON.stringify(alone));
    assert.deepEqual(
      requireArchetypeFixture(environmentCompiler.environment.anchors(alone.value)).filter(({ path }) => path.length > 1),
      [],
    );
  });

  test("a prop's stated placement keeps its clearance free of another prop, and without it the same stand is admitted", (): void => {
    const chest = (placement?: IAutoMoviePropPlacement) =>
      AutoMovieArchetypeEnvironmentFurnishing.prop({
        model: cube("chest"),
        ...(placement === undefined ? {} : { placement }),
      });
    const swing: IAutoMoviePropPlacement = {
      relations: [],
      footprint: null,
      clearance: [
        {
          id: "swing",
          min: { x: -0.1, y: 0, z: 0.1 },
          max: { x: 0.1, y: 0.2, z: 0.6 },
        },
      ],
    };
    const stand = (placement: IAutoMoviePropPlacement | undefined, z: number) =>
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 733, column: 7 },
        id: "hall",
        entries: [
          { id: "chest", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 736, column: 26 }, content: chest(placement) },
          {
            id: "crate",
            place: { offset: { x: 0, y: 0, z } },
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 740, column: 13 }, content: AutoMovieArchetypeEnvironmentFurnishing.prop({
              model: cube("crate"),
            }),
          },
        ],
      });
    const blocked = stand(swing, 0.3);
    const faults = requireDrawnFaults(blocked);
    assert.ok(
      faults.some(({ reason }) =>
        reason.includes('clearance "swing" intersects staged prop "hall/crate"'),
      ),
      JSON.stringify(faults),
    );
    const clear = stand(swing, 0.8);
    assert.ok(clear.success, JSON.stringify(clear));
    const unstated = stand(undefined, 0.3);
    assert.ok(unstated.success, JSON.stringify(unstated));
  });

  test("a furnished room meets the four walls inward", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 6 };
    const table = cube("box", 1, 1, 0.6);
    const made = AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
      room,
      pieces: ([["north", "+z"], ["east", "+x"], ["south", "-z"], ["west", "-x"]] as const).map(([id, wall]) => ({
        id, model: table, relation: { type: "wall", wall, along: { align: "start" } },
      })),
    });
    const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 799, column: 20 },
      id: "flat",
      entries: [{ id: "room", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.rooms.test.ts", line: 801, column: 31 }, content: made }],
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
    // Each piece's front, its local +Z, faces into the room.
    for (const [role, inward] of [
      ["north", { x: 0, y: 0, z: -1 }],
      ["east", { x: -1, y: 0, z: 0 }],
      ["south", { x: 0, y: 0, z: 1 }],
      ["west", { x: 1, y: 0, z: 0 }],
    ] as const) {
      const front: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        environmentAnchor(placed.value, "room", role).rotation,
        { x: 0, y: 0, z: 1 },
      );
      assert.ok(
        nclose(front.x, inward.x, 1e-9) && nclose(front.z, inward.z, 1e-9),
        `${role} faces ${JSON.stringify(front)}`,
      );
    }
  });
});
