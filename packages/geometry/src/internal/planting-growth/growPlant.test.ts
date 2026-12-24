import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieModelShapePattern,
  IAutoMoviePlantingBranch,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingOrgan,
  IAutoMoviePlantingOrganPlace,
  IAutoMoviePlantingState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { plantingRecipe } from "../test/render/plantingRecipe";
import { growPlant } from "./growPlant";
import { plantingStateDigest } from "./plantingStateDigest";

type Growth = IAutoMoviePlantingDomain["growth"];

const near = (a: number, b: number, tolerance: number = 1e-12): boolean => Math.abs(a - b) <= tolerance;
const close = (a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number = 1e-12): boolean =>
  near(a.x, b.x, tolerance) && near(a.y, b.y, tolerance) && near(a.z, b.z, tolerance);
const span = ({ start, end }: Pick<IAutoMoviePlantingBranch, "start" | "end">): number =>
  Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
const named = (state: IAutoMoviePlantingState, id: string): IAutoMoviePlantingBranch | undefined =>
  state.branches.find((branch): boolean => branch.id === id);

/** All that a plant bears, organ after organ. */
const borne = (state: IAutoMoviePlantingState): IAutoMoviePlantingOrganPlace[] =>
  state.organs.flatMap(({ places }) => places);

/** The fern with other fields of its growth. */
const fern = (growth: Partial<Growth>, rest: Partial<IAutoMoviePlantingDomain> = {}): IAutoMoviePlantingDomain =>
  plantingRecipe({ ...rest, growth: { ...plantingRecipe().growth, ...growth } });

/** The fern whose trunk, the only kind of limb, has other fields. */
const trunked = (
  trunk: Partial<IAutoMovieModelShapePattern.ILimb>,
  growth: Partial<Growth> = {},
  rest: Partial<IAutoMoviePlantingDomain> = {},
): IAutoMoviePlantingDomain =>
  fern({ limbs: { trunk: { ...plantingRecipe().growth.limbs.trunk!, ...trunk } }, ...growth }, rest);

/** An upright 2 m stem of radius 0.1 that a stem of half its size carries on. */
const reed = (rounds: number, stage: number = 1, rest: Partial<Growth> = {}, maxBranches: number = 10): IAutoMoviePlantingDomain =>
  trunked(
    { length: 2, bears: [{ id: "up", limb: "trunk", start: 1, size: 0.5 }] },
    { radius: 0.1, rounds, age: { stage, onset: 0 }, ...rest },
    { id: "reed", budget: { maxBranches, maxOrgans: 0 } },
  );

/** A box from one metre under the origin to this height. */
const under = (top: number): NonNullable<Growth["within"]> =>
  ({ shape: { type: "box", width: 2, height: top + 1, depth: 2 }, at: { y: (top - 1) / 2 } });

test("grows the full trunk at stage one and bounds it", () => {
  const { branches, bounds, ...rest } = growPlant(reed(1));
  assert.deepEqual(rest, { domain: "reed", stage: 1, organs: [] });
  assert.equal(branches.length, 1);
  const { start, end, ...trunk } = branches[0]!;
  assert.deepEqual(trunk, { id: "trunk", parent: null, level: 0, radiusStart: 0.1, radiusEnd: 0.05, pruned: false });
  assert.ok(close(start, { x: 0, y: 0, z: 0 }) && close(end, { x: 0, y: 2, z: 0 }));
  assert.ok(close(bounds!.min, { x: -0.1, y: 0, z: -0.1 }) && close(bounds!.max, { x: 0.1, y: 2, z: 0.1 }));
});

test("extends by the stage and grows nothing at stage zero", () => {
  assert.ok(close(growPlant(reed(1, 0.5)).branches[0]!.end, { x: 0, y: 1, z: 0 }));
  const bare: IAutoMoviePlantingState = growPlant(reed(1, 0));
  assert.deepEqual([bare.branches, bare.bounds, bare.stage], [[], null, 0]);
});

