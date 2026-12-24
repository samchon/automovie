import type { IAutoMovieCompilerFilm, IAutoMovieCompilerRequest, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { filmFinding } from "../diagnostics/filmFinding";
import { deliveryOperations } from "./deliveryOperations";

const POSITIONS: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];

/** Plan the delivery of a model at rest whose service answers with two faults and this value. */
function plan(value: object | null): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
  const errors = ["hinge", "lid"].map((name: string) =>
    filmFinding("model.product", "service", ["parts", name], name, "A sound part", `The ${name} is bent.`, "Straighten it."));
  const request = {
    model: { product: (): object => ({ success: false, value, errors }) },
    run: (_: object, read: (context: object) => object): object => read({ digest: (data: unknown): string => JSON.stringify(data) }),
  } as unknown as IAutoMovieCompilerRequest;
  return deliveryOperations(request, new AutoMovieFilmFrameClock(), {}).planDelivery({
    type: "model", model: { key: "box" }, evaluation: { type: "rest" }, required: ["geometry"], budgets: [], allow: [],
    limits: { captureBytes: 1000, outputBytes: 1000, samples: 1 },
    target: { format: "glb", recipient: "reader", extensions: [], influences: 4 },
  } as unknown as IAutoMovieFilmDeliveryPlan.IRequest);
}

test("a model that is drawn with faults is delivered as it is drawn, and each fault is told", (): void => {
  const planned: ReturnType<typeof plan> = plan({ id: "box", skeleton: null, materials: [], parts: [{
    id: "body", attachedBone: null, transform: null, material: null,
    geometry: { type: "mesh", mesh: { positions: POSITIONS, indices: [0, 1, 2], normals: null, uvs: null, skin: null } },
  }] });
  assert.ok(planned.success);
  assert.deepEqual(planned.value.expected.resources.map(({ property, value }) => [property, value]),
    [["attributes/POSITION", POSITIONS], ["indices", [0, 1, 2]]]);
  assert.deepEqual(planned.warnings?.map(({ reason, segments }) => [reason, segments]),
    [["The hinge is bent.", ["model", "parts", "hinge"]], ["The lid is bent.", ["model", "parts", "lid"]]]);
});

test("a model of which nothing can be drawn has no delivery, and every fault is told", (): void => {
  const planned: ReturnType<typeof plan> = plan(null);
  assert.ok(!planned.success);
  assert.equal(planned.value, null);
  assert.deepEqual(planned.errors.map(({ reason }) => reason), ["The hinge is bent.", "The lid is bent."]);
});
