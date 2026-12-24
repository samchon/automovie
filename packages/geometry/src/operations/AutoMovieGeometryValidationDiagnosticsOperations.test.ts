import { AutoMovieGeometryViolationCollector } from "../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import type { IAutoMovieColor, IAutoMovieConstraintViolation, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { validateDeclaredReferences } from "../internal/model-validation/validateDeclaredReferences";
import { validateRange } from "../internal/validation-diagnostics/validateRange";
import { validateTransformScalars } from "../internal/model-validation/validateTransformScalars";
import { validateColor } from "../internal/validation-diagnostics/validateColor";

describe("validateDeclaredReferences", (): void => {
  test("reports unresolved and repeated references at their indices", (): void => {
    function read(collector: AutoMovieGeometryViolationCollector): string[][] {
      return collector.items.map(
        (item: IAutoMovieConstraintViolation): string[] => [
          item.path,
          item.expected,
        ],
      );
    }
    const ids = new Set(["a", "b"]);
    const referred: AutoMovieGeometryViolationCollector =
      new AutoMovieGeometryViolationCollector();
    validateDeclaredReferences(
      ["a", "x", "a"],
      ids,
      "$input.links",
      "room",
      referred,
    );
    assert.deepEqual(read(referred), [
      ["$input.links[1]", 'room "x" does not resolve'],
      ["$input.links[2]", 'room "a" is duplicated'],
    ], "unresolved and repeated references");
  });
});

describe("validateRange", (): void => {
  /**
   * `validateRange` admits a scalar against independently open or closed
   * endpoints; the default interval is closed, and one without its lower
   * end is stated by one argument.
   *
   * Scenarios:
   *
   * 1. An open (0, 180) interval refuses 0, 180 and 181 at `$camera` with the
   *    expected text "(0, 180)", and accepts 0.001, 90 and 179.999.
   * 2. The default interval [0, 90] accepts 0 and 90; the interval (0, 90]
   *    accepts 90; the refusal texts read "[0, 90]" for -1 and "(0, 90]" for 91.
   * 3. An unbounded maximum accepts the finite value 1 under either upper endpoint
   *    policy.
   * 4. Closed infinite endpoints admit every value, the infinities included; an open
   *    lower infinite end excludes -Infinity by IEEE order with one located
   *    diagnostic carrying the authored value.
   */
  test("validateRange admits a scalar against independently open or closed endpoints; the default interval is closed, and one without its lower end is stated by one argument", (): void => {
    function camera(value: number): IAutoMovieConstraintViolation[] {
      const violations: IAutoMovieConstraintViolation[] = [];
      validateRange(
        value,
        "$camera",
        0,
        180,
        "field",
        violations,
        false,
        false,
      );
      return violations;
    }
    for (const value of [0, 180, 181])
      assert.ok(camera(value).some(
          (item: IAutoMovieConstraintViolation): boolean =>
            item.path === "$camera" && item.expected.includes("(0, 180)"),
        ), `open refusal ${value}`);
    for (const value of [0.001, 90, 179.999])
      assert.deepEqual(camera(value), [], `open support ${value}`);
    const violations: IAutoMovieConstraintViolation[] = [];
    validateRange(
      0,
      "$default",
      0,
      90,
      "field",
      violations,
    );
    validateRange(
      90,
      "$default",
      0,
      90,
      "field",
      violations,
    );
    validateRange(
      90,
      "$spot",
      0,
      90,
      "field",
      violations,
      false,
    );
    assert.deepEqual(violations, [], "stated ends");
    validateRange(
      -1,
      "$default",
      0,
      90,
      "field",
      violations,
    );
    assert.ok(violations.some((item: IAutoMovieConstraintViolation): boolean =>
        item.expected.includes("[0, 90]"),
      ), "default bracket");
    validateRange(
      91,
      "$spot",
      0,
      90,
      "field",
      violations,
      false,
    );
    assert.ok(violations.some((item: IAutoMovieConstraintViolation): boolean =>
        item.expected.includes("(0, 90]"),
      ), "open lower bracket");
    for (const inclusiveMax of [true, false]) {
      const unbounded: IAutoMovieConstraintViolation[] = [];
      validateRange(
        1,
        "$unbounded",
        0,
        Infinity,
        "field",
        unbounded,
        true,
        inclusiveMax,
      );
      assert.deepEqual(unbounded, [], `unbounded ${inclusiveMax}`);
    }
    for (const value of [
      -Infinity,
      -Number.MAX_VALUE,
      0,
      Number.MAX_VALUE,
      Infinity,
    ]) {
      const findings: IAutoMovieConstraintViolation[] = [];
      validateRange(
        value,
        "$unbounded",
        -Infinity,
        Infinity,
        "field",
        findings,
      );
      assert.deepEqual(findings, [], `closed unbounded range admits ${value}`);
    }
    const open: IAutoMovieConstraintViolation[] = [];
    validateRange(
      -Infinity,
      "$open",
      -Infinity,
      Infinity,
      "field",
      open,
      false,
      false,
    );
    assert.ok(open.length === 1 &&
        open[0]!.kind === "range" &&
        open[0]!.path === "$open" &&
        open[0]!.expected === "field must be > -Infinity, but was -Infinity" &&
        Object.is(open[0]!.value, -Infinity), "an open lower infinite end excludes its own endpoint by IEEE order");
  });
});

