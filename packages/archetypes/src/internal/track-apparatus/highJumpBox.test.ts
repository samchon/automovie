import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeHighJump } from "../../sport/AutoMovieArchetypeHighJump";
import { highJumpBox } from "./highJumpBox";

const ROUNDING: number = 1e-12;
// A 1 m sloping floor 0.2 m deep runs √0.96 m forward; the box is 1 m long.
const RUN: number = Math.sqrt(0.96);

function box(): AutoMovieArchetype<AutoMovieArchetypeHighJump.Affordance, AutoMovieArchetypeHighJump.Dimension> {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeHighJump.Affordance, AutoMovieArchetypeHighJump.Dimension>({
    name: "box",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHighJump.Dimension>("highJump", AutoMovieArchetypeHighJump.UNITS, undefined),
  });
  highJumpBox(builder, { boxDepth: 0.2, boxFloor: 1, boxLength: 1, boxWidth: 0.6, boxEnd: 0.4 });
  return builder.build(10);
}

function plate(model: AutoMovieArchetype<AutoMovieArchetypeHighJump.Affordance, AutoMovieArchetypeHighJump.Dimension>, id: string): { size: IAutoMovieVector3; from: IAutoMovieVector3; to: IAutoMovieVector3 } {
  const part: IAutoMovieModelPart | undefined = model.parts.find((candidate) => candidate.id === id);
  assert.ok(part?.geometry.type === "primitive" && part.geometry.shape.type === "box" && part.transform !== null, id);
  const { width, height, depth } = part.geometry.shape;
  const half = AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, { x: 0, y: 0, z: depth / 2 });
  const inner = AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, { x: 0, y: height / 2, z: 0 });
  // The plate's inside face carries the line between its ends: step back from the centre by half the thickness.
  const { x, y, z } = part.transform.translation;
  const face: IAutoMovieVector3 = { x: x + inner.x, y: y + inner.y, z: z + inner.z };
  return {
    size: { x: width, y: height, z: depth },
    from: { x: face.x - half.x, y: face.y - half.y, z: face.z - half.z },
    to: { x: face.x + half.x, y: face.y + half.y, z: face.z + half.z },
  };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= ROUNDING, `${label}: ${JSON.stringify(actual)}`);
}

test("lays the sloping floor and the stop board between the box's front, foot and lip", (): void => {
  const model = box();
  const front: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
  const foot: IAutoMovieVector3 = { x: 0, y: -0.2, z: -1 + RUN };
  const lip: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const floor = plate(model, "box-floor");
  const stop = plate(model, "box-stop");
  assert.ok(Math.abs(floor.size.z - 1) <= ROUNDING);
  assert.ok(Math.abs(stop.size.z - Math.hypot(0.2, 1 - RUN)) <= ROUNDING);
  for (const { size } of [floor, stop]) {
    assert.ok(Math.abs(size.x - 0.5) <= ROUNDING, "mean of the box's width and end");
    assert.equal(size.y, AutoMovieArchetypeHighJump.PLATE);
  }
  near(floor.from, front, "floor front");
  near(floor.to, foot, "floor foot");
  near(stop.from, foot, "stop foot");
  near(stop.to, lip, "stop lip");
});

test("seats the pole's socket upright at the box's foot", (): void => {
  const socket = box().affordances.find(({ id }) => id === "box");
  assert.ok(socket !== undefined);
  assert.equal(socket.kind, "socket");
  near(socket.frame.translation, { x: 0, y: -0.2, z: -1 + RUN }, "socket");
});