test("carries a limb on at its end as thick as it ends", () => {
  const { start, end, ...child } = growPlant(reed(2)).branches[1]!;
  assert.deepEqual(child, { id: "trunk/up", parent: "trunk", level: 1, radiusStart: 0.05, radiusEnd: 0.025, pruned: false });
  assert.ok(close(start, { x: 0, y: 2, z: 0 }) && close(end, { x: 0, y: 3, z: 0 }));
});

test("cuts a branch where it leaves the form it is trimmed to and grows no child past the cut", () => {
  const { branches } = growPlant(reed(2, 1, { within: under(1.5) }));
  assert.deepEqual(branches.map(({ id, pruned }) => [id, pruned]), [["trunk", true]]);
  assert.ok(close(branches[0]!.end, { x: 0, y: 1.5, z: 0 }));
});

test("keeps what grew up to the declared cap and tells the first limb left out", () => {
  const cut: IAutoMoviePlantingState = growPlant(reed(2, 1, {}, 1));
  assert.deepEqual(cut.branches, growPlant(reed(1)).branches);
  assert.deepEqual(cut.findings?.map(({ path, value }) => [path, value]), [["$input.budget.maxBranches", 1]]);
  assert.match(cut.findings![0]!.reason, /"trunk\/up"/);
  // At its cap exactly nothing is missed.
  assert.equal(growPlant(reed(2, 1, {}, 2)).findings, undefined);
});

test("makes each section of a limb a branch on the one before and spreads its organs over the whole limb", () => {
  const leaf: IAutoMoviePlantingOrgan = { id: "leaf", density: 2, minLevel: 0, size: { x: 0.1, y: 0.1, z: 0.1 }, scaleJitter: 0, rollJitter: 0 };
  const state: IAutoMoviePlantingState = growPlant(trunked({ sections: 3 }, { rounds: 2 }, { organs: [leaf] }));
  assert.deepEqual(state.branches.slice(0, 4).map(({ id, parent, level }) => [id, parent, level]), [
    ["trunk", null, 0], ["trunk~1", "trunk", 0], ["trunk~2", "trunk~1", 0],
    // The limb at the middle stands on the second section.
    ["trunk/a", "trunk~1", 1],
  ]);
  assert.equal(named(state, "trunk/b")!.parent, "trunk~2");
  assert.deepEqual(named(state, "trunk")!.end, named(state, "trunk~1")!.start);
  // Two leaves on the metre of the trunk, not a leaf for each section that holds one.
  const own = borne(state).filter(({ id }): boolean => id.startsWith("trunk:"));
  assert.deepEqual(own.map(({ id, branch }) => [id, branch]), [["trunk:leaf#0", "trunk"], ["trunk:leaf#1", "trunk~2"]]);
  assert.ok(near(own[0]!.translation.y, 0.25) && near(own[1]!.translation.y, 0.75));
});

describe("the default fern's growth stages", () => {
  // e(l) = clamp((stage - onset l) / (1 - onset (rounds - 1)), 0, 1): with three
  // rounds and onset 1/4, e(0) = 2 stage, e(1) = 2 stage - 1/2, e(2) = 2 stage - 1.
  const at = (stage: number): IAutoMoviePlantingState => growPlant(fern({ age: { stage, onset: 0.25 } }));
  const root: number = 0.5 / Math.SQRT2;

  test("emerges only a half-length trunk at a quarter stage", () => {
    const young: IAutoMoviePlantingState = at(0.25);
    assert.deepEqual(young.branches.map(({ id }) => id), ["trunk"]);
    assert.ok(close(young.branches[0]!.end, { x: 0, y: 0.5, z: 0 }));
  });

  test("completes the trunk and half-extends the first order at half stage", () => {
    const half: IAutoMoviePlantingState = at(0.5);
    assert.deepEqual(half.branches.map(({ id }) => id), ["trunk", "trunk/a", "trunk/b"]);
    assert.ok(close(half.branches[0]!.end, { x: 0, y: 1, z: 0 }));
    assert.ok(close(half.branches[1]!.start, { x: 0, y: 0.5, z: 0 }));
    assert.ok(close(half.branches[1]!.end, { x: root / 2, y: 0.5 + root / 2, z: 0 }));
  });

  test("grows all seven limbs at full stage", () => {
    const grown: IAutoMoviePlantingState = at(1);
    assert.deepEqual(grown.branches.map(({ level }) => level), [0, 1, 1, 2, 2, 2, 2]);
    assert.ok(close(named(grown, "trunk/a")!.end, { x: root, y: 0.5 + root, z: 0 }));
    assert.ok(close(named(grown, "trunk/b")!.end, { x: -root, y: 1 + root, z: 0 }));
    // Without an age it is fully grown too.
    const { age: _age, ...growth } = plantingRecipe().growth;
    assert.deepEqual(growPlant(plantingRecipe({ growth })), grown);
  });

  test("never shrinks its branch count or trunk over eleven stages", () => {
    const stages: IAutoMoviePlantingState[] = Array.from({ length: 11 }, (_: unknown, index: number): IAutoMoviePlantingState => at(index / 10));
    for (let index: number = 1; index < stages.length; ++index) {
      const [now, before] = [stages[index]!, stages[index - 1]!];
      assert.ok(now.branches.length >= before.branches.length);
      if (before.branches.length !== 0) assert.ok(span(now.branches[0]!) >= span(before.branches[0]!));
    }
  });
});

