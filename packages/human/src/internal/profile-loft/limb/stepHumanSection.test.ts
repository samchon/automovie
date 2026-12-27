import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roundHumanSection } from "./roundHumanSection";
import { roundHumanTrunkSection } from "./roundHumanTrunkSection";
import { spanHumanSkin } from "./spanHumanSkin";
import { stepHumanSection } from "./stepHumanSection";
import { tapeHumanSkin } from "./tapeHumanSkin";

type Section = Parameters<typeof stepHumanSection>[0];

/** A section with two muscles in front, its back where it was asked for. */
const draw = ({ radius, ratio, square }: Section, muscle: number, behind: number | null): number[] =>
  Array.from({ length: 360 }, (_, i) => {
    const turn: number = i * Math.PI / 180;
    const [across, ahead]: [number, number] = [2 * radius / (1 + ratio), 2 * radius * ratio / (1 + ratio)];
    const bump = (from: number): number => {
      const offset: number = (i - from) / 32;
      return muscle * AutoMovieGeometryMath.exp(-offset * offset);
    };
    return roundHumanSection(square)(AutoMovieGeometryMath.cos(turn) / across, AutoMovieGeometryMath.sin(turn) / (i > 180 ? behind ?? ahead : ahead)) + bump(58) + bump(122);
  });
const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

describe("one step of a section", (): void => {
  test("a full trunk quadrant keeps both callipers while the tape still fits within its box", () => {
    const start = { radius: 110, ratio: 0.75, square: 0.35, held: false };
    const goal = draw({ ...start, square: 0.375 }, 0, null);
    const size = [spanHumanSkin(goal, 0), spanHumanSkin(goal, 90)] as const;
    let state: Section = start;
    for (let i = 0; i < 10; ++i) {
      const skin = draw(state, 0, null);
      state = stepHumanSection(state, null, skin, size, tapeHumanSkin(goal) - tapeHumanSkin(skin), true, roundHumanTrunkSection);
    }
    assert.equal(state.held, false);
    const fitted = draw(state, 0, null);
    near(tapeHumanSkin(fitted), tapeHumanSkin(goal), 0.01);
    near(spanHumanSkin(fitted, 0), size[0], 0.01);
    near(spanHumanSkin(fitted, 90), size[1], 0.01);
  });
  test.each([
    [0, null], [0, 143], [16, null], [16, 143],
  ] as const)("leads to the breadth, the depth and the tape at once, with muscles of %s and a back at %s", (muscle, behind): void => {
    let section: Section = { radius: 907 / (2 * Math.PI), ratio: 0.8, square: 0, held: false };
    for (let round: number = 0; round < 30; ++round) {
      const radii: number[] = draw(section, muscle, behind);
      section = stepHumanSection(section, behind && [behind, 0], radii, [280, 239], 907 - tapeHumanSkin(radii), round > 20);
    }
    const radii: number[] = draw(section, muscle, behind);
    const found: string = JSON.stringify(section);
    assert.equal(section.held, false, found);
    near(spanHumanSkin(radii, 0), 280, 0.01);
    near(spanHumanSkin(radii, 90), 239, 0.01);
    near(tapeHumanSkin(radii), 907, 0.01);
  });

  test("leaves the depth that the back still gains to the back", (): void => {
    const section: Section = { radius: 130, ratio: 0.8, square: 0, held: false };
    const radii: number[] = draw(section, 0, 90);
    const size: readonly [number, number] = [spanHumanSkin(radii, 0), spanHumanSkin(radii, 90) + 20];
    const { radius, ratio } = stepHumanSection(section, [90, 20], radii, size, 0, false);
    near(radius, 130, 1e-9);
    near(ratio, 0.8, 1e-9);
  });

  test("gives up the size only where it stands at the limit of its corners and wants to pass it", (): void => {
    const step = (square: number, last: boolean): Section => {
      const section: Section = { radius: 130, ratio: 0.8, square, held: false };
      const radii: number[] = draw(section, 0, null);
      return stepHumanSection(section, null, radii, [spanHumanSkin(radii, 0), spanHumanSkin(radii, 90)], 200, last);
    };
    assert.deepEqual([step(0.1, true).held, step(0.35, false).held, step(0.35, true).held], [false, false, true]);
    assert.equal(step(0.1, true).square, 0.35);
    // The tape then sizes the whole section.
    near(step(0.35, true).radius, 130 + 200 / (2 * Math.PI), 1e-9);
    near(step(0.35, true).ratio, 0.8, 1e-9);
  });

  test("skips outline probes when held and reuses precomputed spans and tape with exact Object.is parity", (): void => {
    const section: Section = { radius: 130, ratio: 0.8, square: 0.15, held: false };
    const radii: number[] = draw(section, 12, 95);
    const drawn = tapeHumanSkin(radii);
    const breadth = spanHumanSkin(radii, 0);
    const depth = spanHumanSkin(radii, 90);
    const counted = (raw: readonly number[]) => {
      let reads = 0;
      const proxy = new Proxy(raw, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          return Reflect.get(target, prop, receiver);
        },
      });
      return { proxy, reads: () => reads };
    };
    let outlines = 0;
    const trackedOutline: typeof roundHumanSection = (sq) => {
      ++outlines;
      return roundHumanSection(sq);
    };
    // Held section: zero outline calls and zero radii reads when spans are known.
    const heldSection: Section = { ...section, held: true };
    const heldRef = stepHumanSection(heldSection, [95, 2], radii, [280, 239], 45, true, roundHumanSection);
    const heldRadii = counted(radii);
    outlines = 0;
    const heldOpt = stepHumanSection(
      heldSection,
      [95, 2],
      heldRadii.proxy,
      [280, 239],
      45,
      true,
      trackedOutline,
      { drawn, breadth, depth },
    );
    assert.equal(outlines, 0);
    assert.equal(heldRadii.reads(), 0);
    for (const key of ["radius", "ratio", "square", "held"] as const)
      assert.ok(Object.is(heldOpt[key], heldRef[key]), key);

    // Free section with known spans and tape: exactly 360 radii reads (one trial pass) and Object.is parity.
    const freeRef = stepHumanSection(section, [95, 2], radii, [280, 239], 45, false, roundHumanSection);
    const freeRadii = counted(radii);
    outlines = 0;
    const freeOpt = stepHumanSection(
      section,
      [95, 2],
      freeRadii.proxy,
      [280, 239],
      45,
      false,
      trackedOutline,
      { drawn, breadth, depth },
    );
    assert.equal(outlines, 2);
    assert.equal(freeRadii.reads(), 360);
    for (const key of ["radius", "ratio", "square", "held"] as const)
      assert.ok(Object.is(freeOpt[key], freeRef[key]), key);
  });
});
