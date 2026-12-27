import assert from "node:assert/strict";
import { test } from "vitest";

import { countReach } from "../../../../test/src/benchmarks/motion/internal/countReach.ts";
import { markReach } from "../../../../test/src/benchmarks/motion/internal/markReach.ts";
import { markWorkload } from "../../../../test/src/benchmarks/motion/internal/markWorkload.ts";
import { reach } from "../../../../test/src/benchmarks/motion/internal/reach.ts";

test("only actual span solves at a known target count, including retries but excluding rate fits", () => {
  const { record, read } = countReach();
  const pose = (...values: number[]) => ({ bodies: [{ body: 3, values: Float64Array.from(values) }] });
  record({
    kind: "target", second: 1.21, stated: (body, c) => body === 3 && c !== 2,
    near: pose(1, 2, 3, 4), pose: pose(2, 1, 4, 4),
    open: [{ body: 3, coordinates: Int32Array.of(0, 1, 2, 3) }],
    laid: [{ body: 3, coordinates: Int32Array.of(1, 2) }],
  });
  record({ kind: "knot", second: 1.21, target: false });
  record({ kind: "rated", second: 1.21, target: true });
  assert.equal(read().atTargets, 0);
  record({ kind: "knot", second: 1.21, target: true });
  record({ kind: "knot", second: 1.21, target: true });
  record({ kind: "fade", body: 3, freedom: "root", second: 1.21, until: 2 });
  record({ kind: "fade", body: 3, freedom: 1, second: 1.21, until: 2.36 });
  const counts = read();
  assert.equal(counts.targets, 1);
  assert.equal(counts.spans.length, 4);
  assert.equal(counts.atTargets, 2);
  assert.equal(counts.ratesAtTargets, 1);
  assert.deepEqual(counts.differences, [
    { second: 1.21, body: 3, coordinate: 0, from: 1, solved: 2, laid: false },
    { second: 1.21, body: 3, coordinate: 1, from: 2, solved: 1, laid: true },
  ]);
  assert.deepEqual(counts.fades, [{ second: 1.21, body: 3, coordinate: 1, until: 2.36 }]);
});

test("the four reach inputs require the glass fixture and every probe site", async () => {
  assert.deepEqual(reach.inputs, [{ stature: ["1.75", "1.55"], variant: ["base", "bare"] }]);
  assert.equal(await markWorkload("reach", undefined, false), undefined);
  assert.ok(await markWorkload("reach", [], false));
  const marker = markReach();
  const root = "packages/kinematics/src/internal/";
  const file = root + "span-correcting/solveSpan.ts";
  const pair = ["rated", "knot"].map((name) =>
    `const ${name}: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, props);`).join("\n");
  assert.throws(() => marker.instrument(file, pair + pair));
  assert.throws(() => marker.instrument(file, pair.replace("rated", "other")));
  const sites = marker.instrument(file, pair);
  assert.equal(sites.split("target: target !== undefined").length, 3);
  assert.equal(sites.split("solveSecond(").length, 3);
  const entry = marker.instrument("packages/compiler/src/index.ts", "");
  assert.match(entry, /export \{ createPersonGlass \}/u);
  marker.instrument(root + "target-solving/poseTarget.ts", "return {\r\n    success: true,\r\n    value: laid.length === 0");
  assert.throws(marker.finish, /Missing reach/u);
  marker.instrument(root + "joint-keeping/takeOver.ts", "const { until, faded } = change;");
  assert.deepEqual(marker.finish(), { reach: true });
});
