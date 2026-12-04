import {
  IAutoMovieSkeleton,
  IAutoMovieValidation,
  type IAutoMovieColor,
  type IAutoMovieConstraintViolation,
  type IAutoMovieExpression,
  type IAutoMoviePose,
  type IAutoMovieValidateTransformScalars,
  type IAutoMovieValidateUniqueBy,
  type IAutoMovieViolationAppendRangeItemsSink,
  type IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { HEX_COLOR_PATTERN } from "../internal/validation-diagnostics/HEX_COLOR_PATTERN";
import { pushViolation } from "../internal/validation-shared/pushViolation";
import { validateExpression } from "../internal/validation-shared/validateExpression";
import { validatePose } from "../internal/pose-admission/validatePose";

/** Validate scalar ranges, unique values, colours, declared references and transform scalars. */
export namespace AutoMovieEngineValidation {
  /**
   * Check a scalar against independently open or closed bounds.
   *
   * Either endpoint defaults to included. Use -Infinity for an unbounded lower
   * end and Infinity for an unbounded upper end. Rejection appends one range
   * finding to the supplied collector with the original path and value.
   */
  export function validateRange(
    value: number,
    path: string,
    min: number,
    max: number,
    label: string,
    violations: IAutoMovieConstraintViolation[],
    inclusiveMin: boolean = true,
    inclusiveMax: boolean = true,
  ): void {
    const aboveMin: boolean = inclusiveMin ? value >= min : value > min;
    const belowMax: boolean =
      max === Infinity ? true : inclusiveMax ? value <= max : value < max;
    if (!aboveMin || !belowMax)
      pushViolation(
        violations,
        "range",
        path,
        max === Infinity
          ? `${label} must be ${inclusiveMin ? ">=" : ">"} ${min}, but was ${value}`
          : `${label} must be within ${inclusiveMin ? "[" : "("}${min}, ${max}${inclusiveMax ? "]" : ")"}, but was ${value}`,
        value,
      );
  }

  /** Scan ids with a seen set, reporting later occurrences at supplied paths. */
  export function validateUniqueBy(
    entries: IAutoMovieValidateUniqueBy.IEntries,
    label: string,
    violations: IAutoMovieConstraintViolation[],
  ): void {
    const seen: Set<string> = new Set<string>();
    for (const entry of entries) {
      if (seen.has(entry.id))
        pushViolation(
          violations,
          "type",
          entry.path,
          `${label} "${entry.id}" must be unique`,
          entry.id,
        );
      seen.add(entry.id);
    }
  }

  /**
   * Append duplicate faults while scanning typed value/path pairs with one
   * local set.
   */
  export function validateUniqueValues(
    entries: ReadonlyArray<readonly [string, string]>,
    label: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const seen: Set<string> = new Set<string>();
    for (const [value, entryPath] of entries) {
      if (seen.has(value))
        collector.push(
          "type",
          entryPath,
          `${label} "${value}" must be unique within the model`,
          value,
        );
      seen.add(value);
    }
  }

  /**
   * Append every out-of-range linear RGBA field and contradictory display
   * label. RGB and non-null alpha must be within [0,1]. Hex is null or #RRGGBB
   * and, when present, must equal the quantized sRGB encoding of the linear RGB
   * values, ignoring letter case. Alpha does not enter that display swatch.
   *
   * It reports individual fields below `path`, without mutating or decoding the
   * label into the authoritative numeric channels. An out-of-range RGB triple
   * skips only the dependent label-consistency check.
   *
   * @param color The color record.
   * @param path Prefix used for every field finding.
   * @param collector Caller-owned sink receiving findings in RGB, alpha, hex
   *   order.
   */
  export function validateColor(
    color: IAutoMovieColor,
    path: string,
    collector: IAutoMovieViolationAppendRangeItemsSink,
  ): void {
    const beforeRgb: number = collector.items.length;
    for (const channel of ["r", "g", "b"] as const)
      collector.range(`${path}.${channel}`, color[channel], 0, 1, channel);
    const validRgb: boolean = collector.items.length === beforeRgb;
    if (color.a !== null) collector.range(`${path}.a`, color.a, 0, 1, "a");
    if (color.hex === null) return;
    if (!HEX_COLOR_PATTERN.test(color.hex)) {
      collector.push(
        "type",
        `${path}.hex`,
        "hex must be null or a #RRGGBB color label",
        color.hex,
      );
      return;
    }
    if (validRgb) {
      const expected: string = AutoMovieEngineMath.linearColorToSrgbHex({
        r: color.r,
        g: color.g,
        b: color.b,
      });
      if (color.hex.toLowerCase() !== expected)
        collector.push(
          "type",
          `${path}.hex`,
          `hex must match the linear RGB channels encoded as ${expected}, but was "${color.hex}"`,
          color.hex,
        );
    }
  }

  /**
   * Report each reference in a list that resolves to no declared id or repeats
   * an earlier one.
   *
   * Reference `i` is checked at `<path>[i]`: one that is not in `targets` gets
   * a `type` violation `<label> "<id>" does not resolve`, and one equal to an
   * earlier entry gets a `type` violation `<label> "<id>" is duplicated`. A
   * reference that is both gets both.
   *
   * @param references Referenced ids, in authored order.
   * @param targets Ids the references may name, usually from
   *   {@link collectDeclaredIds}.
   * @param path Violation path of the reference list itself.
   * @param label Name of the referenced record in the messages.
   * @param collector Sink that receives the violations.
   */
  export function validateDeclaredReferences(
    references: readonly string[],
    targets: ReadonlySet<string>,
    path: string,
    label: string,
    collector: IAutoMovieViolationAppendSink,
  ): void {
    const seen: Set<string> = new Set();
    references.forEach((reference: string, index: number): void => {
      if (!targets.has(reference))
        collector.push(
          "type",
          `${path}[${index}]`,
          `${label} "${reference}" does not resolve`,
          reference,
        );
      if (seen.has(reference))
        collector.push(
          "type",
          `${path}[${index}]`,
          `${label} "${reference}" is duplicated`,
          reference,
        );
      seen.add(reference);
    });
  }

  /**
   * Append scalar findings for a translation/rotation/scale record. Every
   * component must be each scale axis strictly positive, and rotation's
   * quaternion norm within 1e-6 of one. No value is normalized.
   *
   * @param props.transform The TRS record.
   * @param props.path Prefix of every scalar finding.
   * @param props.label Subject named in the correction text.
   * @param props.collector Caller-owned append-only finding sink.
   */
  export function validateTransformScalars(
    props: IAutoMovieValidateTransformScalars.IProps,
  ): void {
    const { transform, path, label, collector }: typeof props = props;
    collector.unitQuaternion(
      `${path}.rotation`,
      transform.rotation,
      `${label} rotation`,
    );
    for (const axis of ["x", "y", "z"] as const) {
      const value: number = transform.scale[axis];
      if (value <= 0)
        collector.push(
          "range",
          `${path}.scale.${axis}`,
          `${label} scale component must be > 0, but was ${value}`,
          value,
        );
    }
  }

  /**
   * Convert validateExpression's collected violations into the canonical
   * validation result.
   */
  export function validateExpressionResult(
    expression: IAutoMovieExpression,
  ): IAutoMovieValidation {
    return validateExpression({ expression }).toValidation();
  }

  /**
   * Expose validatePose's collector as a finished success/failure report for
   * the supplied rig.
   */
  export function validatePoseResult(
    pose: IAutoMoviePose,
    skeleton: IAutoMovieSkeleton,
  ): IAutoMovieValidation {
    return validatePose({ pose, skeleton }).toValidation();
  }
}
