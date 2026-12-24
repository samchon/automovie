import type { IAutoMovieExportRequest } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { admitDelivery } from "./admitDelivery";

const BASE_REQUEST: IAutoMovieExportRequest = {
  type: "scene",
  scene: "stage",
  revision: "r1",
  evaluation: { type: "rest" },
  target: {
    format: "glb",
    recipient: "three-r187",
    extensions: [],
    influences: 4,
    spotPenumbra: 0.25,
  },
  limits: { captureBytes: 1024, outputBytes: 4096, samples: 16 },
  required: ["geometry"],
  allow: [],
  budgets: [
    {
      feature: "geometry",
      metric: "position-m",
      maximum: 1e-4,
      coverage: "sampled",
    },
  ],
};

test("admitDelivery accepts valid normalized capture within budgets", (): void => {
  const result = admitDelivery({
    request: BASE_REQUEST,
    capture: {
      revision: "r1",
      basis: "right-handed-y-up",
      metersPerUnit: 1,
      captureBytes: 512,
      production: null,
    },
    resources: [],
    outcomes: [
      {
        feature: "geometry",
        source: ["mesh", "cube"],
        status: "preserved",
        destination: { file: "scene.glb", pointer: "/meshes/0" },
        evidence: [
          {
            type: "measured",
            metric: "position-m",
            maximum: 1e-6,
            bound: 1e-6,
            witness: ["v0"],
          },
        ],
      },
    ],
  });
  assert.equal(result.success, true);
  assert.equal(result.value.capture?.revision, "r1");
});

test("a wrong basis, wrong units and an unpermitted loss are told beside the admission", (): void => {
  const result = admitDelivery({
    request: { ...BASE_REQUEST, required: ["geometry", "geometry"], target: { ...BASE_REQUEST.target, spotPenumbra: 2 } },
    capture: { revision: "r1", basis: "left-handed-y-up", metersPerUnit: 0.01, captureBytes: 512, production: null },
    resources: [],
    outcomes: [{ feature: "geometry", source: ["mesh", "cube"], status: "approximated",
      destination: { file: "scene.glb", pointer: "/meshes/0" },
      evidence: [{ type: "measured", metric: "position-m", maximum: 1e-2, bound: 1e-2, witness: ["v0"] }] }],
  });
  assert.ok(result.success);
  assert.deepEqual(result.warnings?.map((e): string => `${e.kind}:${e.path}`), [
    "policy:target.spotPenumbra", "identity:required", "binding:capture.basis", "binding:capture.metersPerUnit",
    "loss:[\"mesh\",\"cube\"]", "loss:[\"mesh\",\"cube\"]",
  ]);
});

test("another revision and a capture over its limit end the delivery, and everything else is told with them", (): void => {
  const result = admitDelivery({
    request: BASE_REQUEST,
    capture: {
      revision: "r2",
      basis: "left-handed-y-up",
      metersPerUnit: 0.01,
      captureBytes: 2048,
      production: null,
    },
    resources: [],
    outcomes: [
      {
        feature: "geometry",
        source: ["mesh", "cube"],
        status: "approximated",
        destination: { file: "scene.glb", pointer: "/meshes/0" },
        evidence: [
          {
            type: "measured",
            metric: "position-m",
            maximum: 1e-2,
            bound: 1e-2,
            witness: ["v0"],
          },
        ],
      },
    ],
  });
  assert.equal(result.success, false);
  assert.deepEqual(
    result.errors.map((e): string => `${e.kind}:${e.path}`),
    [
      "revision:revision",
      "capacity:captureBytes",
      "binding:capture.basis",
      "binding:capture.metersPerUnit",
      "loss:[\"mesh\",\"cube\"]",
      "loss:[\"mesh\",\"cube\"]",
    ],
  );
});
