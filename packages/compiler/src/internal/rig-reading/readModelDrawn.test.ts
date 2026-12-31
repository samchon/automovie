import type {
  IAutoMovieCompilerRequest,
  IAutoMovieModel,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createBlockRig } from "../test/trial/createBlockRig";
import { readModelDrawn } from "./readModelDrawn";

test("readModelDrawn preserves warnings and errors from every queried model product (M2)", (): void => {
  const joints: readonly IAutoMovieModelProducts.IJoint[] = [];
  const scene: IAutoMovieModel = {
    id: "box",
    name: "box",
    origin: "generated",
    body: null,
    asset: null,
    materials: [],
    parts: [],
  };
  const warn = (producer: string, reason: string) => ({
    domain: "geometry" as const,
    producer,
    kind: "missing" as const,
    severity: "warning" as const,
    path: "",
    segments: [],
    sources: [],
    iterations: [],
    value: null,
    expected: "",
    reason,
    fix: "",
  });

  const request = {
    model: {
      product(_key: unknown, demand: { readonly type: string }) {
        switch (demand.type) {
          case "joints":
            return { success: true, value: joints, warnings: [warn("model.joints", "joints note")] };
          case "entity":
            return { success: true, value: null, warnings: [warn("model.entity", "entity note")] };
          case "fixedParts":
            return { success: true, value: [], warnings: [warn("model.fixedParts", "fixedParts note")] };
          case "lines":
            return { success: true, value: [], warnings: [warn("model.lines", "lines note")] };
          case "scene":
            return { success: true, value: scene, warnings: [warn("model.scene", "scene note")] };
          default:
            throw new Error(`unexpected demand ${demand.type}`);
        }
      },
    },
  } as unknown as IAutoMovieCompilerRequest;

  const rig = createBlockRig({
    id: "box",
    half: { x: 0.1, y: 0.1, z: 0.1 },
    mass: 1,
    sites: [],
  });
  const result = readModelDrawn(request, { target: "model", id: "box" }, rig);
  assert.equal(result.success, true);
  const reasons: readonly string[] = (result.warnings ?? []).map((w) => w.reason);
  assert.deepEqual(reasons, [
    "joints note",
    "entity note",
    "fixedParts note",
    "lines note",
    "scene note",
  ]);

  // Distinct producers with identical reason/segments must both survive deduplication,
  // while exact duplicates from the same producer still collapse once.
  const sameReasonRequest = {
    model: {
      product(_key: unknown, demand: { readonly type: string }) {
        switch (demand.type) {
          case "joints":
            return { success: true, value: joints, warnings: [warn("model.joints", "shared note"), warn("model.joints", "shared note")] };
          case "entity":
            return { success: true, value: null, warnings: [warn("model.entity", "shared note")] };
          case "fixedParts":
            return { success: true, value: [] };
          case "lines":
            return { success: true, value: [] };
          case "scene":
            return { success: true, value: scene };
          default:
            throw new Error(`unexpected demand ${demand.type}`);
        }
      },
    },
  } as unknown as IAutoMovieCompilerRequest;
  const distinctProducers = readModelDrawn(sameReasonRequest, { target: "model", id: "box" }, rig);
  assert.equal(distinctProducers.success, true);
  assert.deepEqual(
    (distinctProducers.warnings ?? []).map((w) => [w.producer, w.reason]),
    [
      ["model.joints", "shared note"],
      ["model.entity", "shared note"],
    ],
  );
});
