import { AutoMovieCoreEntity, AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieMotionBranch,
  IAutoMovieMotionMoved,
  IAutoMovieMotionTravelSway,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { movementRig } from "../../../test/motions/movementRig";
import type { MovementError } from "../MovementError";
import type { MovementResult } from "../MovementResult";
import { prepareEntityMovement } from "../prepareEntityMovement";

const { ORIGIN, bone, entity, revolute } = movementRig;

describe("prepareSwayTravel", () => {
  test("a limb carries its twig and the stalk on it, each by its own bend", () => {
    const body: Body = only(play(tree(), GUSTS, CHAIN));
    const { pose } = AutoMovieCoreEntity.prepare(body.entity!);
    for (const t of [0, 0.7, 3.1, 12]) {
      const { travels } = body.pose(t);
      const { links } = pose(body.pose(t));
      // All hinges bend in one plane, so each world lean is the sum below it.
      let lean: number = 0;
      let base: IAutoMovieVector3 = ORIGIN.position;
      for (const { link, branch } of CHAIN) {
        lean += REST[link]! + travels[link]!;
        const { position, rotation } = links[link]!;
        const along: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          rotation,
          { x: 1, y: 0, z: 0 },
        );
        const angle: number = lean * AutoMovieCoreQuaternion.DEG2RAD;
        near(along, { x: Math.sin(angle), y: Math.cos(angle), z: 0 });
        near(position, base);
        base = {
          x: position.x + branch.length * along.x,
          y: position.y + branch.length * along.y,
          z: position.z + branch.length * along.z,
        };
      }
    }
  });

  test("what a branch carries or hangs on changes no branch's own angle", () => {
    const whole: Body = only(play(tree(), GUSTS, CHAIN));
    const limb: Body = only(play(tree(["twig", "stalk"]), GUSTS, [CHAIN[0]!]));
    const twig: Body = only(play(tree(["limb", "stalk"]), GUSTS, [CHAIN[1]!]));
    const turned: Body = only(play(tree(), GUSTS, [...CHAIN].reverse()));
    const order: readonly number[] = [5, 0.2, 9, 0.2, 3];
    for (const t of order) {
      const travels = whole.pose(t).travels;
      assert.equal(limb.pose(t).travels.limb, travels.limb);
      assert.equal(twig.pose(t).travels.twig, travels.twig);
      for (const { link } of CHAIN)
        assert.equal(turned.pose(t).travels[link], travels[link]);
    }
    // Nothing is kept from the second read before.
    const sought = new Map(order.map((t) => [t, whole.pose(t)]));
    for (const t of [...sought.keys()].sort((a, b) => a - b))
      assert.deepEqual(whole.pose(t), sought.get(t));
  });

  test("a twig moves quicker than the limb it stands on", () => {
    const body: Body = only(play(tree(), GUSTS, CHAIN));
    const swings = (link: string): number => {
      const values: number[] = Array.from(
        { length: 60_000 },
        (_, i) => body.pose(i / 1000).travels[link]!,
      );
      // Each turn back is one peak or trough.
      return values.filter(
        (value, i) =>
          i > 0 &&
          i < values.length - 1 &&
          (value - values[i - 1]!) * (values[i + 1]! - value) < 0,
      ).length;
    };
    assert.ok(swings("twig") > swings("limb"));
  });

  test("still air bends nothing and steady wind holds every branch downwind", () => {
    const still: Body = only(play(tree(), { mean: ORIGIN.position }, CHAIN));
    const steady: Body = only(play(tree(), { mean: GUSTS.mean }, CHAIN));
    for (const { link } of CHAIN) {
      assert.equal(still.pose(4).travels[link], 0);
      const lean: number = steady.pose(0).travels[link]!;
      assert.ok(lean > 0);
      assert.equal(steady.pose(30).travels[link], lean);
    }
  });

  test("a branch is refused where what carries it can turn too far", () => {
    const soft = (stiffness: number): MovementResult<IAutoMovieMotionMoved> =>
      play(tree(["stalk"]), GUSTS, [
        { link: "limb", branch: { ...CHAIN[0]!.branch, stiffness } },
        CHAIN[1]!,
      ]);
    only(soft(8e9));
    const found: MovementError = finding(soft(1e8));
    assert.equal(found.path, "$input.travels[0].branches[1].link");
    // Alone, the soft limb has nothing whose load it would mistake.
    only(play(
      tree(["twig", "stalk"]),
      GUSTS,
      [{ link: "limb", branch: { ...CHAIN[0]!.branch, stiffness: 1e8 } }],
    ));
  });

  test("a joint left free, a root, a narrow hinge and a second beam are refused", () => {
    const [limb, twig, stalk] = CHAIN;
    assert.equal(
      finding(play(tree(), GUSTS, [limb!, twig!])).path,
      "$input.travels[0].branches",
    );
    for (const [branches, at] of [
      [[{ ...limb!, link: "trunk" }, twig!, stalk!], 0],
      [[limb!, { ...twig!, link: "nest" }, stalk!], 1],
      [[limb!, twig!, stalk!, twig!], 3],
    ] as const)
      assert.equal(
        finding(play(tree(), GUSTS, branches)).path,
        `$input.travels[0].branches[${at}].link`,
      );
    const narrow: IAutoMovieEntity<string> = tree();
    narrow.rig.bones = narrow.rig.bones.map((own) =>
      own.bone === "twig" ? { ...own, joint: revolute(AXIS, -60, 60) } : own,
    );
    assert.equal(
      finding(play(narrow, GUSTS, CHAIN)).path,
      "$input.travels[0].branches[1].link",
    );
  });
});

