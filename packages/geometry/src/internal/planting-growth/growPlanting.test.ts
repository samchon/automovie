import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingOrgan,
  IAutoMoviePlantingOrganPlace,
  IAutoMoviePlantingState,
  IAutoMoviePruningEnvelope,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { plantingRecipe } from "../test/render/plantingRecipe";
import { growPlanting } from "./growPlanting";
import { plantingStateDigest } from "./plantingStateDigest";

/** All that a plant bears, organ after organ. */
function borne(state: IAutoMoviePlantingState): IAutoMoviePlantingOrganPlace[] {
  return state.organs.flatMap(({ places }) => places);
}

/** An upright 2 m trunk of radius 0.1 with one upright child at its tip. */
function recipe(
  levels: number,
  stage: number,
  pruning: IAutoMoviePruningEnvelope = { kind: "none" },
  maxBranches: number = 10,
): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "reed",
    units: "meter",
    seed: 4,
    structure: {
      levels,
      axis: { x: 0, y: 1, z: 0 },
      length: 2,
      radius: 0.1,
      lengthRatio: 0.5,
      radiusRatio: 0.5,
      children: [{ id: "up", direction: { x: 0, y: 1, z: 0 }, offset: 1 }],
      directionJitter: 0,
      lengthJitter: 0,
      gravitropism: 0,
    },
    growth: { stage, onset: 0 },
    pruning,
    organs: [],
    budget: { maxBranches, maxOrgans: 0 },
  };
}

test("grows the full trunk at stage one and bounds it", () => {
  assert.deepEqual(growPlanting(recipe(1, 1)), {
    domain: "reed",
    stage: 1,
    branches: [
      {
        id: "trunk",
        parent: null,
        level: 0,
        start: { x: 0, y: 0, z: 0 },
        end: { x: 0, y: 2, z: 0 },
        radiusStart: 0.1,
        radiusEnd: 0.05,
        pruned: false,
      },
    ],
    organs: [],
    bounds: { min: { x: -0.1, y: 0, z: -0.1 }, max: { x: 0.1, y: 2, z: 0.1 } },
  } satisfies IAutoMoviePlantingState);
});

test("extends by the stage and grows nothing at stage zero", () => {
  assert.deepEqual(growPlanting(recipe(1, 0.5)).branches[0]!.end, { x: 0, y: 1, z: 0 });
  const bare: IAutoMoviePlantingState = growPlanting(recipe(1, 0));
  assert.deepEqual(bare.branches, []);
  assert.equal(bare.bounds, null);
});

test("cuts a branch where it leaves the pruning box", () => {
  const trunk = growPlanting(
    recipe(1, 1, {
      kind: "box",
      min: { x: -1, y: -1, z: -1 },
      max: { x: 1, y: 1.5, z: 1 },
    }),
  ).branches[0]!;
  assert.deepEqual(trunk.end, { x: 0, y: 1.5, z: 0 });
  assert.equal(trunk.pruned, true);
});

test("grows a child from its offset along the parent at the length ratio", () => {
  const [trunk, child] = growPlanting(recipe(2, 1)).branches;
  assert.equal(trunk!.id, "trunk");
  assert.deepEqual(child, {
    id: "trunk/up",
    parent: "trunk",
    level: 1,
    start: { x: 0, y: 2, z: 0 },
    end: { x: 0, y: 3, z: 0 },
    radiusStart: 0.05,
    radiusEnd: 0.025,
    pruned: false,
  });
});

test("grows no child past a pruned parent's cut", () => {
  // The child emerges at 2 m, beyond the 1.5 m the trunk keeps.
  const branches = growPlanting(
    recipe(2, 1, {
      kind: "box",
      min: { x: -1, y: -1, z: -1 },
      max: { x: 1, y: 1.5, z: 1 },
    }),
  ).branches;
  assert.deepEqual(branches.map((branch) => branch.id), ["trunk"]);
});

test("keeps what grew up to the declared cap and tells the first branch left out", () => {
  const cut: IAutoMoviePlantingState = growPlanting(recipe(2, 1, { kind: "none" }, 1));
  assert.deepEqual(cut.branches, growPlanting(recipe(1, 1)).branches);
  assert.deepEqual(
    cut.findings?.map(({ path, value }) => [path, value]),
    [["$input.budget.maxBranches", 1]],
  );
  assert.match(cut.findings![0]!.reason, /"trunk\/up"/);
  // At its cap exactly nothing is missed.
  assert.equal(growPlanting(recipe(2, 1, { kind: "none" }, 2)).findings, undefined);
});

