import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { create } from "./create";

const E: number = Math.SQRT2 - 1;

test("brackets the ellipse shoulder and girth", (): void => {
  const reach = create({ extents: [3, 2, 3, 2] })!;
  assert.ok(reach.shoulder[0] < E && E < reach.shoulder[1]);
  // Inscribed rhombus 2 sqrt(13) and box rectangle 20 bound every convex section touching the supports.
  assert.ok(2 * Math.sqrt(13) < reach.girth[0] && reach.girth[1] < 20);
});

test("keeps every departed shoulder inside (0, 1)", (): void => {
  // The admitted common shoulder r needs r + d inside (0, 1) for every departure d.
  const raised = create({ extents: [1, 1, 1, 1] }, [0.3, 0, 0, 0])!;
  assert.ok(raised.shoulder[1] + 0.3 < 1);
  const lowered = create({ extents: [1, 1, 1, 1] }, [-0.1, 0, 0, 0])!;
  assert.ok(lowered.shoulder[0] - 0.1 > 0);
  assert.ok(raised.girth[0] < raised.girth[1] && lowered.girth[0] < lowered.girth[1]);
});

test("has no reach where the ellipse shoulder leaves (0, 1)", (): void => {
  assert.equal(create({ extents: [1, 1, 1, 1] }, [0.7, 0, 0, 0]), null);
});
