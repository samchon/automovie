import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanConicLoftCreate } from "./humanConicLoftCreate";
import { humanConicLoftPart } from "./humanConicLoftPart";
import { humanConicSectionChain } from "../conic-section/humanConicSectionChain";
import { humanConicSectionInflected } from "../conic-section/humanConicSectionInflected";

const LAST: number = 30;
const TIP: number = 36;
const TOLERANCE: number = 1e-6;

test("shrinks the entire grooved section around its authored path", (): void => {
  const { family, section } = groovedFamily();
  const profile = humanConicSectionChain(section, family.layout);
  assert.equal(profile.fault, null);
  assert.equal(profile.arcs.slice(0, 4).length, 4);
  for (const [i, curvatureSign] of [1, -1, -1, 1].entries()) {
    assert.ok(profile.arcs[i]!.curvature.every((value) => value * curvatureSign > 0));
  }

  const loft = humanConicLoftCreate(family, stations());
  assert.deepEqual(loft.diagnostics, []);
  assert.ok(loft.chain !== null);
  const read = AutoMovieEngineLoftPoint.point;
  const first = read(loft.chain, LAST, 0);
  close(first[0], 12);
  close(first[1], 0);
  close(first[2], LAST);

  // Between cap knots the displayed loft splines the outline coordinates.
  // Its scale may be interpolated, but every phase must use that same scale.
  const samples = [31, 33, 35].map((station) => ({
    station,
    scale: read(loft.chain!, station, 0)[0] / first[0],
  }));
  const [near, middle, far] = samples;
  assert.ok(near!.scale < 1 && near!.scale > middle!.scale);
  assert.ok(middle!.scale > far!.scale && far!.scale > 0);

  const phases: number[] = Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36);
  for (const phase of phases) {
    const [u, v] = read(loft.chain, LAST, phase);
    for (const { station, scale } of samples) {
      const point = read(loft.chain, station, phase);
      close(point[0], scale * u);
      close(point[1], scale * v);
      close(point[2], station);
    }
    const pole = read(loft.chain, TIP, phase);
    close(pole[0], 0);
    close(pole[1], 0);
    close(pole[2], TIP);
  }
});

test("applies the exact cap cubic and off-axis centre at the authored outline knots", (): void => {
  const { family } = groovedFamily();
  const sample = stations();
  const plain = humanConicLoftPart(family, sample);
  const displaced = humanConicLoftPart(
    { ...family, tips: [null, { from: LAST, tip: TIP, centre: [3, 0] }] },
    sample,
  );
  assert.equal(plain.pole, "top");
  assert.equal(displaced.pole, "top");

  // The four guide coordinates of the manufactured section are +12, -12,
  // +8 and -8 mm before scaling. Only the u direction is offset.
  const guides = [
    { original: plain.front.positive, offset: displaced.front.positive, size: 12, translated: true },
    { original: plain.front.negative, offset: displaced.front.negative, size: -12, translated: true },
    { original: plain.side.positive, offset: displaced.side.positive, size: 8, translated: false },
    { original: plain.side.negative, offset: displaced.side.negative, size: -8, translated: false },
  ];
  for (const { original, offset, size, translated } of guides) {
    const caps = original.knots.filter(({ station }) => station > LAST);
    const offsets = new Map(offset.knots.map(({ station, value }) => [station, value]));
    assert.ok(caps.length > 3);
    assert.equal(caps.at(-1)!.station, TIP);
    for (const { station, value } of caps) {
      const g: number = shrink(station);
      const chartShift: number = translated ? 6 * g * (1 - g) ** 2 : 0;
      const actual = offsets.get(station);
      assert.ok(actual !== undefined);
      close(value, size * g);
      close(actual, size * g + chartShift);
    }
  }
});

function groovedFamily(): {
  family: IAutoMovieHumanConicLoft.IFamily;
  section: number[];
} {
  const section: number[] = [
    12, 0,
    0.55, 0.65, 0.6, 0.8, -0.07, // Groove entry, floor, and exit.
    0.4, 0, 8, 0.4, -12, 0, 0.4, 0, -8, 0.4,
    0.6, ...new Array<number>(10).fill(0.5),
  ];
  return {
    section,
    family: {
      name: "groove-tip",
      centres: [[0, 0, 0], [0, 0, 40]],
      halves: [],
      up: [1, 0, 0],
      layout: humanConicSectionInflected(1, [0]),
      knots: [0, 20, LAST],
      values: section.map((value) => [value, value, value]),
      tips: [null, { from: LAST, tip: TIP }],
    },
  };
}

function stations(): number[] {
  return Array.from({ length: 2 * TIP + 1 }, (_, i) => i / 2);
}

function shrink(station: number): number {
  // With zero wall slope and curvature, the stated cap cubic is 1 - (1 - t)^3.
  return Math.sqrt(1 - ((station - LAST) / (TIP - LAST)) ** 3);
}

function close(actual: number, expected: number): void {
  assert.ok(
    Math.abs(actual - expected) <= TOLERANCE,
    "expected " + expected + " mm, received " + actual + " mm",
  );
}