const near = (a: number, b: number, tolerance: number = 1e-6): boolean => Math.abs(a - b) <= tolerance;
const close = (a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number = 1e-6): boolean => near(a.x, b.x, tolerance) && near(a.y, b.y, tolerance) && near(a.z, b.z, tolerance);
const span = (branch: { start: IAutoMovieVector3; end: IAutoMovieVector3 }): number => Math.hypot(branch.end.x - branch.start.x, branch.end.y - branch.start.y, branch.end.z - branch.start.z);

describe("the default fern's growth stages", () => {
  // e(l) = clamp((stage - onset l) / (1 - onset (levels - 1)), 0, 1): with three
  // levels and onset 1/4, e(0) = 2 stage, e(1) = 2 stage - 1/2, e(2) = 2 stage - 1.
  const at = (stage: number): IAutoMoviePlantingState => growPlanting(plantingRecipe({ growth: { stage, onset: 0.25 } }));
  const root: number = 0.5 / Math.SQRT2;

  test("emerges nothing at stage zero and only a half-length trunk at a quarter stage", () => {
    const dormant: IAutoMoviePlantingState = at(0);
    assert.deepEqual([dormant.branches.length, borne(dormant).length, dormant.bounds, dormant.stage, dormant.domain], [0, 0, null, 0, "fern"]);
    const young: IAutoMoviePlantingState = at(0.25);
    assert.equal(young.branches.length, 1);
    const [trunk] = young.branches;
    assert.deepEqual([trunk!.id, trunk!.level, trunk!.parent, trunk!.pruned], ["trunk", 0, null, false]);
    assert.ok(close(trunk!.start, { x: 0, y: 0, z: 0 }) && close(trunk!.end, { x: 0, y: 0.5, z: 0 }));
  });

  test("completes the trunk and half-extends the first order at half stage", () => {
    const half: IAutoMoviePlantingState = at(0.5);
    assert.equal(half.branches.length, 3);
    assert.ok(close(half.branches[0]!.end, { x: 0, y: 1, z: 0 }));
    // (1, 1, 0) off a vertical trunk is (1, 1, 0)/sqrt 2, emerging at half the trunk.
    assert.ok(close(half.branches[1]!.start, { x: 0, y: 0.5, z: 0 }));
    assert.ok(close(half.branches[1]!.end, { x: root / 2, y: 0.5 + root / 2, z: 0 }));
    assert.ok(half.branches.every((branch): boolean => branch.level < 2));
  });

  test("grows all seven segments at full stage with continuous, contracting radii", () => {
    const grown: IAutoMoviePlantingState = at(1);
    assert.equal(grown.branches.length, 7);
    assert.equal(grown.branches.filter((branch): boolean => branch.level === 2).length, 4);
    const [trunk, child] = grown.branches;
    assert.ok(close(child!.end, { x: root, y: 0.5 + root, z: 0 }));
    assert.deepEqual([trunk!.radiusStart, trunk!.radiusEnd, child!.radiusStart], [0.0625, 0.03125, 0.03125]);
    assert.deepEqual([child!.id, child!.parent], ["trunk/a", "trunk"]);
  });

  test("never shrinks its branch count or trunk over eleven stages", () => {
    const stages: IAutoMoviePlantingState[] = Array.from({ length: 11 }, (_: unknown, index: number): IAutoMoviePlantingState => at(index / 10));
    for (let index: number = 1; index < stages.length; ++index) {
      const [now, before] = [stages[index]!, stages[index - 1]!];
      assert.ok(now.branches.length >= before.branches.length);
      if (before.branches.length !== 0) assert.ok(span(now.branches[0]!) >= span(before.branches[0]!));
    }
    assert.equal(stages[10]!.branches.length, 7);
  });

  test("extends a single level with no onset exactly by its stage", () => {
    const single: IAutoMoviePlantingState = growPlanting(
      plantingRecipe({ structure: { ...plantingRecipe().structure, levels: 1 }, growth: { stage: 0.375, onset: 0 }, budget: { maxBranches: 4, maxOrgans: 0 } }),
    );
    assert.equal(single.branches.length, 1);
    assert.ok(near(span(single.branches[0]!), 0.375));
  });
});

