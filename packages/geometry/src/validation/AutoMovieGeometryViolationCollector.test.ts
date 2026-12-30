import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64, powBinary64, sinBinary64 } from "../internal/binary64/binary64Operations";
import { AutoMovieGeometryViolationCollector } from "./AutoMovieGeometryViolationCollector";

describe("AutoMovieGeometryViolationCollector", (): void => {
  test("push, warn, and toValidation preserve insertion order and partition errors from warnings", (): void => {
    const collector: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    collector.push("range", "a.x", "must be valid", -1, 1);
    collector.warn("range", "b.y", "advisory", 2, 0.5);
    collector.push("type", "c.z", "must be string", 42);

    assert.equal(collector.items.length, 3);
    assert.equal(collector.items[0]!.severity, "error");
    assert.equal(collector.items[0]!.overshoot, 1);
    assert.equal(collector.items[1]!.severity, "warning");
    assert.equal(collector.items[2]!.path, "c.z");

    const validation = collector.toValidation();
    assert.equal(validation.success, false);
    assert.deepEqual(
      validation.errors.map(({ path }) => path),
      ["a.x", "c.z"],
    );
    assert.deepEqual(
      validation.warnings?.map(({ path }) => path),
      ["b.y"],
    );

    const clean: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    clean.warn("range", "hint", "advisory only", 0);
    const cleanValidation = clean.toValidation();
    assert.equal(cleanValidation.success, true);
    assert.equal(cleanValidation.warnings?.length, 1);
  });

  test("range accepts values within [min, max] and rejects out-of-range, NaN, and unbounded values", (): void => {
    const ok: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    ok.range("p", 0, 0, 1, "share");
    ok.range("q", 1, 0, 1, "share");
    ok.range("r", 5, 1, Infinity, "count");
    assert.equal(ok.items.length, 0);

    const bad: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    bad.range("low", -0.1, 0, 1, "share");
    bad.range("high", 1.1, 0, 1, "share");
    bad.range("nan", Number.NaN, 0, 1, "share");
    bad.range("posInf", Infinity, 0, 1, "share");
    bad.range("negInf", -Infinity, 0, 1, "share");
    assert.deepEqual(
      bad.items.map(({ path, kind }) => [path, kind]),
      [
        ["low", "range"],
        ["high", "range"],
        ["nan", "range"],
        ["posInf", "range"],
        ["negInf", "range"],
      ],
    );
  });

  test("nonEmpty accepts non-blank strings and rejects empty or whitespace-only strings", (): void => {
    const collector: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    collector.nonEmpty("id", "beam", "part id");
    collector.nonEmpty("empty", "", "part id");
    collector.nonEmpty("spaces", " \t\n ", "part id");
    assert.deepEqual(
      collector.items.map(({ path, kind }) => [path, kind]),
      [
        ["empty", "type"],
        ["spaces", "type"],
      ],
    );
  });

  test("direction accepts normalizable vectors across axes and scales and rejects zero, subnormal, and non-finite vectors", (): void => {
    const ok: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    ok.direction("x", { x: 1, y: 0, z: 0 }, "axis");
    ok.direction("y", { x: 0, y: -3.5, z: 0 }, "axis");
    ok.direction("diag", { x: 1e100, y: -2e100, z: 3e100 }, "axis");
    assert.equal(ok.items.length, 0);

    const tiny: number = powBinary64(2, -1050);
    const bad: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    bad.direction("zero", { x: 0, y: 0, z: 0 }, "axis");
    bad.direction("subnormal", { x: tiny, y: 0, z: 0 }, "axis");
    bad.direction("nan", { x: Number.NaN, y: 1, z: 0 }, "axis");
    bad.direction("inf", { x: Infinity, y: 0, z: 0 }, "axis");
    assert.deepEqual(
      bad.items.map(({ path, kind }) => [path, kind]),
      [
        ["zero", "range"],
        ["subnormal", "range"],
        ["nan", "range"],
        ["inf", "range"],
      ],
    );
  });

  test("positive accepts finite strictly positive numbers and rejects undefined, zero, negative, NaN, and +/-Infinity", (): void => {
    const ok: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    ok.positive("small", powBinary64(2, -1050), "span");
    ok.positive("unit", 1, "span");
    ok.positive("large", Number.MAX_VALUE, "span");
    assert.equal(ok.items.length, 0);

    const bad: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    bad.positive("missing", undefined, "span");
    bad.positive("zero", 0, "span");
    bad.positive("negZero", -0, "span");
    bad.positive("neg", -1, "span");
    bad.positive("nan", Number.NaN, "span");
    bad.positive("posInf", Infinity, "span");
    bad.positive("negInf", -Infinity, "span");
    assert.deepEqual(
      bad.items.map(({ path, kind }) => [path, kind]),
      [
        ["missing", "range"],
        ["zero", "range"],
        ["negZero", "range"],
        ["neg", "range"],
        ["nan", "range"],
        ["posInf", "range"],
        ["negInf", "range"],
      ],
    );
    assert.equal(bad.items[0]!.value, null);
  });

  test("unitQuaternion accepts unit rotations on arbitrary axes and rejects zero, non-unit, NaN, and infinite quaternions", (): void => {
    const half: number = Math.PI / 6;
    const c: number = cosBinary64(half);
    const s: number = sinBinary64(half);
    const ok: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    ok.unitQuaternion("id", { x: 0, y: 0, z: 0, w: 1 }, "rotation");
    ok.unitQuaternion("rotX", { x: s, y: 0, z: 0, w: c }, "rotation");
    ok.unitQuaternion("rotY", { x: 0, y: -s, z: 0, w: c }, "rotation");
    ok.unitQuaternion("rotZ", { x: 0, y: 0, z: s, w: -c }, "rotation");
    assert.equal(ok.items.length, 0);

    const bad: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    bad.unitQuaternion("zero", { x: 0, y: 0, z: 0, w: 0 }, "rotation");
    bad.unitQuaternion("scaled", { x: 0, y: 0, z: 0, w: 1.01 }, "rotation");
    bad.unitQuaternion("nan", { x: Number.NaN, y: 0, z: 0, w: 1 }, "rotation");
    bad.unitQuaternion("inf", { x: 0, y: Infinity, z: 0, w: 0 }, "rotation");
    assert.deepEqual(
      bad.items.map(({ path, kind }) => [path, kind]),
      [
        ["zero", "range"],
        ["scaled", "range"],
        ["nan", "range"],
        ["inf", "range"],
      ],
    );
  });

  test("appendNested reroot preserves error-before-warning order, literal $ paths, and unchanged references", (): void => {
    const child = new AutoMovieGeometryViolationCollector();
    child.push("range", "a.$&", "bad", -1);
    child.warn("range", "keep", "note", 0);
    const childValidation = child.toValidation();
    const target = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryViolationCollector.appendNested(target, childValidation, (p) =>
      p === "keep" ? p : `root.${p}`,
    );
    assert.deepEqual(
      target.items.map(({ severity, path }) => [severity, path]),
      [
        ["error", "root.a.$&"],
        ["warning", "keep"],
      ],
    );
    assert.equal(target.items[1], childValidation.warnings![0]);
  });
});
