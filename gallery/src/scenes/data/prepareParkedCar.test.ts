import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { prepareParkedCar } from "./prepareParkedCar";

test("a pickup lowers the grip a quarter turn about its horizontal hinge", (): void => {
  const car = ArchetypeRegistry.requireValue(AutoMovieArchetypeCar.create({ kind: "pickup" }));
  const closed = prepareParkedCar(car, 1.5);
  const hinge: IAutoMovieVector3 = closed("tailgate");
  const start: IAutoMovieVector3 = closed("tailgateGrip");
  const end: IAutoMovieVector3 = prepareParkedCar(car, 1.5, { tailgate: 90 })("tailgateGrip");
  // At a quarter turn the vertical offset becomes rearward. Allow less
  // than a picometre for the two transformed positions in world metres.
  assert.ok(Math.abs(end.z - hinge.z + start.y - hinge.y) < 1e-12);
  assert.ok(Math.abs(end.y - hinge.y - (start.z - hinge.z)) < 1e-12);
  assert.ok(Math.abs(end.x - start.x) < 1e-12);
});