describe("the default fern's fork radii", () => {
  const forked = (ratio: number | undefined, offsets: number[], pruning: IAutoMoviePruningEnvelope = { kind: "none" }): IAutoMoviePlantingState => {
    const { structure } = plantingRecipe();
    return growPlanting(
      plantingRecipe({
        structure: {
          ...structure,
          children: offsets.map((offset: number, index: number) => ({ ...structure.children[index % 2]!, id: `c${index}`, offset })),
          ...(ratio === undefined ? {} : { forkRadiusRatio: ratio }),
        },
        pruning,
        budget: { maxBranches: 64, maxOrgans: 0 },
      }),
    );
  };
  /** A child's base radius over its parent's published cone at the fork. */
  const shares = (state: IAutoMoviePlantingState): number[] =>
    state.branches.slice(1).map((child): number => {
      const parent = state.branches.find((branch): boolean => branch.id === child.parent)!;
      const share: number = span({ start: parent.start, end: child.start }) / span(parent);
      return child.radiusStart / (parent.radiusStart + (parent.radiusEnd - parent.radiusStart) * share);
    });

  test("keeps the stated ratio to the parent's radius at the fork, so a lower child is the thicker", () => {
    const state: IAutoMoviePlantingState = forked(0.8, [0.25, 0.5, 1]);
    assert.ok(shares(state).every((share: number): boolean => near(share, 0.8, 1e-12)));
    const [low, middle, tip] = ["trunk/c0", "trunk/c1", "trunk/c2"].map((id: string): number => state.branches.find((branch): boolean => branch.id === id)!.radiusStart);
    assert.ok(low! > middle! && middle! > tip!);
  });

  test("reads the published cone of a pruned parent", () => {
    const state: IAutoMoviePlantingState = forked(0.8, [0.25, 0.5], { kind: "box", min: { x: -4, y: -4, z: -4 }, max: { x: 4, y: 0.75, z: 4 } });
    assert.ok(state.branches[0]!.pruned);
    assert.ok(shares(state).every((share: number): boolean => near(share, 0.8, 1e-12)));
  });

  test("grows the same plant as without a ratio where every child leaves the tip at a ratio of one", () => {
    assert.deepEqual(forked(1, [1, 1]), forked(undefined, [1, 1]));
  });
});

describe("the default fern's child frames", () => {
  /** A two-level recipe with a single child "a" at half the trunk. */
  const oriented = (props: { axis?: IAutoMovieVector3; direction?: IAutoMovieVector3; gravitropism?: number; directionJitter?: number }): IAutoMoviePlantingDomain =>
    plantingRecipe({
      structure: {
        ...plantingRecipe().structure,
        levels: 2,
        axis: props.axis ?? { x: 0, y: 1, z: 0 },
        children: [{ id: "a", direction: props.direction ?? { x: 1, y: 0, z: 0 }, offset: 0.5 }],
        gravitropism: props.gravitropism ?? 0,
        directionJitter: props.directionJitter ?? 0,
      },
      budget: { maxBranches: 8, maxOrgans: 0 },
    });
  const childDirection = (domain: IAutoMoviePlantingDomain): IAutoMovieVector3 => {
    const child = growPlanting(domain).branches[1]!;
    const length: number = span(child);
    return { x: (child.end.x - child.start.x) / length, y: (child.end.y - child.start.y) / length, z: (child.end.z - child.start.z) / length };
  };

  test("reads an authored direction in the parent's frame, the identity off a vertical trunk", () => {
    assert.ok(close(childDirection(oriented({})), { x: 1, y: 0, z: 0 }));
    assert.ok(close(childDirection(oriented({ direction: { x: 1, y: 1, z: 0 } })), { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }));
  });

  test("takes the other frame construction off a trunk along -z", () => {
    const lying: IAutoMoviePlantingState = growPlanting(oriented({ axis: { x: 0, y: 0, z: -1 } }));
    assert.ok(close(lying.branches[0]!.end, { x: 0, y: 0, z: -1 }));
    assert.ok(close(lying.branches[1]!.start, { x: 0, y: 0, z: -0.5 }));
    assert.ok(close(lying.branches[1]!.end, { x: 0.5, y: 0, z: -0.5 }));
  });

  test("lets a full vertical bias override the authored direction and falls back to the parent's axis on cancellation", () => {
    assert.ok(close(childDirection(oriented({ gravitropism: 1 })), { x: 0, y: -1, z: 0 }));
    assert.ok(close(childDirection(oriented({ gravitropism: -1 })), { x: 0, y: 1, z: 0 }));
    // A half droop exactly cancels an authored +y: the blend has no length.
    assert.ok(close(childDirection(oriented({ direction: { x: 0, y: 1, z: 0 }, gravitropism: 0.5 })), { x: 0, y: 1, z: 0 }));
  });

  test("moves a direction by seeded spread, identically on every growth", () => {
    const spread: IAutoMovieVector3 = childDirection(oriented({ directionJitter: 0.5 }));
    assert.ok(!close(spread, { x: 1, y: 0, z: 0 }, 1e-3));
    assert.deepEqual(childDirection(oriented({ directionJitter: 0.5 })), spread);
  });
});

