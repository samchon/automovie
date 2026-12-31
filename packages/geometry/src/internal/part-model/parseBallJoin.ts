import type {
  IAutoMoviePartBall,
  IAutoMovieRigFreedom,
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ModelIssues } from "../model-runtime/ModelIssues";
import { dot, length, scale } from "../vectors/vector3";
import { bindPartPayload } from "./bindPartPayload";

const SQUARE_LIMIT: number = 1e-4;
const HALF_TURN: number = 180;
const ELLIPSE_ROUNDING: number = 1e-9;

/**
 * Bind and validate a declared `IAutoMoviePartBall` join against enclosing draw
 * values and return the compiled `IAutoMovieRigJointBall` motion plus drive mode.
 */
export function parseBallJoin(
  join: IAutoMoviePartBall,
  joinName: string,
  path: readonly (string | number)[],
  values: Readonly<Record<string, number>>,
  units: Readonly<Record<string, string>>,
  issues: ModelIssues,
): {
  readonly kind: "ball";
  readonly unit: "deg";
  readonly range: null;
  readonly home: 0;
  readonly motion: IAutoMovieRigJointBall;
  readonly drive: "independent" | "follower" | "passive";
  readonly explicitDrive?: "independent" | "follower" | "passive";
} | undefined {
  const bind = <T>(raw: unknown, at: readonly (string | number)[]): T | undefined =>
    issues.attempt("model.bind", at, (): T =>
      bindPartPayload<T>(
        raw as Parameters<typeof bindPartPayload<T>>[0],
        values,
        units,
      ),
    );

  const rawAxis: IAutoMovieVector3 | undefined = bind<IAutoMovieVector3>(join.axis, [...path, "axis"]);
  const rawSide: IAutoMovieVector3 | undefined = bind<IAutoMovieVector3>(join.side, [...path, "side"]);
  const rawX: IAutoMovieRigFreedom | undefined = bind<IAutoMovieRigFreedom>(join.x, [...path, "x"]);
  const rawY: IAutoMovieRigFreedom | undefined = bind<IAutoMovieRigFreedom>(join.y, [...path, "y"]);
  const rawTwist: IAutoMovieRigFreedom | undefined = bind<IAutoMovieRigFreedom>(join.twist, [...path, "twist"]);
  const rawBorder: IAutoMovieRigJointBall.IBorder | undefined =
    join.border !== undefined
      ? bind<IAutoMovieRigJointBall.IBorder>(join.border, [...path, "border"])
      : undefined;
  let rawTwistBySwing: IAutoMovieRigJointBall.ITwist[] | undefined;
  if (join.twistBySwing !== undefined) {
    rawTwistBySwing = [];
    for (let i: number = 0; i < join.twistBySwing.length; ++i) {
      const bound = bind<IAutoMovieRigJointBall.ITwist>(
        join.twistBySwing[i],
        [...path, "twistBySwing", i],
      );
      if (!bound) return undefined;
      rawTwistBySwing.push(bound);
    }
  }
  if (!rawAxis || !rawSide || !rawX || !rawY || !rawTwist) return undefined;
  if (join.border !== undefined && !rawBorder) return undefined;

  const axis = validateUnitPair(
    rawAxis,
    rawSide,
    [...path, "axis"],
    [...path, "side"],
    joinName,
    issues,
  );
  if (!axis) return undefined;

  const x = validateFreedom(rawX, [...path, "x"], joinName, "x", true, issues);
  const y = validateFreedom(rawY, [...path, "y"], joinName, "y", true, issues);
  const twist = validateFreedom(rawTwist, [...path, "twist"], joinName, "twist", false, issues);
  if (!x || !y || !twist) return undefined;

  let border: IAutoMovieRigJointBall.IBorder | undefined;
  if (rawBorder !== undefined) {
    const bp = validateUnitPair(
      rawBorder.pole,
      rawBorder.from,
      [...path, "border", "pole"],
      [...path, "border", "from"],
      joinName,
      issues,
    );
    if (!bp) return undefined;
    if (!Array.isArray(rawBorder.rows) || rawBorder.rows.length === 0) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "border", "rows"],
        `Ball join "${joinName}" swing border requires at least one row.`,
        0,
      );
      return undefined;
    }
    let prevAt: number = -1;
    for (let i: number = 0; i < rawBorder.rows.length; ++i) {
      const row = rawBorder.rows[i]!;
      if (
        row.at >= 0 &&
        row.at < 360 &&
        row.at > prevAt &&
        row.most > 0 &&
        row.most <= HALF_TURN
      ) {
        prevAt = row.at;
      } else {
        issues.tell(
          "model.assembly",
          "range",
          [...path, "border", "rows", i],
          `Ball join "${joinName}" border row ${i} must have strictly rising azimuth in [0, 360) and reach in (0, 180].`,
          row.at,
        );
        return undefined;
      }
    }
    border = {
      pole: bp.first,
      from: bp.second,
      rows: rawBorder.rows.map((r) => ({ at: r.at, most: r.most })),
    };
  } else {
    const rx: number =
      x.rest === 0
        ? 0
        : x.rest / (x.rest < 0 ? (x.range?.least ?? -HALF_TURN) : (x.range?.most ?? HALF_TURN));
    const ry: number =
      y.rest === 0
        ? 0
        : y.rest / (y.rest < 0 ? (y.range?.least ?? -HALF_TURN) : (y.range?.most ?? HALF_TURN));
    const swing: number = rx * rx + ry * ry;
    if (swing > 1 + ELLIPSE_ROUNDING) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "x", "rest"],
        `Ball join "${joinName}" rest swing (${x.rest}, ${y.rest}) lies outside its swing ellipse.`,
        x.rest,
      );
      return undefined;
    }
  }

  if (rawTwistBySwing !== undefined) {
    for (let i: number = 0; i < rawTwistBySwing.length; ++i) {
      const sample = rawTwistBySwing[i]!;
      const validNumbers: boolean =
        sample.x > -Infinity &&
        sample.x < Infinity &&
        sample.y > -Infinity &&
        sample.y < Infinity &&
        sample.range.least > -Infinity &&
        sample.range.most < Infinity &&
        sample.range.least <= sample.range.most;
      if (!validNumbers) {
        issues.tell(
          "model.assembly",
          "range",
          [...path, "twistBySwing", i],
          `Ball join "${joinName}" twistBySwing sample ${i} has invalid swing or range.`,
          sample.x,
        );
        return undefined;
      }
    }
  }

  const motion: IAutoMovieRigJointBall = {
    type: "ball",
    axis: axis.first,
    side: axis.second,
    x,
    y,
    twist,
    ...(border !== undefined ? { border } : {}),
    ...(rawTwistBySwing !== undefined ? { twistBySwing: rawTwistBySwing } : {}),
  };

  return {
    kind: "ball",
    unit: "deg",
    range: null,
    home: 0,
    motion,
    drive: join.drive ?? "independent",
    explicitDrive: join.drive,
  };
}

