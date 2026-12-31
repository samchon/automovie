import type { IAutoMovieEnvironmentRouteGraph } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { createWaveLaw } from "../test/water/createWaveLaw";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import { environmentFrame } from "./environmentFrame";

const frame = environmentFrame({ x: 0, y: 0, z: 0 });
const sea = {
  type: "sea", seed: "bay", wind: { x: 6, y: 0, z: 0 }, shortest: 1, count: 16, choppiness: 0.5, level: 0,
} as const;
const swell = {
  type: "gerstner", level: 0,
  waves: [{ direction: { x: 1, y: 0, z: 0 }, length: 2, amplitude: 0.125, steepness: 0.5, phase: 180 }],
} as const;

function lake(waves: ICompiledWaterBody["waves"]): ICompiledWaterBody {
  return {
    id: "bay", path: ["yard", "bay"], frame, waves, restLevel: 1, bedDepth: 2,
    levelAnchor: { x: 1, y: 1, z: 0 }, regionSpaceId: null, unbounded: false,
    bounds: { min: { x: 0.9, y: -1, z: -1 }, max: { x: 1.1, y: 1, z: 1 } },
  };
}

/** The sea stands for two waves that cross at a crest at (1, 0). */
const law = createWaveLaw([
  { direction: { x: 1, y: 0, z: 0 }, length: 2, amplitude: 0.0625, steepness: 0.25, phase: 180 },
  { direction: { x: 0, y: 0, z: 1 }, length: 2, amplitude: 0.0625, steepness: 0.25, phase: 0 },
]);
const prepare = (props: Parameters<typeof AutoMovieGeometryEnvironment.prepareWaterQuery>[0]) =>
  AutoMovieGeometryEnvironment.prepareWaterQuery({ prepareWaves: law, ...props });
// Every wave stands at its crest at (1, 0) at second 0. Under 9.80665 m/s² a wave of 2 m then runs
// 0.3274951 rad past half a turn in 0.625 s, so the place lies v from a trough, where
// v + steepness * sin(v) = 0.3274951, and stands amplitude * cos(v) below rest.
// By hand v is 0.2189115 at a steepness of 0.5 and 0.2625976 at 0.25.
for (const [field, reference] of [
  [sea, [1.125, 0.8792851]],
  [swell, [1.125, 0.8779831984643622]],
] as const) {
  it("reads the prepared " + field.type + " surface and bounds a narrow ford", () => {
    for (const level of [0, 0.375, 0]) {
      const water = lake({ ...field, level });
      const query = prepare({ waters: [water] });
      for (const [second, expected] of [[0, reference[0]], [0.625, reference[1]]] as const) {
        const height = query.surfaceAt(1, 0, second)!.level;
        assert.ok(Math.abs(height - (expected + level)) <= 1e-5, String(height));
        for (const xs of [[0, 4], [4, 0], [0, 1, 4]] as const) {
          const point = (x: number) => ({ x, y: 0, z: 0 });
          const link: IAutoMovieEnvironmentRouteGraph.ILink = {
            from: "a", to: "b", connectorId: "ford", fixtureId: null, length: 4,
            sections: [{ kind: "level", width: 1, height: null, surfaceId: null, spaceId: "bay",
              availableStart: null, points: [point(xs[0]), point(xs[1]), ...xs.slice(2).map(point)] }],
          };
          const portals = ["a", "b"].map((id) => ({
            id, spaceId: id, frame, kind: "path" as const, width: 1, height: null,
          }));
          for (const maxWaterDepth of [expected + level - 0.001, expected + level + 0.1]) {
            const trial = AutoMovieGeometryEnvironment.planLinkRoute({
              graph: { portals, links: [link] }, from: "a", to: "b",
              fluidDepth: (section, edge) => query.fluidDepth(section, edge, second),
              body: { shapes: [], contacts: [{ x: 0, z: 0 }], slope: 0, step: 0, gap: 0,
                turning: { radius: 0, courses: [0] }, maxWaterDepth },
            });
            assert.equal(trial.success, maxWaterDepth > expected + level);
            if (!trial.success) {
              assert.equal(trial.errors[0]!.kind, "depth");
              assert.ok(trial.errors[0]!.measured! > maxWaterDepth);
            }
          }
        }
      }
    }
  });
}

it("hands each edited sea to the law and rotates its surface with the selected parcel", () => {
  const original = prepare({ waters: [lake(sea)] });
  const sample = original.surfaceAt(1, 0, 0.625)!.level;
  // The law draws the band, so an edit has to reach it whole, once and with no wave of another sea.
  const asked: unknown[] = [];
  const edits = [{ seed: "other" }, { count: 8 }, { shortest: 0.3 }].map((change) => ({ ...sea, ...change }));
  for (const edited of edits) {
    const query = prepare({
      waters: [lake(edited)], prepareWaves: (waves) => { asked.push(waves); return law(waves); },
    });
    for (const second of [0.625, 0, 0.625]) query.surfaceAt(1, 0, second);
  }
  assert.deepEqual(asked, edits);
  const child = prepare({ waters: [{
    ...lake(sea), frame: { position: { x: 8, y: 0, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
    bounds: { min: { x: 6.9, y: -1, z: 2 }, max: { x: 7.1, y: 1, z: 4 } },
  }] });
  assert.equal(child.surfaceAt(7, 3, 0.625)!.level, sample);
  assert.equal(original.surfaceAt(1, 0, 0.625)!.level, sample);
  assert.equal(original.wavesPreparedCount, 1);
});