describe("the default fern's foliage", () => {
  const PLAIN: IAutoMoviePlantingOrgan = { id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 };
  const leafed = (organ: IAutoMoviePlantingOrgan | null, axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 }): IAutoMoviePlantingState =>
    growPlanting(plantingRecipe({ structure: { ...plantingRecipe().structure, axis }, organs: organ === null ? [] : [organ] }));
  const unit = (q: IAutoMovieQuaternion): boolean => near(Math.hypot(q.x, q.y, q.z, q.w), 1, 1e-12);
  const on = (state: IAutoMoviePlantingState, branch: string): number => borne(state).filter((leaf): boolean => leaf.branch === branch).length;

  test("bears floor(density x length) leaves on each branch from the minimum level", () => {
    const plain: IAutoMoviePlantingState = leafed(PLAIN);
    assert.equal(borne(leafed(null)).length, 0);
    // Two 0.5 m first-order branches bear 2 each, four 0.25 m second-order ones 1 each.
    assert.deepEqual([borne(plain).length, on(plain, "trunk/a"), on(plain, "trunk/a/a"), on(plain, "trunk")], [8, 2, 1, 0]);
    // From level 0 the 1 m trunk bears 4.
    assert.equal(on(leafed({ ...PLAIN, minLevel: 0 }), "trunk"), 4);
    assert.ok(borne(plain).every((leaf): boolean => plain.branches.some((branch): boolean => branch.id === leaf.branch)));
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
    assert.ok(borne(leafed(PLAIN)).every((leaf): boolean => unit(leaf.rotation)));
  });

  test("takes the half turn about +x on an exactly antiparallel branch", () => {
    const trunkLeaf = borne(leafed({ ...PLAIN, minLevel: 0 }, { x: 0, y: -1, z: 0 })).find((leaf): boolean => leaf.branch === "trunk")!;
    assert.ok(close(trunkLeaf.rotation, { x: 1, y: 0, z: 0 }));
    assert.ok(Object.is(trunkLeaf.rotation.w, 0));
  });

  test("varies seeded scale and roll inside the declared jitter, keeping unit rotations", () => {
    const varied = borne(leafed({ ...PLAIN, scaleJitter: 0.5, rollJitter: 1 }));
    assert.ok(new Set(varied.map((leaf): number => leaf.scale.y)).size > 1);
    assert.ok(varied.every((leaf): boolean => leaf.scale.y >= 0.05 && leaf.scale.y <= 0.15));
    assert.ok(new Set(varied.map((leaf): number => leaf.rotation.w)).size > 1);
    assert.ok(varied.every((leaf): boolean => unit(leaf.rotation)));
  });
});