type Body = IAutoMovieMotionMoved.IBody;

/** Turns +X down toward the model's +X from upright. */
const AXIS: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };

const GUSTS: IAutoMovieWind = {
  mean: { x: 8, y: 0, z: 0 },
  gusts: { intensity: 0.2, length: 20, seed: "grove" },
};

const CHAIN: readonly IAutoMovieMotionTravelSway.IHinge[] = [
  { link: "limb", branch: beam(2, 0.03, 0.01, 0.5) },
  { link: "twig", branch: beam(0.5, 0.005, 0.002, 0.05) },
  { link: "stalk", branch: beam(0.1, 0.001, 0.0008, 0.002) },
];

/** How far each link leans from the one it stands on at rest, degrees. */
const REST: Readonly<Record<string, number>> = { limb: 10, twig: 25, stalk: -40 };

function beam(
  length: number,
  radius: number,
  tip: number,
  leaves: number,
): IAutoMovieMotionBranch {
  return { length, radius, tip, stiffness: 8e9, density: 700, leaves, damping: 0.1 };
}

/** A limb on a fixed trunk, a twig at its tip and a stalk at the twig's. */
function tree(fixed: readonly string[] = []): IAutoMovieEntity<string> {
  const turned = (
    link: string,
    parent: string,
    at: IAutoMovieVector3,
    degrees: number,
  ): IAutoMovieArticulatedRig.IBone<string> => {
    const own = bone(
      link,
      parent,
      at,
      fixed.includes(link) ? { type: "fixed" } : revolute(AXIS, -120, 120),
    );
    return {
      ...own,
      rest: {
        ...own.rest,
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle(AXIS)(degrees),
      },
    };
  };
  return entity("tree", [
    bone("trunk", null, ORIGIN.position, { type: "fixed" }),
    turned("limb", "trunk", ORIGIN.position, REST.limb! - 90),
    turned("twig", "limb", { x: 2, y: 0, z: 0 }, REST.twig!),
    turned("stalk", "twig", { x: 0.5, y: 0, z: 0 }, REST.stalk!),
  ]);
}

function play(
  moved: IAutoMovieEntity<string>,
  wind: IAutoMovieWind,
  branches: readonly IAutoMovieMotionTravelSway.IHinge[],
): MovementResult<IAutoMovieMotionMoved> {
  return prepareEntityMovement(
    {
      type: "entity",
      entity: moved,
      travels: [{ type: "sway", branches, wind }],
    },
    (): never => assert.fail("the movement names no other movement"),
  );
}

function only(result: MovementResult<IAutoMovieMotionMoved>): Body {
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  assert.equal(result.value.bodies.length, 1);
  return result.value.bodies[0]!;
}

function finding(result: MovementResult<IAutoMovieMotionMoved>): MovementError {
  assert.ok(!result.success);
  return result.errors[0]!;
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(
      Math.abs(actual[axis] - expected[axis]) < 1e-9,
      `${axis}: ${actual[axis]} is not ${expected[axis]}`,
    );
}
