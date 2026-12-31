import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { requireFixture } from "./places/requireFixture";
import { racketCases } from "./racketCases";
import { sportStanceCases } from "./sportStanceCases";

const { compiler } = useStageCompiler();

test.each([
  ["readyPosition", "right"],
  ["tennisForehand", "right"],
  ["tennisForehand-left", "left"],
] as const)("the %s keeps the %s palm on the declared tennis racket", (name, hand) => {
  const rows = name === "readyPosition" ? sportStanceCases() : racketCases();
  const stage = rows.find((row) => row.name === "sport-racket-" + name)!.stage("f-average");
  const model = stage.declarations?.find(({ id }) => id === "racket");
  assert.ok(model?.type === "part-model");
  const sites = requireFixture(compiler().model.product(model, { type: "affordances" }));
  const palm = (id: string, part: string, side: string) => {
    const act = stage.statements.find((one) => one.id === id);
    assert.ok(act?.type === "group");
    const { a, b } = findStatement(act, "way/holds", "relation");
    assert.ok(a.type === "offset" && b.type === "offset" && b.from.type === "offset");
    assert.deepEqual(a.from, onPart("racket", part));
    assert.deepEqual(b.from.from, onPart("a", side + "Palm"));
    const radius = b.from.shift?.y;
    assert.ok(typeof radius === "number");
    return radius;
  };
  const grip = sites.find((site) => site.id === "grip");
  assert.ok(grip?.surface?.type === "line", JSON.stringify(grip));
  const handle = palm("racket held", "grip", hand);
  const face = sites.find((site) => site.id === "face");
  assert.ok(face?.surface?.type === "patch", JSON.stringify(face));
  for (const [axis, expected] of [["x", 0.269], ["z", 0.355]] as const) {
    const edges = face.surface.outline.map((point) => point[axis]);
    assertNear(Math.max(...edges) - Math.min(...edges), expected, "face extent along " + axis, 1e-9);
  }
  if (name === "readyPosition") {
    const throat = sites.find((site) => site.id === "throat");
    assert.ok(throat?.surface?.type === "line");
    const along = AutoMovieGeometryQuaternion.rotateVector(throat.frame.rotation, { x: 1, y: 0, z: 0 });
    assert.ok(along.x < -0.1 && along.y > 0.5, JSON.stringify(along));
    const { points } = throat.surface;
    const span = points[1]!.x - points[0]!.x;
    const centre = throat.frame.translation;
    assertNear(centre.x - along.x * span / 2, -0.009, "neck x");
    assertNear(centre.y - along.y * span / 2, 0.185, "neck height");
    assertNear(centre.x + along.x * span / 2, -0.269 / (2 * Math.SQRT2), "shoulder x");
    assertNear(centre.y + along.y * span / 2, face.frame.translation.y - 0.355 / (2 * Math.SQRT2), "shoulder height");
    assertNear(palm("left hand closes", "throat", "left"), throat.surface.radius, "second hand at the throat", 1e-9);
  }
  assertNear(handle, grip.surface.radius, "hand on the handle", 1e-9);
});
