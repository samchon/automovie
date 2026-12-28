import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type { IAutoMovieStagedMotion, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { cubeModel } from "../../test/saloonRooms";
import { createPartPlay } from "./createPartPlay";

describe("createPartPlay per-body reader narrowing (C-I)", (): void => {
  test("reads only the requested body and its holders on sample and world", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([cubeModel("cube", 0.2)]).success);
      const compiled = compiler.model.product({ target: "part-model", id: "cube" }, { type: "joints" });
      assert.ok(compiled.success);

      const still = { x: 0, y: 0, z: 0, w: 1 } as const;
      const bodyDecl = (id: string, x: number, fixed: boolean) => ({
        id,
        rig: { type: "reference" as const, target: "part-model" as const, id: "cube" },
        fixed,
        start: { in: { type: "world" as const }, place: { position: { x, y: 0, z: 0 }, rotation: still } },
      });
      const move = (id: string, body: string, toX: number) => ({
        type: "path" as const,
        id,
        during: { type: "interval" as const, from: { type: "instant" as const, id: "start" }, to: { type: "instant" as const, id: "end" } },
        pace: { type: "eased" as const },
        course: {
          type: "points" as const,
          frame: { type: "body" as const, body },
          in: { type: "world" as const },
          points: [{ place: { x: toX, y: 0, z: 0 } }],
          attitude: { type: "free" as const },
        },
      });
      const staging: IAutoMovieStaging = {
        type: "staging",
        id: "narrow-bodies",
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
        end: { type: "instant", id: "end" },
        bodies: [
          bodyDecl("carrier", 0, true),
          bodyDecl("rider", 0, false),
          bodyDecl("b2", 2, true),
          bodyDecl("b3", 4, true),
          bodyDecl("b4", 6, true),
          bodyDecl("b5", 8, true),
        ],
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "end", at: { type: "second", second: 1 } },
          move("m0", "carrier", 1),
          {
            type: "relation",
            id: "carry",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "end" } },
            meet: "frames",
            a: { type: "body", body: "carrier" },
            b: { type: "body", body: "rider" },
          },
          move("m2", "b2", 3),
          move("m3", "b3", 5),
          move("m4", "b4", 7),
          move("m5", "b5", 9),
        ],
      };
      assert.ok(compiler.add(staging).success);
      const motionResult = compiler.staging.motion({ staging: "narrow-bodies" });
      assert.ok(motionResult.success && motionResult.value !== null);
      const baseMotion: IAutoMovieStagedMotion = motionResult.value;

      // Wrap curves owned exclusively by unrelated bodies b2..b5 so any read increments the counter.
      const usedByCarrierOrRider: Set<number> = new Set();
      for (const idx of [0, 1]) {
        const body = baseMotion.bodies[idx]!;
        for (const p of [...body.placements, ...(body.parted ?? [])]) {
          usedByCarrierOrRider.add(p.place);
          usedByCarrierOrRider.add(p.attitude);
        }
        for (const c of body.coordinates) usedByCarrierOrRider.add(c);
      }
      let unrelatedCurveReads: number = 0;
      const trackedMotion: IAutoMovieStagedMotion = {
        ...baseMotion,
        curves: baseMotion.curves.map((curve, index) => {
          if (usedByCarrierOrRider.has(index)) return curve;
          const { coefficients } = curve;
          return Object.defineProperty({ ...curve }, "coefficients", {
            enumerable: true,
            get() {
              ++unrelatedCurveReads;
              return coefficients;
            },
          });
        }),
      };

      const targetCompiled = {
        ports: { middle: { link: "root", frame: { translation: { x: 0, y: 0, z: 0 }, rotation: still, scale: { x: 1, y: 1, z: 1 } } } },
        controls: {},
      } as unknown as IAutoMovieGeometryPartCompiled;

      const play = createPartPlay({
        revision: 1,
        duration: 1,
        motion: trackedMotion,
        targetBody: "rider",
        targetCompiled,
        request: { ports: ["middle"], controls: [] },
        checkClearance: () => ({ success: true, value: { type: "clear", minimumLowerBound: 1, interval: [0, 1], shape: "proxy" } }),
      });

      try {
        const sampled = play.sample(0.5);
        assert.ok(sampled.success);
        const world = play.world("rider", 0.5);
        assert.ok(world.success);
        // Zero curves of the 4 unrelated moving bodies were evaluated.
        assert.equal(unrelatedCurveReads, 0);
        // Positive control: rider carried by carrier still receives carrier's moved world X (~0.5 m) and support.
        assert.ok(world.value.frame.xyz[0] > 0.45 && world.value.frame.xyz[0] < 0.55);
        assert.equal(world.value.support, "carrier");

        // Positive control: querying an unrelated body actually reads its curve.
        const other = play.world("b2", 0.5);
        assert.ok(other.success);
        assert.ok(unrelatedCurveReads > 0);
        assert.ok(other.value.frame.xyz[0] > 2.45 && other.value.frame.xyz[0] < 2.55);
      } finally {
        play.close();
      }
    } finally {
      compiler.close();
    }
  });
});
