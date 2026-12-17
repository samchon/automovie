import type { IAutoMovieViewChain } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicSection } from "../../../generation/body/surface/AutoMovieHumanConicSection";
import { certifyHumanMeasuredSection } from "./certifyHumanMeasuredSection";

test("the enclosure detects a displaced stored control with unchanged endpoints", (): void => {
  const r: number = Math.SQRT2 - 1;
  const section: IAutoMovieViewChain.ISection = AutoMovieHumanConicSection.chain(
    [100, 0, 100, -100, r, r],
    AutoMovieHumanConicSection.bilateral(0),
  );
  const girth: number = 200 * Math.PI;
  certifyHumanMeasuredSection(section, girth);
  section.arcs[0]!.control[1] -= 5;
  assert.throws((): void => certifyHumanMeasuredSection(section, girth));
});

test("the enclosure reads the stored weight independently of the layout", (): void => {
  const section: IAutoMovieViewChain.ISection = AutoMovieHumanConicSection.chain(
    [50, 0, 50, -50, 0.5, 0.5],
    AutoMovieHumanConicSection.bilateral(0),
  );
  const target: number = 200 * (1 + Math.asinh(1) / Math.SQRT2);
  certifyHumanMeasuredSection(section, target);
  section.arcs[0]!.weight = 2;
  assert.throws((): void => certifyHumanMeasuredSection(section, target), /outside certified/);
  section.arcs[0]!.weight = 0;
  assert.throws((): void => certifyHumanMeasuredSection(section, target), /unrepresentable/);
});

test("both ends of the true perimeter enclosure must meet the residual budget", (): void => {
  const r: number = Math.SQRT2 - 1;
  const section: IAutoMovieViewChain.ISection = AutoMovieHumanConicSection.chain(
    [100, 0, 100, -100, r, r],
    AutoMovieHumanConicSection.bilateral(0),
  );
  const girth: number = 200 * Math.PI;
  const error: number = 2 * Math.sqrt(Number.EPSILON) * girth;
  for (const target of [girth - error, girth + error])
    assert.throws((): void => certifyHumanMeasuredSection(section, target), /outside certified/);
});

test("a backward turn cannot certify a perimeter by summing the arcs", (): void => {
  const section: IAutoMovieViewChain.ISection = AutoMovieHumanConicSection.chain(
    [100, 0, 100, -100, 0.5, 0.5],
    AutoMovieHumanConicSection.bilateral(0),
  );
  section.arcs[0]!.control = [40, 40];
  assert.throws((): void => certifyHumanMeasuredSection(section, 600), /convex turn/);
});
