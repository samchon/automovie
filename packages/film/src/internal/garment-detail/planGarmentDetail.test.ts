import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentDetail as Detail } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieFilmGarmentDetailOperations } from "../../operations/AutoMovieFilmGarmentDetailOperations";

const LEVELS: readonly Detail.ILevel[] = [
  { id: "full", drift: 0 }, { id: "half", drift: 0.004 }, { id: "far", drift: 0.02 },
];
const settings: Detail = {
  levels: { hero: LEVELS, extra: LEVELS, other: LEVELS }, pixels: 1, lookahead: 0.5, promotions: 8,
  demotion: { seconds: 0.5, share: 0.5 },
};
/** A right angle of view, so that one metre at depth `d` takes `500 / d` pixels. */
const camera: Detail.ICamera = {
  camera: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  fovY: 90, aspect: 1, near: 0.1, far: 1000, height: 1000,
};
const RADIUS: number = 1;
/** An actor whose nearest cloth is at a depth. */
const at = (actor: string, depth: number, change: Partial<Detail.IActor> = {}): Detail.IActor =>
  ({ actor, sphere: { center: { x: 0, y: 0, z: -depth - RADIUS }, radius: RADIUS }, ...change });

/** Plan frames of a tenth of a second one after the other. */
function run(frames: readonly (readonly Detail.IActor[])[], change: Partial<Detail> = {}): Detail.IPlan[] {
  const plan = AutoMovieFilmGarmentDetailOperations.prepare({ ...settings, ...change });
  const plans: Detail.IPlan[] = [];
  for (const actors of frames)
    plans.push(plan({ camera, actors, previous: plans.at(-1)?.state ?? null, elapsed: plans.length ? 0.1 : 0 }));
  return plans;
}
const levels = (plans: readonly Detail.IPlan[], actor: number = 0): string[] => plans.map(({ actors }) => actors[actor]!.level);

describe("planGarmentDetail", () => {
  it("takes the coarsest level whose error stays within the pixels", () => {
    // 0.004 m covers one pixel at 2 m, and 0.02 m at 10 m.
    for (const [depth, level] of [[1.9, "full"], [2.1, "half"], [9.9, "half"], [10.1, "far"]] as const) {
      const [plan] = run([[at("extra", depth)]]);
      const [choice] = plan!.actors;
      assert.equal(choice!.level, level, `${depth}`);
      assert.ok(choice!.visible && choice!.errorPixels <= 1);
      assert.ok(nclose(choice!.projectedPixels, 2 * 500 / (depth + RADIUS), 1e-9));
    }
  });

  it("reads the delivered window and a higher picture as a larger show", () => {
    const plan = AutoMovieFilmGarmentDetailOperations.prepare(settings);
    const level = (change: Partial<Detail.ICamera>): string =>
      plan({ camera: { ...camera, ...change }, actors: [at("extra", 3)], previous: null, elapsed: 0 }).actors[0]!.level;
    assert.equal(level({}), "half");
    assert.equal(level({ height: 2000 }), "full");
    assert.equal(level({ crop: { left: 0.25, right: 0.75, top: 0.25, bottom: 0.75 } }), "full");
  });

  it("keeps a priority actor full across cuts, however far it is", () => {
    const plan = AutoMovieFilmGarmentDetailOperations.prepare(settings);
    let previous: Detail.IState | null = null;
    for (const depth of [500, 3, 500]) {
      for (const cut of [true, false]) {
        const next: Detail.IPlan = plan({ camera, actors: [at("hero", depth, { priority: true }), at("extra", depth)],
          previous: cut ? null : previous, elapsed: cut ? 0 : 0.1 });
        assert.equal(next.actors[0]!.level, "full");
        assert.equal(next.actors[1]!.level, depth === 500 ? "far" : "half");
        previous = next.state;
      }
    }
  });

  it("raises an approaching actor before its error reaches the limit", () => {
    // Four metres per second. The coarser level would reach the limit at 10 m.
    const depths: number[] = Array.from({ length: 8 }, (_, i) => 12.9 - 0.4 * i);
    const plans = run(depths.map((depth) => [at("extra", depth)]));
    const first: number = levels(plans).indexOf("half");
    assert.ok(first > 0 && depths[first]! > 10, `${depths[first]}`);
    for (const { actors } of plans) assert.ok(actors[0]!.errorPixels <= 1);
  });

  it("does not change back and forth at the limit, and comes down one level at a time after the delay", () => {
    const shaking = levels(run(Array.from({ length: 40 }, (_, i) => [at("extra", 10 + (i % 2 ? 0.1 : -0.1))])));
    assert.deepEqual([...new Set(shaking)], ["half"]);

    const leaving = levels(run(Array.from({ length: 20 }, (_, i) => [at("extra", i ? 100 : 1)]), { lookahead: 0 }));
    const [half, far] = [leaving.indexOf("half"), leaving.indexOf("far")];
    assert.ok(half >= 5 && far >= half + 5, `${half} ${far}`);
    assert.deepEqual(leaving, [...leaving].sort((a, b) => ["full", "half", "far"].indexOf(a) - ["full", "half", "far"].indexOf(b)));
  });

  it("spends few promotions on the largest error first, whatever the order", () => {
    const far = [at("extra", 100), at("other", 100)];
    const near = [at("extra", 1.5), at("other", 0.5)];
    const change = { promotions: 1, lookahead: 0 };
    const plans = run([far, near, near], change);
    assert.deepEqual(plans.map(({ actors }) => actors.map(({ level }) => level)), [["far", "far"], ["far", "full"], ["full", "full"]]);
    const turned = run([[...far].reverse(), [...near].reverse(), [...near].reverse()], change);
    assert.deepEqual(turned.map(({ state }) => state), plans.map(({ state }) => state));
  });

  it("leaves the coarsest level to an actor beside the picture, and sees one that is about to enter", () => {
    const beside = (x: number, change: Partial<Detail.IActor> = {}): Detail.IActor =>
      ({ actor: "extra", sphere: { center: { x, y: 0, z: -4 }, radius: RADIUS }, ...change });
    const [away] = run([[beside(8)]]);
    assert.deepEqual([away!.actors[0]!.visible, away!.actors[0]!.level], [false, "far"]);
    // Half a metre per frame takes it into the picture within the lookahead.
    const entering = run([[beside(8)], [beside(7.5)]]);
    assert.deepEqual(entering.map(({ actors }) => actors[0]!.visible), [false, true]);
    // The side goes at a right angle through the camera, half a metre inside the sphere and outside the cylinder.
    const [round, slim] = [run([[beside(5)]]), run([[beside(5, { cylinder: { radius: 0.2, halfHeight: 0.9 } })]])];
    assert.deepEqual([round, slim].map(([plan]) => plan!.actors[0]!.visible), [true, false]);
  });
});