function validateUnitPair(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  aPath: readonly (string | number)[],
  bPath: readonly (string | number)[],
  joinName: string,
  issues: ModelIssues,
): { readonly first: IAutoMovieVector3; readonly second: IAutoMovieVector3 } | undefined {
  const lenA: number = length(a);
  if (lenA > 0 && lenA < Infinity) {
    // Valid finite non-zero axis vector.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      aPath,
      `Ball join "${joinName}" direction must be finite and non-zero.`,
      lenA,
    );
    return undefined;
  }
  const lenB: number = length(b);
  if (lenB > 0 && lenB < Infinity) {
    // Valid finite non-zero side vector.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      bPath,
      `Ball join "${joinName}" side direction must be finite and non-zero.`,
      lenB,
    );
    return undefined;
  }
  const first: IAutoMovieVector3 = scale(a, 1 / lenA);
  const second: IAutoMovieVector3 = scale(b, 1 / lenB);
  const cosAngle: number = Math.abs(dot(first, second));
  if (cosAngle > SQUARE_LIMIT) {
    issues.tell(
      "model.assembly",
      "range",
      bPath,
      `Ball join "${joinName}" side must be square to axis (|dot| = ${cosAngle}).`,
      cosAngle,
    );
    return undefined;
  }
  return { first, second };
}

