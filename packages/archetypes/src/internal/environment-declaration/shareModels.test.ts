import type { IAutoMovieEnvironmentModelSource } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
import { shareModels } from "./shareModels";

const car = (line?: number, width?: number): IAutoMovieEnvironmentModelSource =>
  AutoMovieArchetypeEnvironmentRide.coasterCar(
    line === undefined ? undefined : { file: "ride.ts", line, column: 1 },
    "car",
    width === undefined ? {} : { width },
  );

test("a model written again refers to the first one and keeps its own position", (): void => {
  const share = shareModels();
  const first = car(3);
  assert.equal(share(first), first);
  assert.deepEqual(share(first), { type: "reference", target: "model", id: "car", location: first.location });
  const again = car(7);
  assert.notEqual(again, first);
  assert.deepEqual(share(again), { type: "reference", target: "model", id: "car", location: again.location });
});

test("another model under a taken id stays as it is, and the first one keeps the id", (): void => {
  const share = shareModels();
  share(car());
  const wider = car(undefined, 1.3);
  assert.equal(share(wider), wider);
  assert.equal(share(wider), wider);
  const again = share(car());
  assert.ok("type" in again && again.type === "reference");
});

test("a reference passes as it is and takes no id", (): void => {
  const share = shareModels();
  const reference = { type: "reference", target: "model", id: "car" } as const;
  assert.equal(share(reference), reference);
  const model = car();
  assert.equal(share(model), model);
});
