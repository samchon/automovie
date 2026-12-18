import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import {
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
});
