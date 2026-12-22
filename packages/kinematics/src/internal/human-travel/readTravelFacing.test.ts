import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standWalker } from "../test/human-travel/standWalker";
import type { ITravelRequest } from "./ITravelRequest";
import { readTravelFacing } from "./readTravelFacing";

type Facing = ITravelRequest["part"]["props"]["facing"];

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function read(facing: Facing, rest: Partial<ITravelRequest> = {}): ReturnType<typeof readTravelFacing> {
  return readTravelFacing({ stance: standWalker(), ...rest, part: { type: "travel", props: { start: "start", end: "end", facing,
    target: { type: "world", transform: { position: { x: 0, y: 0, z: 1 }, rotation: Q.identity() } } } } });
}
function stated(facing: Facing, rest?: Partial<ITravelRequest>): Exclude<ReturnType<typeof readTravelFacing>, "path" | undefined> {
  const found = read(facing, rest);
  assert.ok(found && found !== "path");
  return found;
}

test("the chest faces along the way unless the route says otherwise", () => {
  assert.equal(read(undefined), "path");
  assert.equal(read("path"), "path");
  const entry = stated("entry", { stance: standWalker({ position: ORIGIN, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30) }) });
  assert.ok(nclose(entry.at({ x: 4, y: 0, z: 1 }, 2), 30, 1e-9) && !entry.moves);
});

test("a body turns its chest to a point as it passes it", () => {
  const { at, moves } = stated({ type: "toward", toward: { x: 1, y: 2, z: 0 } });
  assert.ok(!moves);
  assert.ok(nclose(at(ORIGIN, 0), 90, 1e-9));
  assert.ok(nclose(at({ x: 1, y: 0, z: -3 }, 0), 0, 1e-9));
  // Over the point itself there is no direction to it, so the entered one stays.
  assert.equal(at({ x: 1, y: 0, z: 0 }, 0), 0);
  assert.ok(nclose(stated({ type: "toward", toward: { x: 1, y: 0, z: 0 }, turn: -90 }).at(ORIGIN, 0), 0, 1e-9));
});

test("heading keys count from the action's start and turn the short way", () => {
  const { at, moves } = stated({ type: "yaw", yaw: 170, keys: [{ time: 3, yaw: -170 }] }, { opening: 1 });
  assert.ok(moves);
  assert.ok(nclose(at(ORIGIN, 2), 190, 1e-9) && nclose(at(ORIGIN, 9), 190, 1e-9));
  const half: number = at(ORIGIN, 0.5);
  assert.ok(half > 170 && half < 190);
  assert.ok(!stated({ type: "yaw", yaw: 40 }).moves);
});

test("a named frame is followed where it moves and missed where it has no place", () => {
  assert.equal(read({ type: "root", entity: "b" }), undefined);
  const { at, moves } = stated({ type: "root", entity: "b" }, { resolved: { facing: [
    { second: 0, position: { x: 0, y: 0, z: 2 }, heading: 0 }, { second: 4, position: { x: 2, y: 0, z: 0 }, heading: 0 }] } });
  assert.ok(moves);
  assert.ok(nclose(at(ORIGIN, 0), 0, 1e-9) && nclose(at(ORIGIN, 4), 90, 1e-9));
});
