import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { aimHumanBreast } from "./aimHumanBreast";
import { fillHumanBust } from "./fillHumanBust";
import { pointHumanBust } from "./pointHumanBust";
import { raiseHumanBust } from "./raiseHumanBust";
import { tapeHumanSkin } from "./tapeHumanSkin";

const BASE = { place: 2, half: 34.5, fold: 0.24, upper: 0.48 } as const;
const RIBS: IHumanLimbSkin = { middle: () => [0, 0], radius: () => 130 };
const CAGE: Float64Array = new Float64Array(360).fill(130);

test.each([19, 21])("the bracket about %i retains the accepted endpoint without drawing a third section", (from) => {
  // Construct the target at a known height, independently of the tape search.
  const height = 20;
  const width = 130;
  const { direction, ahead, slant } = aimHumanBreast(RIBS, BASE, width, height);
  const mound = { ...BASE, direction, height };
  const full = CAGE.map((radius, turn) => raiseHumanBust(radius, mound, turn, 0));
  const girth = tapeHumanSkin(full);
  // The direction search reads the median once per trial on this round cage.
  let medians = 0;
  const ribs: IHumanLimbSkin = {
    ...RIBS,
    radius: (place, turn) => {
      if (turn === 90) ++medians;
      return RIBS.radius(place, turn);
    },
  };
  const filled = fillHumanBust(ribs, CAGE, BASE, { width, girth }, from);
  assert.deepEqual(filled, { mound, full, ahead, slant });
  assert.equal(medians, 2);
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
  assert.deepEqual(filled, draw(accepted));
});

test.each([850, 900, 950])("breasts fill a tape of %s", (girth): void => {
  const { mound, full } = fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth }, 0);
  assert.ok(mound.height > 0 && Math.abs(tapeHumanSkin(full) - girth) < 1e-5, `${tapeHumanSkin(full)}`);
  // Where the search begins changes nothing.
  for (const from of [mound.height - 0.5, mound.height + 40])
    assert.ok(Math.abs(fillHumanBust(RIBS, CAGE, BASE, { width: 130, girth }, from).mound.height - mound.height) < 1e-5);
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
