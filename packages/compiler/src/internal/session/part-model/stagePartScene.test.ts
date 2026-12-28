import type { IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