test("keeps a limb's share of what bears it at the fork, so a lower one is the thicker", () => {
  const bears = [0.25, 0.5, 1].map((start, index): IAutoMovieModelShapePattern.IBearing =>
    ({ id: `c${index}`, limb: "trunk", start, angle: 45, size: 0.5, radius: 0.8 }));
  for (const within of [undefined, under(1.05)]) {
    const state: IAutoMoviePlantingState = growPlant(trunked({ bears }, { ...(within && { within }) }));
    for (const child of state.branches.slice(1)) {
      const parent: IAutoMoviePlantingBranch = named(state, child.parent!)!;
      const share: number = span({ start: parent.start, end: child.start }) / span(parent);
      const there: number = parent.radiusStart + (parent.radiusEnd - parent.radiusStart) * share;
      assert.ok(near(child.radiusStart / there, 0.8, 1e-9), child.id);
    }
  }
});

describe("the default fern's foliage", () => {
  const PLAIN: IAutoMoviePlantingOrgan = { id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 };
  const leafed = (...organs: IAutoMoviePlantingOrgan[]): IAutoMoviePlantingState => growPlant(plantingRecipe({ organs }));
  const unit = (q: IAutoMovieQuaternion): boolean => near(Math.hypot(q.x, q.y, q.z, q.w), 1);
  const on = (state: IAutoMoviePlantingState, branch: string): number => borne(state).filter((leaf): boolean => leaf.branch === branch).length;

  test("bears floor(density x length) leaves on each limb from the minimum level", () => {
    const plain: IAutoMoviePlantingState = leafed(PLAIN);
    assert.equal(borne(leafed()).length, 0);
    // Two 0.5 m limbs of the first order bear 2 each, four 0.25 m ones of the second 1 each.
    assert.deepEqual([borne(plain).length, on(plain, "trunk/a"), on(plain, "trunk/a/a"), on(plain, "trunk")], [8, 2, 1, 0]);
    assert.equal(on(leafed({ ...PLAIN, minLevel: 0 }), "trunk"), 4);
  });

  test("places a leaf by a full transform carrying the blade's +y onto its branch by the shortest arc", () => {
    const [first] = borne(leafed(PLAIN));
    // At (k + 1/2)/n = 1/4 of the 45-degree branch: (0, 0.5, 0) + 0.125 (1, 1, 0)/sqrt 2.
    const step: number = 0.125 / Math.SQRT2;
    assert.deepEqual([first!.branch, first!.id], ["trunk/a", "trunk/a:leaf#0"]);
    assert.ok(close(first!.translation, { x: step, y: 0.5 + step, z: 0 }));
    // (0, 0, -sin 22.5 degrees, cos 22.5 degrees).
    const expected: number[] = [0, 0, -Math.sqrt((1 - Math.SQRT1_2) / 2), Math.sqrt((1 + Math.SQRT1_2) / 2)];
    assert.ok([first!.rotation.x, first!.rotation.y, first!.rotation.z, first!.rotation.w].every((value: number, axis: number): boolean => near(value, expected[axis]!)));
    assert.deepEqual(first!.scale, PLAIN.size);
  });

  test("varies seeded scale and roll inside the declared jitter, keeping unit rotations", () => {
    const varied = borne(leafed({ ...PLAIN, scaleJitter: 0.5, rollJitter: 1 }));
    assert.ok(new Set(varied.map((leaf): number => leaf.scale.y)).size > 1);
    assert.ok(varied.every((leaf): boolean => leaf.scale.y >= 0.05 && leaf.scale.y <= 0.15));
    assert.ok(new Set(varied.map((leaf): number => leaf.rotation.w)).size > 1);
    assert.ok(varied.every((leaf): boolean => unit(leaf.rotation)));
  });

  test("grows each organ as it grows alone, in the recipe's order and from streams of its own", () => {
    const leaf: IAutoMoviePlantingOrgan = { ...PLAIN, density: 8, scaleJitter: 0.5, rollJitter: 1 };
    const fruit: IAutoMoviePlantingOrgan = { ...leaf, id: "fruit", density: 4 };
    const both: IAutoMoviePlantingState = leafed(leaf, fruit);
    assert.deepEqual(both.organs, [leafed(leaf).organs[0], leafed(fruit).organs[0]]);
    const other: IAutoMoviePlantingState = leafed({ ...leaf, id: "blossom" });
    assert.notDeepEqual(borne(other).map(({ rotation }) => rotation), both.organs[0]!.places.map(({ rotation }) => rotation));
    // At the cap all of them are thinned by one share.
    const cut: IAutoMoviePlantingState = growPlant(plantingRecipe({ organs: [leaf, fruit], budget: { maxBranches: 64, maxOrgans: borne(both).length / 2 } }));
    assert.deepEqual(cut.organs.map(({ places }) => places.length), both.organs.map(({ places }) => places.length / 2));
  });
});

