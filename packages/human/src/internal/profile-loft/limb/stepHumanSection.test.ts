import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { roundHumanSection } from "./roundHumanSection";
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
});
