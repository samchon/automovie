import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { aimHumanBreast } from "./aimHumanBreast";
import { fillHumanBust } from "./fillHumanBust";
import { pointHumanBust } from "./pointHumanBust";
import { raiseHumanBust } from "./raiseHumanBust";
import { tapeHumanSkin } from "./tapeHumanSkin";

const BASE = { place: 2, half: 34.5, fold: 0.24, upper: 0.48 } as const;
const RIBS: IHumanLimbSkin = { middle: () => [0, 0], radius: () => 130 };
const CAGE: Float64Array = new Float64Array(360).fill(130);

test("a projection step changes the full tape on fixed ribs and restores its accepted height", () => {
  for (const width of [110, 240]) {
    const target = { width, girth: 900 };
    const row = new Float64Array(360);
    const tape = (height: number): number => {
      const trial = fillHumanBust.project(RIBS, CAGE, BASE, target, height, row);
      assert.equal(trial.mound.height, height);
      assert.deepEqual(trial.full, CAGE.map((radius, d) => raiseHumanBust(radius, trial.mound, d, 0)));
      return tapeHumanSkin(trial.full);
    };
    const girth = tape(20);
    assert.ok(tape(18) < girth && girth < tape(22));
    const chosen = fillHumanBust(RIBS, CAGE, BASE, { width, girth }, 18, tapeHumanSkin);
    assert.ok(Math.abs(chosen.mound.height - 20) < 0.01);
    assert.ok(Math.abs(tape(chosen.mound.height) - girth) < 0.01);
    const resumed = fillHumanBust(RIBS, CAGE, BASE, { width, girth }, chosen.mound.height, tapeHumanSkin);
    assert.deepEqual(resumed, chosen);
  }
});

test.each([19, 21])("the bracket about %i retains the accepted endpoint without drawing a third section", (from) => {
  // Construct the target at a known height, independently of the tape search.
  const height = 20;
  const width = 130;
  const { direction, ahead, slant } = aimHumanBreast(RIBS, BASE, width, height);
  const mound = { ...BASE, direction, height };
  const full = CAGE.map((radius, turn) => raiseHumanBust(radius, mound, turn, 0));
  const girth = tapeHumanSkin(full);
  // Each section over both breasts is drawn from the cage once.
  let sections = 0;
  const cage: Float64Array = CAGE.slice();
  cage.map = (...read) => {
    ++sections;
    return CAGE.map(...read);
  };
  const filled = fillHumanBust(RIBS, cage, BASE, { width, girth }, from);
  // The second direction is looked for beside the first one, so it is the same to the search's own length and not to the last digit.
  assert.equal(filled.mound.height, mound.height);
  assert.ok(Math.abs(filled.mound.direction - direction) < 1e-6 && Math.abs(filled.ahead - ahead) < 1e-6 && Math.abs(filled.slant - slant) < 1e-6);
  assert.ok(filled.full.every((radius, turn) => Math.abs(radius - full[turn]!) < 1e-6));
  assert.equal(sections, 2);
});

test.each([19, 21])("only the accepted end near %i draws the far side of a symmetric chest", (from) => {
  const width = 130;
  const height = 20;
  const { direction } = aimHumanBreast(RIBS, BASE, width, height);
  const mound = { ...BASE, direction, height };
  for (const asymmetric of [false, true]) {
    const section = CAGE.slice();
    // Break symmetry behind the projection, after the symmetry check
    // has reached 130 degrees. Both endpoints cover that bearing.
    if (asymmetric) section[250] = 131;
    const girth = tapeHumanSkin(section.map((radius, d) => raiseHumanBust(radius, mound, d, 0)));
    let reads = 0;
    const cage = new Proxy(section, {
      get(target, key) {
        if (key === "130") ++reads;
        if (key === "slice") return target.slice.bind(target);
        return Reflect.get(target, key, target);
      },
    });
    const result = fillHumanBust(RIBS, cage, BASE, { width, girth }, from);
    assert.equal(result.mound.height, height);
    assert.deepEqual(result.full, section.map((radius, d) => raiseHumanBust(radius, result.mound, d, 0)));
    // One read for symmetry and one for the returned drawing. The
    // general hull also needs the rejected end's opposite radius.
    if (asymmetric) assert.ok(reads > 2, String(reads));
    else assert.ok(reads <= 2, String(reads));
  }
});