describe("the default fern in a form it is trimmed to", () => {
  const free: IAutoMoviePlantingState = growPlant(plantingRecipe());
  const forms: Readonly<Record<string, NonNullable<Growth["within"]>>> = {
    box: under(0.75),
    cylinder: { shape: { type: "cylinder", radius: 1, height: 1.5 }, at: { x: 0.1 } },
  };

  test("cuts the trunk where it leaves any closed form and drops the limb that would stand past the cut", () => {
    for (const within of Object.values(forms)) {
      const cut: IAutoMoviePlantingState = growPlant(fern({ within }));
      assert.ok(close(cut.branches[0]!.end, { x: 0, y: 0.75, z: 0 }, 1e-9));
      assert.equal(cut.branches[0]!.pruned, true);
      // "a" stands at half height and survives; "b" would stand at the tip.
      assert.ok(close(named(cut, "trunk/a")!.start, { x: 0, y: 0.5, z: 0 }));
      assert.equal(named(cut, "trunk/b"), undefined);
      assert.equal(plantingStateDigest(growPlant(fern({ within }))), plantingStateDigest(cut));
      assert.notEqual(plantingStateDigest(cut), plantingStateDigest(free));
    }
  });

  test("grows nothing, with null bounds, when the base lies outside", () => {
    const missed: IAutoMoviePlantingState = growPlant(fern({ within: { ...forms.box!, at: { x: 4 } } }));
    assert.deepEqual([missed.branches.length, missed.bounds], [0, null]);
  });

  test("cuts and flags nothing when the whole plant fits", () => {
    const roomy = growPlant(fern({ within: { shape: { type: "box", width: 8, height: 8, depth: 8 } } }));
    assert.deepEqual(roomy, free);
  });

  test("tells a form that cannot be built and grows untrimmed", () => {
    const told: IAutoMoviePlantingState = growPlant(fern({ within: { shape: { type: "box", width: 0, height: 1, depth: 1 } } }));
    assert.deepEqual(told.branches, free.branches);
    assert.deepEqual(told.findings?.map(({ path }) => path), ["$input.growth.within"]);
  });
});