describe("a plant that bears several organs", () => {
  const leaf: IAutoMoviePlantingOrgan = { id: "leaf", density: 8, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0.5, rollJitter: 1 };
  const fruit: IAutoMoviePlantingOrgan = { ...leaf, id: "fruit", density: 4 };

  test("grows each as it grows alone, in the recipe's order and from streams of its own", () => {
    const both: IAutoMoviePlantingState = growPlanting(plantingRecipe({ organs: [leaf, fruit] }));
    assert.deepEqual(both.organs.map(({ id }) => id), ["leaf", "fruit"]);
    assert.deepEqual(both.organs[0], growPlanting(plantingRecipe({ organs: [leaf] })).organs[0]);
    assert.deepEqual(both.organs[1], growPlanting(plantingRecipe({ organs: [fruit] })).organs[0]);
    const other: IAutoMoviePlantingState = growPlanting(plantingRecipe({ organs: [{ ...leaf, id: "blossom" }] }));
    assert.notDeepEqual(borne(other).map(({ rotation }) => rotation), both.organs[0]!.places.map(({ rotation }) => rotation));
  });

  test("thins all of them by one share at the cap", () => {
    const whole: IAutoMoviePlantingState = growPlanting(plantingRecipe({ organs: [leaf, fruit] }));
    const total: number = borne(whole).length;
    const cut: IAutoMoviePlantingState = growPlanting(plantingRecipe({ organs: [leaf, fruit], budget: { maxBranches: 64, maxOrgans: total / 2 } }));
    assert.deepEqual(cut.organs.map(({ places }) => places.length), whole.organs.map(({ places }) => places.length / 2));
  });
});

describe("the default fern under a pruning envelope", () => {
  const clipped = (pruning: IAutoMoviePruningEnvelope): IAutoMoviePlantingState => growPlanting(plantingRecipe({ pruning }));
  const branch = (state: IAutoMoviePlantingState, id: string) => state.branches.find((item): boolean => item.id === id);
  const CEILING: IAutoMoviePruningEnvelope = { kind: "box", min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: 0.75, z: 1 } };
  const free: IAutoMoviePlantingState = clipped({ kind: "none" });

  test("cuts the trunk where it leaves a box or a sphere and drops the child that would emerge past the cut", () => {
    // The box's slab and the 0.75 m sphere's quadratic root cut at the same point.
    for (const cut of [clipped(CEILING), clipped({ kind: "sphere", center: { x: 0, y: 0, z: 0 }, radius: 0.75 })]) {
      assert.ok(close(cut.branches[0]!.end, { x: 0, y: 0.75, z: 0 }));
      assert.equal(cut.branches[0]!.pruned, true);
      // "a" emerges at half height and survives; "b" would emerge at the tip.
      assert.ok(close(branch(cut, "trunk/a")!.start, { x: 0, y: 0.5, z: 0 }));
      assert.equal(branch(cut, "trunk/b"), undefined);
    }
  });

  test("grows nothing, with null bounds, when the base lies outside the envelope", () => {
    for (const pruning of [
      { kind: "box", min: { x: 4, y: 4, z: 4 }, max: { x: 5, y: 5, z: 5 } },
      { kind: "sphere", center: { x: 9, y: 9, z: 9 }, radius: 1 },
    ] as const) {
      const missed: IAutoMoviePlantingState = clipped(pruning);
      assert.deepEqual([missed.branches.length, missed.bounds], [0, null]);
    }
  });

  test("cuts and flags nothing when the whole plant fits, which digests like no envelope", () => {
    assert.ok(close(free.branches[0]!.end, { x: 0, y: 1, z: 0 }));
    for (const roomy of [clipped({ kind: "box", min: { x: -4, y: -4, z: -4 }, max: { x: 4, y: 4, z: 4 } }), clipped({ kind: "sphere", center: { x: 0, y: 0, z: 0 }, radius: 10 }), free]) {
      assert.equal(roomy.branches.length, 7);
      assert.ok(roomy.branches.every((item): boolean => !item.pruned));
      assert.ok(close(roomy.branches[0]!.end, { x: 0, y: 1, z: 0 }));
      assert.equal(plantingStateDigest(roomy), plantingStateDigest(free));
    }
  });

  test("carries a cut in the digest, reproducibly", () => {
    const cut: string = plantingStateDigest(clipped(CEILING));
    assert.notEqual(cut, plantingStateDigest(free));
    assert.equal(plantingStateDigest(clipped({ ...CEILING })), cut);
  });
});