test.each([800, tapeHumanSkin(CAGE)])("an unfilled tape of %s returns the bare cage and its own direction", (girth) => {
  const { direction, ahead, slant } = aimHumanBreast(RIBS, BASE, 110, 0);
  const filled = fillHumanBust(RIBS, CAGE, BASE, { width: 110, girth }, 20);
  assert.deepEqual(filled, { mound: { ...BASE, height: 0, direction }, full: CAGE, ahead, slant });
});

test("the Illinois limit reports its last trial and a completed fit returns the section at its own root", () => {
  const width = 130;
  const girth = 900;
  const draw = (height: number) => {
    const { direction, ahead, slant } = aimHumanBreast(RIBS, BASE, width, height);
    const mound = { ...BASE, direction, height };
    const full = CAGE.map((radius, degree) => raiseHumanBust(radius, mound, degree, 0));
    return { mound, full, ahead, slant };
  };
  const trials: number[] = [];
  const over = (height: number) => {
    trials.push(height);
    return tapeHumanSkin(draw(height).full) - girth;
  };
  const end = girth / (2 * Math.PI);
  const short = AutoMovieGeometryIllinois.search(over, 0, end, 1e-6, 1);
  assert.ok(typeof short.value !== "number" && short.value.type === "limit");
  assert.equal(short.value.at, trials.at(-1));
  const accepted = AutoMovieGeometryIllinois.root(over, 0, end, 1e-6, 40);
  assert.ok(accepted !== null && accepted !== short.value.at);
  const filled = fillHumanBust(RIBS, CAGE, BASE, { width, girth }, 0);
  // The section is that of its own breasts to the last digit. Both searches start elsewhere, so they agree to the length of a search.
  assert.deepEqual(filled.full, CAGE.map((radius, degree) => raiseHumanBust(radius, filled.mound, degree, 0)));
  const drawn = draw(accepted);
  assert.ok(Math.abs(filled.mound.height - accepted) < 1e-6 && Math.abs(filled.mound.direction - drawn.mound.direction) < 1e-6);
  assert.ok(Math.abs(filled.ahead - drawn.ahead) < 1e-6 && Math.abs(filled.slant - drawn.slant) < 1e-6);
  assert.ok(Math.abs(accepted - Number(short.value.at)) > 1e-3);
});

test.each([850, 900, 950])("breasts fill a tape of %s", (girth): void => {
  const { mound, full } = fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth }, 0);
  assert.ok(mound.height > 0 && Math.abs(tapeHumanSkin(full) - girth) < 1e-5, `${tapeHumanSkin(full)}`);
  // Where the search begins changes nothing.
  for (const from of [mound.height - 0.5, mound.height + 40])
    assert.ok(Math.abs(fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth }, from).mound.height - mound.height) < 1e-5);
});

type Section = Pick<ReturnType<typeof fillHumanBust>, "mound" | "full">;

function matchesSection(actual: Section, reference: Section, radius: number): boolean {
  // Each ray has the same local origin and direction. Its radial
  // difference is the displacement of the final point on that ray.
  return actual.full.length === reference.full.length &&
    actual.full.every((r, i) => humanApproximation.position([r, 0, 0], [reference.full[i]!, 0, 0], radius)) &&
    humanApproximation.size(actual.mound.height, reference.mound.height, radius) &&
    humanApproximation.angle(actual.mound.direction, reference.mound.direction);
}

test("final section bounds include a half percent and half a degree across the turn", () => {
  const radius = 200;
  const mound = { ...BASE, height: 50, direction: 359.75 };
  const full = CAGE.map((_, i) => raiseHumanBust(radius, mound, i, 0));
  const reference = { full, mound };
  // Perturb only one output at a time. A mean error over the whole
  // contour would conceal even the largest displacement at the crest.
  for (const [delta, ok] of [[0.875, true], [1, true], [1.125, false]] as const) {
    const moved = full.slice();
    moved[359] = full[359]! + delta;
    assert.equal(matchesSection({ full: moved, mound }, reference, radius), ok);
    const taller = { ...mound, height: mound.height + delta / 4 };
    assert.equal(matchesSection({ full, mound: taller }, reference, radius), ok);
    const turned = { ...mound, direction: delta / 2 - 0.25 };
    assert.equal(matchesSection({ full, mound: turned }, reference, radius), ok);
  }
});

