import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieEnvironmentModule, IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import { drawElevator } from "../passenger-conveyance/drawElevator";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { buildLiftEnvironment } from "./buildLiftEnvironment";
import { drawLift } from "./drawLift";

/** A shaft at (10, 2, 5) turned a quarter about +Y, so local (x, z) lies at world (z, -x). */
const FRAME: IAutoMovieTransform = {
  translation: { x: 10, y: 2, z: 5 },
  rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
  scale: { x: 1, y: 1, z: 1 },
};
const context: IAutoMovieEnvironmentModule.IContext = {
  id: "atrium/lift",
  seed: undefined,
  frame: FRAME,
  anchor: (id: string) => {
    throw new Error(`no anchor ${id}`);
  },
};
const stops = [
  { id: "lobby", height: 0 },
  { id: "mezzanine", height: 4 },
  { id: "roof", height: 9 },
];
const [gap, landingDepth] = [0.05, 1.5];
const car = requireArchetypeFixture(drawElevator({}, 7)).values as Readonly<Record<AutoMovieArchetypeElevator.Dimension, number>>;
const build = () =>
  requireArchetypeFixture(
    buildLiftEnvironment({
      context,
      dimensions: requireArchetypeFixture(drawLift(gap, landingDepth, stops, car.doorHeight)),
      car,
      gap,
      landingDepth,
      stops,
      rest: { stop: "lobby", doors: "open" },
    }),
  );
const close = (a: number, b: number, what: string): void => assert.ok(Math.abs(a - b) <= 1e-12, `${what}: ${a} is not ${b}`);

test("carries the cab over the full rise and stops it at every sill", (): void => {
  const [connector] = build().environment.connectors;
  const [carriage] = connector?.operation?.carriages ?? [];
  assert.ok(carriage?.motion.kind === "prismatic");
  assert.equal(carriage.motion.max, 9);
  assert.deepEqual(
    connector?.operation?.states.map(({ id, carriages }) => [id, carriages[0]?.value]),
    [["lobby", 0], ["mezzanine", 4], ["roof", 9]],
  );
});

test("anchors each sill on the shaft axis and its approach a gap and landing out along the turned +Z", (): void => {
  const { anchors, environment } = build();
  for (const { id, height } of stops) {
    const sill = anchors[id];
    const approach = anchors[`${id}/approach`];
    assert.ok(sill && approach, id);
    close(sill.translation.x, 10, `${id} sill x`);
    close(sill.translation.y, 2 + height, `${id} sill y`);
    close(sill.translation.z, 5, `${id} sill z`);
    close(approach.translation.x, 10 + gap + landingDepth, `${id} approach x`);
    close(approach.translation.z, 5, `${id} approach z`);
  }
  assert.deepEqual(environment.walkable, stops.map(({ id }) => `atrium/lift/stops/${id}/floor`));
});