describe("the default fern's seeded determinism", () => {
  /** The default fern with every seeded decision live. */
  const jittered = (seed: number): IAutoMoviePlantingDomain =>
    plantingRecipe({
      seed,
      structure: { ...plantingRecipe().structure, directionJitter: 0.5, lengthJitter: 0.5, gravitropism: 0.25 },
      organs: [{ id: "leaf", density: 6, minLevel: 0, size: { x: 0.05, y: 0.125, z: 0.05 }, scaleJitter: 0.5, rollJitter: 1 }],
    });
  const lengths = (state: IAutoMoviePlantingState, level: number): number[] => state.branches.filter((branch): boolean => branch.level === level).map(span);
  const once: IAutoMoviePlantingState = growPlanting(jittered(20_260_810));

  test("derives the same state, signed zeros included, from equal recipes whatever their identity", () => {
    assert.deepEqual(growPlanting(jittered(20_260_810)), once);
    assert.deepEqual(growPlanting(structuredClone(jittered(20_260_810))), once);
    assert.equal(plantingStateDigest(growPlanting(jittered(20_260_810))), plantingStateDigest(once));
  });

  test("leaves a child and all it bears as they were when a sibling is added, dropped or moved", () => {
    const base: IAutoMoviePlantingDomain = jittered(20_260_810);
    const [a, b] = base.structure.children;
    const held = (children: IAutoMoviePlantingDomain["structure"]["children"], id: string) => {
      const state: IAutoMoviePlantingState = growPlanting({ ...base, structure: { ...base.structure, children } });
      // Every branch on the path of this child alone, over both levels below.
      const own = (branch: string): boolean => new RegExp(`^trunk(/${id})+$`).test(branch);
      return {
        branches: state.branches.filter((branch): boolean => own(branch.id)),
        leaves: borne(state).filter((leaf): boolean => own(leaf.branch)),
      };
    };
    const c = { id: "c", direction: { x: 0, y: 1, z: 1 }, offset: 0.75 };
    for (const [kept, id] of [[a!, "a"], [b!, "b"]] as const) {
      const alone = held([kept], id);
      assert.equal(alone.branches.length, 2);
      assert.ok(alone.leaves.length > 0);
      for (const children of [[a!, b!], [b!, a!], [c, a!, b!], [a!, c, b!]])
        assert.deepEqual(held(children, id), alone);
    }
  });

  test("varies with the seed and spreads branch lengths only under jitter", () => {
    assert.notEqual(plantingStateDigest(growPlanting(jittered(7))), plantingStateDigest(once));
    assert.ok(lengths(growPlanting(plantingRecipe()), 1).every((length: number): boolean => near(length, 0.5, 1e-12)));
    const spread: number[] = lengths(once, 1);
    assert.ok(spread.some((length: number): boolean => !near(length, spread[0]!, 1e-9)));
  });

  test("grows whole levels first and thins the leaves of all branches alike at the caps", () => {
    const leaves = (density: number, minLevel: number, maxOrgans: number): IAutoMoviePlantingDomain =>
      plantingRecipe({ organs: [{ id: "leaf", density, minLevel, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 }], budget: { maxBranches: 64, maxOrgans } });
    const full: IAutoMoviePlantingState = growPlanting(plantingRecipe());
    const cut: IAutoMoviePlantingState = growPlanting(plantingRecipe({ budget: { maxBranches: 3, maxOrgans: 512 } }));
    // The trunk and both of its children, none of the third level.
    assert.deepEqual(cut.branches, full.branches.filter((branch): boolean => branch.level < 2));
    assert.deepEqual(cut.findings?.map(({ path }) => path), ["$input.budget.maxBranches"]);

    // Two limbs ask two leaves each and four twigs one each: 8 in all.
    const whole: IAutoMoviePlantingState = growPlanting(leaves(4, 1, 8));
    assert.equal(borne(whole).length, 8);
    assert.equal(whole.findings, undefined);
    const half: IAutoMoviePlantingState = growPlanting(leaves(4, 1, 4));
    assert.equal(borne(half).length, 4);
    // Each half of the plant bears half of what is left.
    assert.equal(borne(half).filter((leaf): boolean => leaf.branch.startsWith("trunk/a")).length, 2);
    assert.deepEqual(half.findings?.map(({ path }) => path), ["$input.budget.maxOrgans"]);

    // A trillion leaves a metre allocate no more than the cap.
    assert.equal(borne(growPlanting(leaves(1e12, 0, 16))).length, 16);
  });

  test("leaves the digest of the shape without what is told of it", () => {
    const cut: IAutoMoviePlantingState = growPlanting(plantingRecipe({ budget: { maxBranches: 3, maxOrgans: 512 } }));
    const { findings, ...shape }: IAutoMoviePlantingState = cut;
    assert.equal(findings?.length, 1);
    assert.equal(plantingStateDigest(shape), plantingStateDigest(cut));
  });
});