test("final section and direction match an independently drawn mound at both scales", () => {
  for (const factor of [1, 0.5]) {
    const radius = 130 * factor;
    const cage = new Float64Array(360).fill(radius);
    const ribs: IHumanLimbSkin = { ...RIBS, radius: () => radius };
    const target = { ...BASE, height: 40 * factor, direction: 62.5 };
    const at = (angle: number) => raiseHumanBust(radius, target, angle, 0);
    const expected = cage.map((_, i) => at(i));
    const width = 2 * pointHumanBust(expected, at);
    const girth = tapeHumanSkin(expected);
    const { mound, full } = fillHumanBust(ribs, cage, BASE, { width, girth }, 0);
    assert.ok(full.some((r, i) => r !== expected[i]));
    assert.ok(matchesSection({ full, mound }, { full: expected, mound: target }, radius));
    assert.ok(humanApproximation.size(tapeHumanSkin(full), girth));
  }
});

test("the chest probe keeps the tape, calliper and slope in their own units at both scales", () => {
  for (const factor of [1, 0.5]) {
    const girth = 900 * factor;
    const width = 130 * factor;
    const scale = girth / (200 * Math.PI);
    const read = (step: number) => {
      const radius = 130 * factor + step * scale;
      const ribs: IHumanLimbSkin = { ...RIBS, radius: () => radius };
      const cage = new Float64Array(360).fill(radius);
      const { full, mound, slant } = fillHumanBust(ribs, cage, BASE, { width, girth }, 0);
      const tape = tapeHumanSkin(full) - girth;
      const peak = pointHumanBust(full, (turn) => raiseHumanBust(radius, mound, turn, 0));
      assert.ok(Math.abs(2 * peak - width) < 0.1);
      assert.ok(Math.abs(tape) < 0.01);
      assert.ok(Math.abs(slant) < 0.005 * scale);
      return { tape, slant };
    };
    // The fitted rows use the errors divided by their respective
    // weights. Differencing them over a rib probe amplifies both.
    const from = read(0);
    const to = read(0.01);
    assert.ok(Math.abs(to.tape - from.tape) / 0.01 <= 0.001 * scale);
    assert.ok(Math.abs(to.slant - from.slant) / 0.01 <= 0.0004 * scale);
  }
});

test("the lower endpoint reuses the bare cage through successive tape searches", () => {
  for (const count of [1, 2]) {
    let sections = 0;
    let reads = 0;
    const ribs: IHumanLimbSkin = {
      ...RIBS,
      radius: () => {
        ++reads;
        return 130;
      },
    };
    const cage: Float64Array = CAGE.slice();
    cage.map = (...args) => {
      ++sections;
      return CAGE.map(...args);
    };
    for (let i = 0; i < count; ++i) for (const girth of [850, 900, 950]) {
      const { mound, full } = fillHumanBust(ribs, cage, BASE, { width: 130, girth }, 0);
      assert.ok(Math.abs(tapeHumanSkin(full) - girth) < 0.01);
      assert.deepEqual(full, CAGE.map((radius, degree) => raiseHumanBust(radius, mound, degree, 0)));
    }
    // Seven raised sections for the shallow case and six each for
    // the other two. Each projection formerly read the lower endpoint
    // again and the three searches together used 654 rib reads.
    assert.ok(sections <= 19 * count, String(sections));
    assert.ok(reads <= 3 * 210 * count, String(reads));
  }
});

test("their points stand as far apart as they were asked for, before the skin between them", (): void => {
  const { full, ahead, slant } = fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth: 900 }, 0);
  assert.ok(Math.abs(2 * pointHumanBust(full) - 130) < 0.2 && Math.abs(slant) < 1e-6, `${2 * pointHumanBust(full)} and ${slant}`);
  assert.ok(ahead > full[90]!, `${ahead} and ${full[90]}`);
});

test("ribs wider than the tape have no breasts", (): void => {
  const { mound, full } = fillHumanBust(RIBS, CAGE, BASE, { width: 110, girth: 800 }, 20);
  assert.equal(mound.height, 0);
  assert.deepEqual(full, CAGE);
});