describe("the default fern's seeded determinism", () => {
  /** The fern with every seeded decision live. */
  const vary: IAutoMovieModelShapePattern.ILimbVariation = { size: 0.4, angle: 20, turn: 30 };
  const [a, b] = plantingRecipe().growth.limbs.trunk!.bears!.map((bearing) => ({ ...bearing, vary }));
  const jittered = (seed: number, bears: readonly IAutoMovieModelShapePattern.IBearing[] = [a!, b!]): IAutoMoviePlantingDomain =>
    trunked({ bears, gnarl: 5 }, { seed, pull: { direction: { x: 0, y: -1, z: 0 }, strength: 0.1 } }, {
      organs: [{ id: "leaf", density: 6, minLevel: 0, size: { x: 0.05, y: 0.125, z: 0.05 }, scaleJitter: 0.5, rollJitter: 1 }],
    });
  const once: IAutoMoviePlantingState = growPlant(jittered(7));

  test("derives the same state from equal recipes whatever their identity, and another one from another seed", () => {
    assert.deepEqual(growPlant(structuredClone(jittered(7))), once);
    assert.notEqual(plantingStateDigest(growPlant(jittered(8))), plantingStateDigest(once));
  });

  test("leaves a named limb and all it bears as they were when another is added, dropped or moved", () => {
    const held = (bears: readonly IAutoMovieModelShapePattern.IBearing[], id: string) => {
      const state: IAutoMoviePlantingState = growPlant(jittered(7, bears));
      // Every branch on the path of this limb alone, over both rounds below.
      const own = (branch: string): boolean => new RegExp(`^trunk(/${id})+$`).test(branch);
      return {
        branches: state.branches.filter((branch): boolean => own(branch.id)),
        leaves: borne(state).filter((leaf): boolean => own(leaf.branch)),
      };
    };
    const c: IAutoMovieModelShapePattern.IBearing = { ...a!, id: "c", start: 0.75 };
    for (const [kept, id] of [[a!, "a"], [b!, "b"]] as const) {
      const alone = held([kept], id);
      assert.equal(alone.branches.length, 2);
      assert.ok(alone.leaves.length > 0);
      for (const bears of [[a!, b!], [b!, a!], [c, a!, b!], [a!, c, b!]])
        assert.deepEqual(held(bears, id), alone);
    }
  });

  test("grows whole rounds first and thins the leaves of all limbs alike at the caps", () => {
    const leaves = (density: number, minLevel: number, maxOrgans: number): IAutoMoviePlantingDomain =>
      plantingRecipe({ organs: [{ id: "leaf", density, minLevel, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }], budget: { maxBranches: 64, maxOrgans } });
    const cut: IAutoMoviePlantingState = growPlant(plantingRecipe({ budget: { maxBranches: 3, maxOrgans: 512 } }));
    // The trunk and both of its limbs, none of the third round.
    assert.deepEqual(cut.branches, growPlant(plantingRecipe()).branches.slice(0, 3));
    const { findings, ...shape }: IAutoMoviePlantingState = cut;
    assert.deepEqual(findings?.map(({ path }) => path), ["$input.budget.maxBranches"]);
    // The digest is that of the shape, without what is told of it.
    assert.equal(plantingStateDigest(shape), plantingStateDigest(cut));

    // Two limbs ask two leaves each and four twigs one each: 8 in all.
    const whole: IAutoMoviePlantingState = growPlant(leaves(4, 1, 8));
    assert.deepEqual([borne(whole).length, whole.findings], [8, undefined]);
    const half: IAutoMoviePlantingState = growPlant(leaves(4, 1, 4));
    assert.equal(borne(half).length, 4);
    assert.deepEqual(half.findings?.map(({ path }) => path), ["$input.budget.maxOrgans"]);
    // A trillion leaves a metre allocate no more than the cap.
    assert.equal(borne(growPlant(leaves(1e12, 0, 16))).length, 16);
  });
});
