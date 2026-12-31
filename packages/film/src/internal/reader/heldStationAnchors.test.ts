import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmOperations } from "../../operations/AutoMovieFilmOperations";

describe("AST-UT-09 held camera station anchor pruning and standalone motion-only display (#8565)", (): void => {
  test("resolves environment.anchor only for active stations at N=8 and 2N=16 keys and uses staging.motion for film.display/view", (): void => {
    const emptyMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "st",
      digest: "",
      interval: { start: 0, end: 20 },
      relations: [],
      events: [],
      instants: [],
      curves: [],
      orders: [{ interval: { start: 0, end: 20 }, bodies: Int32Array.of() }],
      bodies: [],
    };

    function runForKeyCount(keyCount: number, holdSecond: number) {
      let anchorCalls: number = 0;
      let compileCalls: number = 0;
      let motionCalls: number = 0;
      const keys = Array.from({ length: keyCount }, (_, i) => ({
        seconds: i,
        placement: {
          type: "fixed" as const,
          frame: {
            position: { x: 0, y: 1, z: 4 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          anchor: ["room", `k${i}`] as readonly [string, ...string[]],
        },
        easing: {
          x1: 0,
          y1: 0,
          x2: 1,
          y2: 1,
        },
      }));
      const shot = {
        type: "shot",
        id: "held-shot",
        name: null,
        scene: { type: "reference", target: "scene", id: "sc" },
        subjects: [],
        source: {
          start: { type: "second", seconds: 0 },
          end: { type: "second", seconds: keyCount },
        },
        placement: { type: "keys", keys },
        solve: { type: "hold", seconds: holdSecond },
        lens: {
          focalLength: 50,
          sensorWidth: 36,
          sensorHeight: 24,
          shiftX: 0,
          shiftY: 0,
          near: 0.1,
          far: 100,
        },
        focus: { type: "distance", metres: 4 },
        exposure: { aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
        clearance: { type: "refuse", radius: 0.1 },
        lightSet: null,
      };
      const members: Record<string, unknown>[] = [
        { type: "environment", id: "env", entries: [] },
        {
          type: "staging",
          id: "st",
          bodies: [],
          tolerance: { distance: 0.01, angle: 0.1, time: 0.001 },
        },
        {
          type: "scene",
          id: "sc",
          name: null,
          staging: { type: "reference", target: "staging", id: "st" },
          environment: { type: "reference", target: "environment", id: "env" },
        },
        shot,
      ];
      const request: IAutoMovieCompilerRequest = {
        run: (_site: unknown, op: (ctx: unknown) => unknown) =>
          op({
            service: (_n: string, fn: (x: unknown) => unknown, x: unknown) => fn(x),
            index: () => [],
            member: (type: string, id: string) => {
              const hit = members.find((m) => m.type === type && m.id === id);
              return hit
                ? { id: hit.id, field: (name: string) => ({ value: hit[name] }) }
                : undefined;
            },
          }),
        with: (): IAutoMovieCompilerRequest => request,
        environment: {
          compile: () => ({
            success: true,
            value: { id: "env", key: "k", placements: [], spaces: [] },
          }),
          display: () => ({ success: true, value: [] }),
          instances: () => ({ success: true, value: [] }),
          lights: () => ({ success: true, value: null }),
          lightSets: () => ({ success: true, value: [] }),
          anchor: ({ path }: { readonly path: readonly string[] }) => {
            ++anchorCalls;
            const idx: number = Number(path[1]!.slice(1));
            return {
              success: true,
              value: {
                id: path.join("/"),
                path,
                frame: {
                  position: { x: idx * 10, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            };
          },
        },
        staging: {
          compile: () => {
            ++compileCalls;
            return {
              success: true,
              value: { motion: emptyMotion, report: { statements: [] } },
            };
          },
          motion: () => {
            ++motionCalls;
            return { success: true, value: emptyMotion };
          },
        },
      } as unknown as IAutoMovieCompilerRequest;
      const registry: IAutoMovieCompilerRegistry = {
        register: ({
          execute,
        }: {
          execute: (ctx: unknown, key: unknown) => unknown;
        }) => (ctx: unknown, key: unknown) => execute(ctx, key),
      } as unknown as IAutoMovieCompilerRegistry;

      const film = AutoMovieFilmOperations.install(registry)(request);
      const view = film.view("held-shot", holdSecond);
      assert.ok(view.success);
      return {
        anchorCalls,
        compileCalls,
        motionCalls,
        camX: view.value.camera.position.x,
      };
    }

    // Exact key hold (t = 3): ONLY 1 anchor lookup across both N = 8 and 2N = 16 keys!
    const exact8 = runForKeyCount(8, 3);
    const exact16 = runForKeyCount(16, 3);
    assert.equal(exact8.anchorCalls, 1);
    assert.equal(exact16.anchorCalls, 1);
    assert.equal(exact8.compileCalls, 0);
    assert.equal(exact8.motionCalls, 1);
    assert.equal(exact16.compileCalls, 0);
    assert.equal(exact16.motionCalls, 1);
    assert.equal(exact8.camX, 30);
    assert.equal(exact16.camX, 30);

    // Interior segment hold (t = 3.5): ONLY 2 bracketing anchor lookups across N = 8 and 2N = 16 keys!
    const mid8 = runForKeyCount(8, 3.5);
    const mid16 = runForKeyCount(16, 3.5);
    assert.equal(mid8.anchorCalls, 2);
    assert.equal(mid16.anchorCalls, 2);
    assert.equal(mid8.camX, 35);
    assert.equal(mid16.camX, 35);
  });
});
