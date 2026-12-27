import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieHumanScalpPoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { followHumanHairline } from "./followHumanHairline";

const CENTRE: AutoMovieVector3Tuple = [0.01, 1.5, 0];

/** Radius of the round head, metres. */
const RADIUS: number = 0.1;

const LINE: readonly IAutoMovieHumanScalpPoint[] = [
  { bearing: 0, elevation: 40 }, { bearing: 60, elevation: 30 }, { bearing: 100, elevation: 5 },
  { bearing: 140, elevation: -25 }, { bearing: 180, elevation: -35 },
];

function point(bearing: number, elevation: number): AutoMovieVector3Tuple {
  const [turn, rise]: [number, number] = [bearing * Math.PI / 180, elevation * Math.PI / 180];
  return [
    CENTRE[0] + RADIUS * AutoMovieGeometryMath.cos(rise) * AutoMovieGeometryMath.cos(turn),
    CENTRE[1] + RADIUS * AutoMovieGeometryMath.sin(rise),
    CENTRE[2] + RADIUS * AutoMovieGeometryMath.cos(rise) * AutoMovieGeometryMath.sin(turn),
  ];
}

test("the line runs through its places on both sides and closes behind the head", (): void => {
  const line: ReturnType<typeof followHumanHairline> = followHumanHairline(LINE, CENTRE);
  for (const { bearing, elevation } of LINE)
    for (const side of [-1, 1]) assert.ok(nclose(line(point(side * bearing, elevation)), 0, 1e-12));
  assert.ok(nclose(line(point(179.999, -30)), line(point(-179.999, -30)), 1e-9));
  assert.ok(nclose(line(point(0, 50)), RADIUS * 10 * Math.PI / 180, 1e-12));
  assert.ok(line(point(90, -60)) < 0);
  // One place alone is a level line.
  const level: typeof line = followHumanHairline([{ bearing: 20, elevation: 10 }], CENTRE);
  for (const bearing of [-150, 0, 77]) assert.ok(nclose(level(point(bearing, 10)), 0, 1e-12));
});

test("temples 15 mm higher raise the line there alone, and a receding one moves up in front", (): void => {
  const rise: number = 0.015 / RADIUS * 180 / Math.PI;
  const line: ReturnType<typeof followHumanHairline> = followHumanHairline(LINE, CENTRE);
  const raised: typeof line = followHumanHairline(
    LINE.map((place) => place.bearing === 60 ? { ...place, elevation: place.elevation + rise } : place), CENTRE,
  );
  for (const side of [-60, 60]) assert.ok(nclose(line(point(side, 20)) - raised(point(side, 20)), 0.015, 1e-9));
  for (const bearing of [0, 100, 140, 180])
    assert.ok(nclose(line(point(bearing, 20)), raised(point(bearing, 20)), 1e-12));
  const receding: typeof line = followHumanHairline(LINE, CENTRE, 0.02);
  assert.ok(nclose(line(point(0, 20)) - receding(point(0, 20)), 0.02, 1e-12));
  for (const bearing of [90, 180]) assert.ok(nclose(line(point(bearing, 20)), receding(point(bearing, 20)), 1e-9));
});
