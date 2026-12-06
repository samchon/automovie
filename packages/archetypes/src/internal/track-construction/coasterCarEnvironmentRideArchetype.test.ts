import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { coasterCarEnvironmentRideArchetype } from "./coasterCarEnvironmentRideArchetype";

const CAR = coasterCarEnvironmentRideArchetype("ride/car-1");

function box(id: string): { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number } {
  const part = CAR.parts.find((candidate) => candidate.id === id);
  assert.ok(part?.transform && part.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { x, y, z } = part.transform.translation;
  const { width, height, depth } = part.geometry.shape;
  return { minX: x - width / 2, maxX: x + width / 2, minY: y - height / 2, maxY: y + height / 2, minZ: z - depth / 2, maxZ: z + depth / 2 };
}
const close = (a: number, b: number, what: string): void => assert.ok(Math.abs(a - b) <= 1e-12, `${what}: ${a} is not ${b}`);

test("seats the rider on the cushion's top at the middle of its front edge, as wide and deep as the cushion", (): void => {
  const cushion = box("seat");
  const seat = CAR.affordances?.find(({ id }) => id === "seat");
  assert.ok(seat);
  const at = seat.frame.translation;
  close(at.y, cushion.maxY, "seat height");
  close(at.z, cushion.maxZ, "front edge");
  close(at.x, (cushion.minX + cushion.maxX) / 2, "middle");
  close(seat.width ?? NaN, cushion.maxX - cushion.minX, "width");
  close(seat.depth ?? NaN, cushion.maxZ - cushion.minZ, "depth");
  // The back meets the cushion's rear with no gap, and the seat's back height is its top above the seat.
  const back = box("back");
  assert.ok(back.maxZ >= cushion.minZ && back.minZ < cushion.minZ, "back at the cushion's rear");
  close(seat.back ?? NaN, back.maxY - at.y, "back height");
});

test("lays the boarding strip on the floor's top, inside the car's side", (): void => {
  const floor = box("floor");
  const boarding = CAR.affordances?.find(({ id }) => id === "boarding");
  assert.ok(boarding);
  close(boarding.frame.translation.y, floor.maxY, "boarding height");
  assert.ok(boarding.frame.translation.x + (boarding.width ?? 0) / 2 <= floor.maxX + 1e-12);
  assert.equal(CAR.id, "ride/car-1");
});