describe("validateTransformScalars", (): void => {
  /**
   * `validateTransformScalars` requires a unit rotation and every scale axis
   * above zero.
   *
   * Scenarios:
   *
   * 1. The identity transform with unit scale reports nothing.
   * 2. A zero y scale and a negative z scale report scale.y and scale.z only.
   * 3. A rotation of norm 2 reports at `rotation`.
   */
  test("validateTransformScalars requires a unit rotation and every scale axis above zero", (): void => {
    const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const translation: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    function run(
      transform: Parameters<
        typeof validateTransformScalars
      >[0]["transform"],
    ): string[] {
      const collector: AutoMovieGeometryViolationCollector =
        new AutoMovieGeometryViolationCollector();
      validateTransformScalars({
        transform,
        path: "$.t",
        label: "node",
        collector,
      });
      return collector.items.map((row: { path: string }): string => row.path);
    }
    assert.deepEqual(run({ translation, rotation, scale: { x: 1, y: 1, z: 1 } }), [], "identity");
    assert.deepEqual(run({ translation, rotation, scale: { x: 1, y: 0, z: -1 } }), ["$.t.scale.y", "$.t.scale.z"], "scale");
    assert.deepEqual(run({
        translation,
        rotation: { x: 0, y: 0, z: 0, w: 2 },
        scale: { x: 1, y: 1, z: 1 },
      }), ["$.t.rotation"], "rotation");
  });
});

describe("validateColor", (): void => {
  /**
   * `validateColor` holds each linear channel and a stated alpha to [0, 1], a
   * stated hex label to `#RRGGBB`, and, when the channels are valid, that label
   * to the sRGB encoding of the channels in either case.
   *
   * Scenarios:
   *
   * 1. Mid grey with no alpha or hex, and white labelled `#FFFFFF`, pass.
   * 2. R = 1.5 and a = 2 are range findings at their channels.
   * 3. A label `red` is a type finding at `hex`.
   * 4. White labelled `#000000` contradicts its channels: a type finding at `hex`.
   * 5. With r out of range the label is not compared: only the range finding.
   */
  test("validateColor holds each linear channel and a stated alpha to [0, 1], a stated hex label to #RRGGBB, and, when the channels are valid, that label to the sRGB encoding of the channels in either case", (): void => {
    function findings(color: IAutoMovieColor): string[][] {
      const collector: AutoMovieGeometryViolationCollector =
        new AutoMovieGeometryViolationCollector();
      validateColor(color, "$c", collector);
      return collector.items.map(
        (item: IAutoMovieConstraintViolation): string[] => [item.kind, item.path],
      );
    }
    const white: IAutoMovieColor = { r: 1, g: 1, b: 1, a: null, hex: null };
    assert.deepEqual([
        findings({ r: 0.5, g: 0.5, b: 0.5, a: null, hex: null }),
        findings({ ...white, hex: "#FFFFFF" }),
        findings({ ...white, r: 1.5, a: 2 }),
        findings({ ...white, hex: "red" }),
        findings({ ...white, hex: "#000000" }),
        findings({ ...white, r: 1.5, hex: "#000000" }),
      ], [
        [],
        [],
        [
          ["range", "$c.r"],
          ["range", "$c.a"],
        ],
        [["type", "$c.hex"]],
        [["type", "$c.hex"]],
        [["range", "$c.r"]],
      ], "each color's findings");
  });
});