function validateFreedom(
  freedom: IAutoMovieRigFreedom,
  path: readonly (string | number)[],
  joinName: string,
  coord: "x" | "y" | "twist",
  isSwing: boolean,
  issues: ModelIssues,
): IAutoMovieRigFreedom | undefined {
  const rest: number = freedom.rest;
  if (rest > -Infinity && rest < Infinity) {
    // Valid finite rest coordinate.
  } else {
    issues.tell(
      "model.assembly",
      "range",
      [...path, "rest"],
      `Ball join "${joinName}" coordinate "${coord}" rest must be finite.`,
      rest,
    );
    return undefined;
  }
  const range = freedom.range;
  if (range !== null) {
    const validOrder: boolean =
      range.least > -Infinity &&
      range.most < Infinity &&
      range.least <= range.most;
    const validSwing: boolean =
      !isSwing ||
      (range.least >= -HALF_TURN &&
        range.least <= 0 &&
        range.most >= 0 &&
        range.most <= HALF_TURN);
    if (!validOrder || !validSwing) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "range"],
        `Ball join "${joinName}" coordinate "${coord}" range [${range.least}, ${range.most}] deg is invalid.`,
        range.least,
      );
      return undefined;
    }
    if (rest < range.least || rest > range.most) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "rest"],
        `Ball join "${joinName}" coordinate "${coord}" rest ${rest} deg lies outside [${range.least}, ${range.most}] deg.`,
        rest,
      );
      return undefined;
    }
  }
  if (freedom.rangeBy !== undefined) {
    const { rows } = freedom.rangeBy;
    const least: number = range?.least ?? -Infinity;
    const most: number = range?.most ?? Infinity;
    const wrong: number = rows.findIndex((row, index) => {
      const rises: boolean = index === 0
        ? row.at > -Infinity
        : row.at > rows[index - 1]!.at;
      const ordered: boolean = row.least > -Infinity && row.most < Infinity && row.least <= row.most;
      const within: boolean = row.least >= least && row.most <= most;
      return !rises || row.at === Infinity || !ordered || !within;
    });
    if (rows.length < 2 || wrong >= 0) {
      issues.tell(
        "model.assembly",
        "range",
        [...path, "rangeBy", "rows", ...(wrong >= 0 ? [wrong] : [])],
        `Ball join "${joinName}" coordinate "${coord}" narrows its range by at least two rows of rising places, each with an ordered range inside its own.`,
        wrong >= 0 ? rows[wrong]!.at : rows.length,
      );
      return undefined;
    }
  }
  return {
    range: range ? { least: range.least, most: range.most } : null,
    rest,
    ...(freedom.rangeBy !== undefined ? { rangeBy: freedom.rangeBy } : {}),
    ...(freedom.comfort !== undefined ? { comfort: freedom.comfort } : {}),
    ...(freedom.stiffness !== undefined ? { stiffness: freedom.stiffness } : {}),
    ...(freedom.damping !== undefined ? { damping: freedom.damping } : {}),
    ...(freedom.friction !== undefined ? { friction: freedom.friction } : {}),
    ...(freedom.speed !== undefined ? { speed: freedom.speed } : {}),
    ...(freedom.acceleration !== undefined ? { acceleration: freedom.acceleration } : {}),
    ...(freedom.strength !== undefined ? { strength: freedom.strength } : {}),
  };
}
