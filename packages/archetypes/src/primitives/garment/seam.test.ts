import type { IAutoMovieGarmentTopology } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";
import { nclose } from "@automovie/config";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { draftGarmentForTest } from "../../internal/test/archetypes/draftGarmentForTest";
import { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "./AutoMovieArchetypeGarmentSeam";

const square = {
  width: 0.2,
  length: 0.2,
  allowance: 0.005,
};

it("reverses the second port and sews matching stitch lines", () => {
  const a = AutoMovieArchetypeGarmentPiece.strip({ ...square, id: "a", free: { top: "top", bottom: "bottom", left: "left" } });
  const b = AutoMovieArchetypeGarmentPiece.strip({ ...square, id: "b", free: { top: "top", bottom: "bottom", right: "right" } });
  const joined = AutoMovieArchetypeGarmentSeam.join({ id: "side", a: a.ports.right!, b: b.ports.left! });
  assert.deepEqual(joined.seams, [{
    id: "side",
    a: [{ panel: "a", edge: "right", from: 0, to: 1 }],
    b: [{ panel: "b", edge: "left", from: 1, to: 0 }],
  }]);
  const cut = cutGarment(draftGarmentForTest("pair", 0.2, [a, b, joined]));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.equal(cut.value.topology!.seams.length, 1);
  assert.deepEqual(cut.value.topology!.seams.map(({ id }) => id), ["side"]);
  const long = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    length: 0.3,
    id: "b",
    free: { top: "top", bottom: "bottom", right: "right" },
  });
  const mismatch = cutGarment(draftGarmentForTest("bad", 0.2, [
    a,
    long,
    AutoMovieArchetypeGarmentSeam.join({ id: "side", a: a.ports.right!, b: long.ports.left! }),
  ]));
  assert.ok(!mismatch.success && mismatch.errors.some((e) => e.path.includes("seams")));
});

it("sews whole runs of two side-by-side pieces with correspondence and conditions", () => {
  const a = AutoMovieArchetypeGarmentPiece.strip({ ...square, id: "a", free: { left: "left", top: "top", bottom: "bottom" } });
  const b = AutoMovieArchetypeGarmentPiece.strip({ ...square, id: "b", free: { right: "right", top: "top", bottom: "bottom" } });
  const when = { figure: "present", positive: true };
  const sew = AutoMovieArchetypeGarmentSeam.sew({ id: "side", a: "a", b: "b", runs: [{ run: "right", when }], ease: 0.01, mark: true });
  assert.deepEqual(sew.seams, [{
    id: "side",
    ease: 0.01,
    mark: true,
    a: [{ panel: "a", edge: "right", from: 0, to: 1, when }],
    b: [{ panel: "b", edge: "right", from: 1, to: 0, when }],
  }]);
  const cut = cutGarment(draftGarmentForTest("pair", 0.2, [
    a,
    b,
    AutoMovieArchetypeGarmentSeam.sew({ id: "plain", a: "a", b: "b", runs: ["right"], others: ["right"] }),
  ]));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(cut.value.topology!.seams.map(({ id }) => id), ["plain"]);
});

it("sews a port onto a line inside another panel", () => {
  const sheet = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    width: 0.3,
    id: "sheet",
    free: { top: "top", bottom: "bottom", left: "left", right: "right" },
  });
  const loop = AutoMovieArchetypeGarmentPiece.strip({
    id: "loop",
    width: 0.02,
    length: 0.08,
    allowance: 0,
    free: { top: "tip", left: "edge", right: "edge" },
  });
  const mount = AutoMovieArchetypeGarmentSeam.overlay({
    id: "mount",
    port: loop.ports.bottom!,
    onto: { piece: "sheet", points: [{ x: 0.06, y: 0.1 }, { x: 0.08, y: 0.1 }] },
  });
  const cut = cutGarment(draftGarmentForTest("pennant", 0.2, [sheet, loop, mount]));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  const overlay = cut.value.topology!.overlays![0]!;
  assert.equal(cut.value.topology!.overlays!.length, 1);
  assert.ok(overlay.above.length >= 2);
  assert.equal(overlay.above.length, overlay.below.length);
  for (const [i, draw] of overlay.above.entries()) {
    const support = overlay.below[i]!;
    const { panels, particles, flat }: IAutoMovieGarmentTopology =
      cut.value.topology!;
    assert.equal(panels[draw], "loop");
    assert.equal(panels[support], "sheet");
    assert.notEqual(particles[draw], particles[support]);
    assert.ok(nclose(flat[draw]!.y, 0, 1e-10));
    assert.ok(nclose(flat[support]!.y, 0.1, 1e-10));
  }
  const xs = overlay.below.map((draw) => cut.value.topology!.flat[draw]!.x);
  assert.ok(nclose(Math.min(...xs), 0.06, 1e-10));
  assert.ok(nclose(Math.max(...xs), 0.08, 1e-10));
});

it("adds one pressed fold with its signed angle and reports impossible angles", () => {
  const sheet = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    id: "sheet",
    free: { top: "top", bottom: "bottom", left: "left", right: "right" },
  });
  const line = [{ x: 0.05, y: 0 }, { x: 0.05, y: 0.2 }];
  const fold = AutoMovieArchetypeGarmentSeam.fold({ id: "roll", piece: "sheet", points: line, degrees: 75 });
  const cut = cutGarment(draftGarmentForTest("bent", 0.2, [sheet, fold], { spacing: 0.04 }));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(
    cut.value.topology!.folds!.map(({ id, degrees }) => [id, degrees]),
    [["roll", 75]],
  );
  for (const invalid of [0, 181, -181]) {
    const bad = cutGarment(draftGarmentForTest("bent", 0.2, [
      sheet,
      AutoMovieArchetypeGarmentSeam.fold({ id: "roll", piece: "sheet", points: line, degrees: invalid }),
    ], { spacing: 0.04 }));
    assert.ok(!bad.success);
    assert.ok(bad.errors.some((error) => error.path.includes("folds")));
    assert.ok(bad.errors.some((error) => error.reason.includes("angle")));
  }
});

it("adds one edge finish and reports unknown openings and wrong plies", () => {
  const hemmed = AutoMovieArchetypeGarmentPiece.strip({
    ...square,
    id: "hemmed",
    free: { bottom: "hem", left: "side", right: "side", top: "top" },
  });
  const cut = cutGarment(draftGarmentForTest("finished", 0.2, [
    hemmed,
    AutoMovieArchetypeGarmentSeam.finish({ opening: "hem", plies: 2 }),
  ]));
  assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
  assert.deepEqual(cut.value.topology!.finishes, [{ opening: "hem", plies: 2 }]);
  const invalid = cutGarment(draftGarmentForTest("bad", 0.2, [
    hemmed,
    AutoMovieArchetypeGarmentSeam.finish({ opening: "missing", plies: 0 }),
  ]));
  assert.ok(!invalid.success);
  assert.deepEqual(
    invalid.errors.map(({ path }) => path),
    ["$.finishes[0].opening", "$.finishes[0].plies"],
  );
});
