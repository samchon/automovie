import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { countOutlines } from "../test/countOutlines";
import { countPrograms } from "../test/countPrograms";
import type { IBearingQuestion } from "./IBearingQuestion";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedFeasibility } from "./prepareBoundedFeasibility";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";

describe("measureBoundedSupport optimization and certification guards", (): void => {
  test("prepares Quadratic once per search, indexes exact directions including -0, and certifies rotated hexagon support sides", (): void => {
    // Rotated asymmetric hexagon on y = 0 with vertices strictly between cardinal axes.
    const angles: readonly number[] = [0.25, 1.3, 2.2, 3.4, 4.5, 5.4];
    const radii: readonly number[] = [0.5, 0.7, 0.45, 0.65, 0.55, 0.6];
    const verts = angles.map((a, i) => ({
      x: radii[i]! * AutoMovieGeometryMath.cos(a),
      y: 0,
      z: radii[i]! * AutoMovieGeometryMath.sin(a),
    }));
    const question: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: verts,
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0.5,
          most: null,
          pull: 0,
          share: null,
          force: null,
        },
      ],
      force: { x: 0, y: 100, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-4,
    };

    const { search } = prepareBoundedSupportSolver();
    let searches: number = 0;
    /** The entries of patterns that the one preparation checked. */
    let prepared: number = 0;
    let asks: number = 0;
    const seenDirs: Set<string> = new Set();
    const { value: region, programs, checks } = countPrograms(() =>
      measureBoundedSupport(question, 1e-3, true, (...asked) => {
        ++searches;
        const ready = countPrograms(() => search(...asked));
        prepared += ready.checks;
        return (x, z) => {
          const dirKey: string = `${Object.is(x, -0) ? "-0" : String(x)},${Object.is(z, -0) ? "-0" : String(z)}`;
          assert.equal(seenDirs.has(dirKey), false, `duplicate LP solve for exact direction ${dirKey}`);
          seenDirs.add(dirKey);
          if (++asks > 64) throw new Error(`unexpectedly many LP solves on hexagon: ${asks}`);
          return ready.value(x, z);
        };
      }));
    assert.ok(region !== undefined && region.bears === true);
    assert.equal(searches, 1, "one support search asks for one prepared search");
    assert.ok(prepared > 0);
    assert.equal(checks, prepared, "no direction prepares the pattern again");
    assert.ok(programs >= 4 && programs <= 32, `expected bounded LP solves, got ${programs}`);
    assert.equal(programs, seenDirs.size, "one LP solve per distinct exact direction");
    assert.ok(region.sides.length >= 6);
    for (const side of region.sides) {
      const norm: number = AutoMovieGeometryMath.hypot(side.x, side.z);
      assert.ok(Math.abs(norm - 1) <= 1e-9, `side normal must be unit length, got ${norm}`);
      const trueMax: number = Math.max(...verts.map((v) => side.x * v.x + side.z * v.z));
      assert.ok(
        Math.abs(side.most - trueMax) <= 2e-3,
        `side bound ${side.most} disagrees with true vertex max ${trueMax}`,
      );
      for (const corner of region.corners)
        assert.ok(side.x * corner.x + side.z * corner.z <= side.most + 2e-3);
    }
  });

  test("returns bears: false on infeasible contacts and undefined when LP stalls", (): void => {
    const baseQuestion: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [
            { x: -0.2, y: 0, z: -0.2 },
            { x: 0.2, y: 0, z: -0.2 },
            { x: 0.2, y: 0, z: 0.2 },
            { x: -0.2, y: 0, z: 0.2 },
          ],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0.5,
          most: null,
          pull: 0,
          share: null,
          force: null,
        },
      ],
      // Upward force with pull = 0 is infeasible on a downward-only floor contact.
      force: { x: 0, y: -100, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-4,
    };
    const infeasible = measureBoundedSupport(baseQuestion, 1e-3);
    assert.ok(infeasible !== undefined && infeasible.bears === false);

    // A search that ends without an answer ends the outline at once.
    const borne: IBearingQuestion = { ...baseQuestion, force: { x: 0, y: 100, z: 0 } };
    let asks: number = 0;
    const stalled = measureBoundedSupport(borne, 1e-3, true, () => () => {
      ++asks;
      return { type: "stalled", place: { x: 0, z: 0, bearers: [] } };
    });
    assert.equal(stalled, undefined);
    assert.equal(asks, 1);

    // The program itself tells that it ended without an answer, where the direction is no number.
    const { search } = prepareBoundedSupportSolver();
    const lost = countPrograms(() => search(borne, { x: 0, y: 0, z: 0 }, 1, 1000)(NaN, 0));
    assert.equal(lost.value.type, "stalled");
    assert.equal(lost.programs, 1);
    assert.equal(
      measureBoundedSupport(borne, 1e-3, true, (...asked) => {
        const reach = search(...asked);
        return () => reach(NaN, 0);
      }),
      undefined,
    );
  });

  test("prepareBearingReader uses 0-LP plain-subset certificate, 1-LP reused feasibility, and exact negative fallback matching independent exact readers", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const weight = { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
    const standContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
        { x: -0.1, y: 0, z: 0.1 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.8,
      most: null,
      pull: 0,
      share: null,
      force: null,
    };
    const slideAt = (x: number): AutoMovieKinematicsMassSupport.IContact => ({
      relation: 1,
      corners: [{ x, y: 0, z: 0 }],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.9,
      most: null,
      pull: 0,
      share: null,
      force: null,
      slides: { against: { x: -1, y: 0, z: 0 }, friction: 0.9 },
    });

    const testFeasible = prepareBoundedFeasibility();
    // 1. Inside plain subset [-0.1, 0.1]^2: 0 LP solves!
    const { value: inside, ...insideSpent } = countPrograms(() =>
      prepareBearingReader([standContact, slideAt(0.4)], gravity, 5e-4, testFeasible)
        .read(weight, { x: 0.05, y: 0.5, z: 0 }, false));
    assert.equal(inside.success, true);
    assert.ok(inside.value >= 0);
    assert.deepEqual(insideSpent, { programs: 0, checks: 0 });

    // 2. Outside plain subset but borne with sliding contact across 8 moving positions.
    // Its corner pushes along one direction, so the search over forces answers without a program.
    for (let i: number = 0; i < 8; ++i) {
      const { value: ok, ...spent } = countPrograms(() =>
        prepareBearingReader([standContact, slideAt(0.4 + 0.03 * i)], gravity, 5e-4, testFeasible)
          .read(weight, { x: 0.2 + 0.01 * i, y: 0.5, z: 0 }, false));
      assert.equal(ok.success, true);
      assert.ok(ok.value >= 0);
      assert.deepEqual(spent, { programs: 0, checks: 0 });
    }

    // 3. Clearly outside full support. Friction in motion at 0.5 m takes 0.9 of its press, which the other contact
    // gives back by at most 0.8 of its own, so the farthest place lies 8 / 17 of the way from 0.1 to 0.5 m.
    const readerOut = prepareBearingReader([standContact, slideAt(0.5)], gravity, 5e-4, testFeasible);
    const freshExact = prepareBearingReader([standContact, slideAt(0.5)], gravity, 5e-4);
    const nonExactOut = readerOut.read(weight, { x: 1.0, y: 0.5, z: 0 }, false);
    const exactOut = freshExact.read(weight, { x: 1.0, y: 0.5, z: 0 }, true);
    assert.equal(nonExactOut.success, true);
    assert.equal(exactOut.success, true);
    const expected: number = 0.1 + (0.4 * 8) / 17 - 1;
    for (const { value } of [nonExactOut, exactOut])
      assert.ok(Math.abs(value - expected) <= 5e-4, `${value} for ${expected}`);
  });

  test("multilevel chair+floor fixture uses 0-LP per-level subsets, 1-LP multilevel feasibility, 0 outline solves when nonnegative, and avoids witness work", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const floorContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [
        { x: -0.15, y: 0, z: -0.15 },
        { x: 0.15, y: 0, z: -0.15 },
        { x: 0.15, y: 0, z: 0.15 },
        { x: -0.15, y: 0, z: 0.15 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.8,
      most: null,
      pull: 0,
      share: null,
      force: null,
    };
    const chairContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 1,
      corners: [
        { x: 0.4, y: 0.45, z: -0.15 },
        { x: 0.7, y: 0.45, z: -0.15 },
        { x: 0.7, y: 0.45, z: 0.15 },
        { x: 0.4, y: 0.45, z: 0.15 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.8,
      most: null,
      pull: 0,
      share: null,
      force: null,
    };
    const weight = { force: { x: 0, y: 700, z: 0 }, moment: { x: 0, y: 0, z: 0 } };

    /** Read and tell what it took: programs, outlines and the ones among them with their contact forces. */
    const count = <Answer>(act: () => Answer) => {
      const { value: { value, programs }, outlines, proved } = countOutlines(() => countPrograms(act));
      return { value, spent: { programs, outlines, proved } };
    };
    const testFeasible = prepareBoundedFeasibility();
    const { value: reader, spent: opened } = count(() =>
      prepareBearingReader([floorContact, chairContact], gravity, 1e-3, testFeasible));
    const still = { programs: 0, outlines: 0, proved: 0 };
    assert.deepEqual(opened, still);

    // 1. Over floor alone (x = 0), 2. over chair alone (x = 0.55) and 3. between them (x = 0.275, requires BOTH
    // levels, by the constructive multi-level witness): 0 LP solves, 0 outline solves!
    for (const x of [0, 0.55, 0.275]) {
      const { value: borne, spent } = count(() => reader.read(weight, { x, y: 0.8, z: 0 }, false));
      assert.equal(borne.success, true);
      assert.ok(borne.value >= 0);
      assert.deepEqual(spent, still, `x = ${x}`);
    }

    // 3b. High yaw twist (135 N*m, above the per-level couple witness cap of ~119 N*m,
    // feasible via inter-level friction couple): 1 LP solve on entry, 0 outline solves,
    // then 0 extra LPs on neighboring interior shift via 6x6 Gram warm start!
    for (const [y, x, z, programs] of [[135, 0.275, 0, 1], [133, 0.27, 0.005, 0]] as const) {
      const { value: coupled, spent } = count(() =>
        reader.read({ force: weight.force, moment: { x: 0, y, z: 0 } }, { x, y: 0.8, z }, false));
      assert.equal(coupled.success, true);
      assert.ok(coupled.value >= 0);
      assert.deepEqual(spent, { programs, outlines: 0, proved: 0 }, `a twist of ${y} N*m`);
    }

    // 4. Outside the support of all levels (x = 1.2): the nearest place alone tells the miss, without any outline.
    const { value: outSign, spent: signed } = count(() => reader.read(weight, { x: 1.2, y: 0.8, z: 0 }, false));
    assert.equal(signed.outlines, 0);
    const { value: outExact, spent: outlined } = count(() =>
      prepareBearingReader([floorContact, chairContact], gravity, 1e-3)
        .read(weight, { x: 1.2, y: 0.8, z: 0 }, true));
    assert.equal(outSign.success, true);
    assert.equal(outExact.success, true);
    assert.ok(outSign.value < -0.4);
    // Each tells the distance to within the tolerance of the question, by its own method.
    assert.ok(Math.abs(outSign.value - outExact.value) <= 1e-3);
    assert.equal(outlined.outlines, 1);
    assert.equal(signed.proved + outlined.proved, 0, "prepareBearingReader must never ask for unused corner witnesses");

    // 5. Full MassSupport.measure still computes exact binding witnesses and loads!
    const { value: fullSupport, spent: full } = count(() => AutoMovieKinematicsMassSupport.measure({
      mass: 700 / 9.81,
      gravity,
      centre: { x: 0.275, y: 0.8, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
      turning: { x: 0, y: 0, z: 0 },
      force: { x: 0, y: 0, z: 0 },
      moment: { x: 0, y: 0, z: 0 },
      contacts: [floorContact, chairContact],
      tolerance: 1e-3,
      loads: true,
    }));
    assert.equal(fullSupport.success, true);
    assert.ok(fullSupport.value.reserve > 0);
    assert.ok(fullSupport.value.loads !== null && fullSupport.value.loads.length === 2);
    assert.ok(fullSupport.value.binding.length >= 1);
    assert.ok(full.proved > 0, "full MassSupport.measure must retain corner witnesses for binding");
  });

  test("Round 2 P1 #7: cachedAsk keys on askNear in both orders and matches fresh exact readers across value and A/B/A sparsity changes", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const squareContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
        { x: -0.1, y: 0, z: 0.1 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.8,
      most: 400,
      pull: 0,
      share: null,
      force: null,
    };
    const push = { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
    const farAbout = { x: 1e14, y: 0.5, z: 0 };
    const nearAbout = { x: 0, y: 0.5, z: 0 };

    const freshFar = prepareBearingReader([squareContact], gravity, 1e-4).read(push, farAbout, true);
    const freshNear = prepareBearingReader([squareContact], gravity, 1e-4).read(push, nearAbout, true);
    assert.equal(freshFar.success, true);
    assert.equal(freshNear.success, true);
    assert.ok(Math.abs(freshNear.value - 0.1) <= 1e-9, `expected fresh near reserve +0.1, got ${freshNear.value}`);

    // Order 1: far then near on same reader must match fresh near (+0.1), NOT negative from collapsed hull!
    const readerFarFirst = prepareBearingReader([squareContact], gravity, 1e-4);
    const r1Far = readerFarFirst.read(push, farAbout, true);
    const r1Near = readerFarFirst.read(push, nearAbout, true);
    assert.equal(r1Far.success, true);
    assert.equal(r1Near.success, true);
    assert.equal(r1Far.value, freshFar.value);
    assert.equal(r1Near.value, freshNear.value);

    // Order 2: near then far on same reader must also match fresh in both queries!
    const readerNearFirst = prepareBearingReader([squareContact], gravity, 1e-4);
    const r2Near = readerNearFirst.read(push, nearAbout, true);
    const r2Far = readerNearFirst.read(push, farAbout, true);
    assert.equal(r2Near.success, true);
    assert.equal(r2Far.success, true);
    assert.equal(r2Near.value, freshNear.value);
    assert.equal(r2Far.value, freshFar.value);

    // Feasibility pattern reuse across same sparsity with different numerical values + A/B/A sparsity switch.
    const testFeasible = prepareBoundedFeasibility();
    const contactA1: AutoMovieKinematicsMassSupport.IContact = { ...squareContact, most: 300 };
    const contactA2: AutoMovieKinematicsMassSupport.IContact = { ...squareContact, most: 150 };
    const contactB: AutoMovieKinematicsMassSupport.IContact = {
      ...squareContact,
      corners: [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
      ],
      most: 300,
    };
    for (const [label, list] of [
      ["A1 (feasible)", [contactA1]],
      ["A2 (infeasible most=150 < 200)", [contactA2]],
      ["B (3-corner sparsity)", [contactB]],
      ["A1 again", [contactA1]],
    ] as const) {
      const reused = prepareBearingReader(list, gravity, 1e-4, testFeasible).read(push, nearAbout, false);
      const independent = prepareBearingReader(list, gravity, 1e-4).read(push, nearAbout, true);
      assert.equal(reused.success, true, label);
      assert.equal(independent.success, true, label);
      assert.equal(reused.value >= 0, independent.value >= 0, label);
      if (independent.value === -Infinity)
        assert.equal(reused.value, -Infinity, label);
      else if (independent.value < 0)
        assert.ok(Math.abs(reused.value - independent.value) <= 1e-12, label);
    }
  });
});
