import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pourVesselSection } from "./pourVesselSection";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual} is not ${expected}`);
}

test("rings a plain section with sixteen points on its outer and inner circles at its height", (): void => {
  const { inner, outer } = pourVesselSection(0.05, 0.005, 0.07, 0);
  assert.equal(outer.length, 16);
  assert.equal(inner.length, 16);
  outer.forEach((point, i) => {
    const angle: number = (2 * Math.PI * i) / 16;
    close(point.x, 0.05 * Math.sin(angle), `outer x ${i}`);
    close(point.z, 0.05 * Math.cos(angle), `outer z ${i}`);
    assert.equal(point.y, 0.07);
  });
  for (const point of inner) {
    close(Math.hypot(point.x, point.z), 0.045, "inner radius");
    assert.equal(point.y, 0.07);
  }
});

test("pulls a spout out toward +Z: the whole spout at the front point and 45 % at its neighbours", (): void => {
  const { inner, outer } = pourVesselSection(0.05, 0.006, 0.2, 0.016);
  outer.forEach((point, i) => {
    const extension: number = i === 0 ? 0.016 : i === 1 || i === 15 ? 0.016 * 0.45 : 0;
    close(Math.hypot(point.x, point.z), 0.05 + extension, `outer ${i}`);
    const at = inner[i];
    assert(at !== undefined);
    close(Math.hypot(at.x, at.z), 0.05 + extension - 0.006, `inner ${i}`);
  });
  const front = outer[0];
  assert(front !== undefined);
  close(front.x, 0, "front x");
  close(front.z, 0.066, "front z");
});
