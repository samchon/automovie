import type { IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";
import type { IPartModelQueries } from "./IPartModelQueries";
import { stagePartScene } from "./stagePartScene";

function coupledPartModel(): IAutoMoviePartModel {
  return {
    type: "part-model",
    id: "lever",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
          weight: { type: "measured", kg: 1 },
          color: "#808080",
          roughness: 0.5,
        },
        ports: {
          middle: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      },
    },
  };
}

describe("stagePartScene request validation without discarded pose-reader builds", () => {
  test("a fixed port must meet its attachment and a blocked play returns no handle", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([coupledPartModel()]).success);
    const body = (id: string, y: number) => ({
      id,
      fixed: true,
      rig: { type: "reference", target: "part-model", id: "lever" },
      start: {
        in: { type: "world" },
        place: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }) as const;
    const play = (gap: number) => compiler.parts.scene({
      space: { type: "space", id: "bay", places: [] },
      bodies: [body("support", 0), body("base", gap)],
      body: "base", seconds: 1, bindings: [],
      request: { ports: ["middle"], controls: [] },
      statements: [{
        type: "group", id: "cue",
        statements: [{ type: "instant", id: "start", at: { type: "second", second: 0 } }],
      }],
      attachments: [{
        during: { type: "interval", from: { type: "instant", id: "cue/start" }, to: null },
        support: { body: "support", port: "middle" },
        base: { body: "base", port: "middle" },
      }],
    });
    const aligned = play(0);
    assert.ok(aligned.success, JSON.stringify(aligned));
    aligned.value.close();
    const blocked = play(0.02);
    if (blocked.success) blocked.value.close();
    assert.ok(!blocked.success, JSON.stringify({ blocked, runs }));
    assert.equal(blocked.value, null);
    assert.ok(blocked.errors.some(({ kind, reason }) => kind === "missed" && reason.includes("attachment")),
      JSON.stringify(blocked.errors));
    runs.length = 0;
    assert.deepEqual(play(0.02), blocked);
    assert.deepEqual(runs, []);
  });

  test("forwards performance physics to the scene and restores defaults on omission", () => {
    const observed: unknown[] = [];
    const session = createSession({}, {
      ...productionServices,
      staging(registry, host) {
        const open = productionServices.staging(registry, host);
        return (request) => {
          const staging = open(request);
          return {
            ...staging,
            motion(props) {
              const declaration = props.staging;
              assert.ok(typeof declaration !== "string" && "gravity" in declaration);
              const { gravity, tolerance, clearance } = declaration;
              observed.push({ gravity, tolerance, clearance });
              return staging.motion(props);
            },
          };
        };
      },
    });
    try {
      assert.ok(session.database.submit("", [coupledPartModel()]).success);
      const parts = session.open("").parts;
      const explicit = {
        gravity: { x: 0, y: -1.625, z: 0 },
        tolerance: { distance: 0.002, angle: 0.25, time: 0.005 },
        clearance: { margin: 0, tolerance: 0.0005 },
      };
      const defaults = {
        gravity: { x: 0, y: -9.81, z: 0 },
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        clearance: null,
      };
      for (const settings of [{}, explicit, {}]) {
        const result = parts.stage({
          bodies: { lever: "lever" },
          body: "lever",
          seconds: 1,
          request: { ports: ["middle"], controls: [] },
          statements: [],
          ...settings,
        });
        assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
        result.value.close();
      }
      assert.deepEqual(observed, [defaults, explicit, defaults]);
    } finally {
      session.database.close();
    }
  });

  test("authored groups can use the names of generated part statements without changing playback", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    assert.ok(compiler.parts.replace([coupledPartModel()]).success);
    let compiled = 0;
    const read = (names: string[]) => {
      const result = compiler.parts.stage({
        bodies: { lever: "lever" },
        body: "lever",
        seconds: 1,
        request: { ports: ["middle"], controls: [] },
        statements: names.map((id) => ({
          type: "group",
          id,
          statements: [{ type: "instant", id: "mark", at: { type: "second", second: 0.5 } }],
        })),
      });
      assert.ok(result.success, JSON.stringify(result.success ? [] : result.errors));
      try {
        compiled += runs.filter((name) => name === "partModel.compile").length;
        runs.length = 0;
        const samples = [1, 0.5, 0].map((second) => result.value.sample(second));
        assert.ok(samples.every((one) => one.success));
        assert.deepEqual(runs, []);
        return samples;
      } finally {
        result.value.close();
      }
    };
    const ordinary = read(["a", "b", "c", "d"]);
    assert.deepEqual(
      read(["__part_scene_end", "__part_scene_end_1", "__part_binding_0", "__part_attachment_0"]),
      ordinary,
    );
    assert.equal(compiled, 1);
  });

  test("validates requested ports and controls without compiling discarded pose-reader law tables", () => {
    let sessionQueries: IPartModelQueries | undefined;
    const session = createSession(
      {},
      {
        ...productionServices,
        parts(registry, host) {
          sessionQueries = host.openPartModelQueries(registry);
          return productionServices.parts(registry, host);
        },
      },
    );
    try {
      assert.ok(session.database.submit("", [coupledPartModel()]).success);
      const request = session.open("");
      void request.parts;
      assert.ok(sessionQueries !== undefined);
      const queries: IPartModelQueries = sessionQueries;
      let lawReads: number = 0;
      const countedQueries: IPartModelQueries = {
        ...queries,
        compile(context, key) {
          const result = queries.compile(context, key);
          if (!result.success || result.value === null) return result;
          const base = result.value;
          const wrapped = {
            ...base,
            get laws() {
              ++lawReads;
              return base.laws;
            },
          };
          return { ...result, value: wrapped };
        },
      };
      const baseScene = {
        space: { type: "space" as const, id: "room", places: [] },
        bodies: [
          {
            id: "lever",
            rig: { type: "reference" as const, target: "part-model" as const, id: "lever" },
            fixed: true,
            start: {
              in: { type: "world" as const },
              place: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          },
        ],
        body: "lever",
        seconds: 1,
        statements: [],
        bindings: [],
        attachments: [],
      };

      const staged = stagePartScene(request, session.database, countedQueries, {
        ...baseScene,
        request: { ports: ["middle"], controls: [] },
      });
      assert.ok(staged.success, JSON.stringify(staged.success ? [] : staged.errors));
      // Staging must not compile and discard preparePartReader's law tables just to validate request names.
      assert.equal(lawReads, 0);
      staged.value.close();

      // Invalid ports and controls still produce exact reference findings.
      const invalid = stagePartScene(request, session.database, countedQueries, {
        ...baseScene,
        request: { ports: ["missingPort"], controls: ["missingControl"] },
      });
      assert.equal(invalid.success, false);
      assert.deepEqual(
        invalid.errors.map((e) => [e.kind, "segments" in e ? e.segments : []]),
        [
          ["reference", ["controls", 0]],
          ["reference", ["ports", 0]],
        ],
      );
    } finally {
      session.database.close();
    }
  });
});
