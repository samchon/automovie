import {
  IAutoMovieAffordance,
  IAutoMovieVector3,
  type IAutoMovieAffordanceCoupling,
  type IAutoMovieAffordanceTravelRange,
  type IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineValidation } from "./AutoMovieEngineValidation";
import { DIMENSIONS } from "../internal/affordance-admission/DIMENSIONS";
import { REVERSIBLE } from "../internal/affordance-admission/REVERSIBLE";
import { prepareEndpoint } from "../internal/affordance-admission/prepareEndpoint";
import { prepareInterpolateAffordanceTravel } from "../internal/affordance-admission/prepareInterpolateAffordanceTravel";
import { usableSpan } from "../internal/affordance-admission/usableSpan";
import { validateOutline } from "../internal/affordance-admission/validateOutline";

/** Validate affordances and measure their coupled travel. */
export namespace AutoMovieEngineAffordanceValidation {
  /**
   * Admit a frame, require every optional dimension present to be positive,
   * admit a surface's drawable outline, then require stack-top extent plan
   * points to span area or point-like kinds to have null extent.
   *
   * An `outline` belongs to a `surface` with a `width` and `depth`; it has at
   * least three finite XZ points, each inside the width by depth rectangle
   * centred on the frame within a nanometre, encloses positive area and is
   * simple, no two of its non-adjacent edges meeting, because the render clips
   * the surface's graphics to it.
   */
  export function validateAffordance(
    affordance: IAutoMovieAffordance,
    path: string,
    collector: IAutoMovieViolationAppendRotationSink,
  ): void {
    AutoMovieEngineValidation.validateTransformScalars({
      transform: affordance.frame,
      path: `${path}.frame`,
      label: "affordance frame",
      collector,
    });

    // Every optional dimension an action law reads is a positive length or angle.
    for (const name of DIMENSIONS) {
      const value: number | undefined = affordance[name];
      const openingRadius: boolean =
        name === "radius" && affordance.kind === "circular-aperture";
      if (
        openingRadius
          ? value === undefined || value <= 0
          : value !== undefined && value <= 0
      )
        collector.push(
          "range",
          `${path}.${name}`,
          `affordance ${name} must be > 0, but was ${value}`,
          value,
        );
    }

    if (affordance.outline !== undefined)
      validateOutline(
        affordance,
        affordance.outline,
        `${path}.outline`,
        collector,
      );

    if (affordance.kind !== "stack-top") {
      if (affordance.extent !== null)
        collector.push(
          "type",
          `${path}.extent`,
          `a "${affordance.kind}" affordance is point-like and must have extent null`,
          affordance.extent,
        );
      return;
    }

    const extent: IAutoMovieVector3[] | null = affordance.extent;
    if (extent === null) {
      collector.push(
        "type",
        `${path}.extent`,
        'a "stack-top" affordance needs an extent polygon (the supporting face)',
        extent,
      );
      return;
    }
    if (extent.length < 3)
      collector.push(
        "type",
        `${path}.extent`,
        `a stack-top extent needs at least 3 points, but had ${extent.length}`,
        extent.length,
      );
    if (
      extent.length >= 3 &&
      AutoMovieEngineMath.prepareConvexHull2D()(extent).length < 3
    )
      collector.push(
        "type",
        `${path}.extent`,
        "stack-top extent points are collinear: they enclose no area",
        extent,
      );
  }

  /**
   * A follower's travel at its leader's travel, by the rule its `follows`
   * declares: the leader's travel times `ratio`, or the piecewise-linear
   * interpolation of `table`.
   *
   * A leader's travel outside the table's first and last inputs takes the
   * nearer end's output; engine admission requires a table to cover the
   * leader's whole range, so an admitted model never reaches that case.
   * Interior reads reorder the arithmetic when an intermediate width or product
   * loses range.
   *
   * @param follows The follower's rule.
   * @param leader The leader's travel, in its kind's unit.
   * @returns The follower's travel, in its kind's unit.
   */
  export function affordanceFollowedTravel(
    follows: IAutoMovieAffordanceCoupling,
    leader: number,
  ): number {
    if (follows.type === "ratio") return follows.ratio * leader;
    return readFollowedTable(follows.table, leader);
  }

  /** Prepare the fixed segments of a forward articulation coupling. */
  export function prepareAffordanceFollowedTravel(
    follows: IAutoMovieAffordanceCoupling,
  ): (leader: number) => number {
    if (follows.type === "ratio") {
      const { ratio } = follows;
      return (leader) => ratio * leader;
    }
    const table: readonly IAutoMovieAffordanceCoupling.IPoint[] =
      follows.table.map(({ leader, follower }) => ({ leader, follower }));
    const segments = table.slice(1).map(({ leader, follower }, i) => {
      const previous = table[i]!;
      return prepareInterpolateAffordanceTravel(
        previous.leader,
        leader,
        previous.follower,
        follower,
      );
    });
    return (leader) => readFollowedTable(table, leader, segments);
  }

  /**
   * The unique leader travel that gives a requested follower travel.
   *
   * @param follows The coupling, in each articulation's travel unit.
   * @param follower The requested follower travel.
   * @param domain The leader's legal range, when known. Its forward images
   *   admit and recover the exact endpoints before inverse arithmetic can round
   *   outside them.
   * @returns The leader travel, or null for a zero ratio, a malformed or
   *   non-monotone table, an inverse that overflows binary64, or a request
   *   outside the table's image. This does not grant permission to drive a
   *   follower; `reversible` grants that at the state boundary.
   */
  export function affordanceLeadingTravel(
    follows: IAutoMovieAffordanceCoupling,
    follower: number,
    domain?: IAutoMovieAffordanceTravelRange.IResult,
  ): number | null {
    return prepareAffordanceLeadingTravel(follows, domain)(follower);
  }

  /** Prepare a coupling's inverse and the forward images of its legal bounds. */
  export function prepareAffordanceLeadingTravel(
    follows: IAutoMovieAffordanceCoupling,
    domain?: IAutoMovieAffordanceTravelRange.IResult,
  ): (follower: number) => number | null {
    if (follows.type === "ratio") {
      const { ratio } = follows;
      if (ratio === 0) return (): null => null;
      const endpoint =
        domain === undefined
          ? undefined
          : prepareEndpoint(
              (leader) => ratio * leader,
              domain,
              Math.sign(ratio),
            );
      return (follower): number | null => {
        const end: number | null | undefined = endpoint?.(follower);
        if (end !== undefined) return end;
        const leader: number = follower / ratio;
        // A quotient whose forward image overflows cannot recover the request.
        return Math.abs(ratio * leader) !== Infinity ? leader : null;
      };
    }
    const table: readonly IAutoMovieAffordanceCoupling.IPoint[] =
      follows.table.map(({ leader, follower }) => ({ leader, follower }));
    if (table.length < 2) return (): null => null;
    const first = table[0]!;
    const last = table[table.length - 1]!;
    const direction: number = Math.sign(last.follower - first.follower);
    if (direction === 0) return (): null => null;
    const segments: ((follower: number) => number)[] = [];
    for (let k: number = 1; k < table.length; k++) {
      const previous = table[k - 1]!;
      const row = table[k]!;
      const inputSpan: number = usableSpan(previous.leader, row.leader);
      const outputSpan: number =
        direction * usableSpan(previous.follower, row.follower);
      // Interpolation divides by both spans, so each must be positive and
      // bounded for the strictly monotone segment to invert.
      if (
        inputSpan <= 0 ||
        inputSpan === Infinity ||
        outputSpan <= 0 ||
        outputSpan === Infinity
      )
        return (): null => null;
      segments.push(
        prepareInterpolateAffordanceTravel(
          previous.follower,
          row.follower,
          previous.leader,
          row.leader,
        ),
      );
    }
    const endpoint =
      domain === undefined
        ? undefined
        : prepareEndpoint(
            (leader) => readFollowedTable(table, leader),
            domain,
            direction,
          );
    return (follower): number | null => {
      const end: number | null | undefined = endpoint?.(follower);
      if (end !== undefined) return end;
      if (
        direction * (follower - first.follower) < 0 ||
        direction * (follower - last.follower) > 0
      )
        return null;
      if (follower === first.follower) return first.leader;
      if (follower === last.follower) return last.leader;

      // Strictly monotone outputs bracket one segment, even for decreasing maps.
      let low: number = 0;
      let high: number = table.length - 1;
      while (high - low > 1) {
        const middle: number = (low + high) >> 1;
        if (direction * (table[middle]!.follower - follower) <= 0) low = middle;
        else high = middle;
      }
      const { leader: x0, follower: y0 } = table[low]!;
      const { leader: x1, follower: y1 } = table[high]!;
      if (follower === y0) return x0;
      if (follower === y1) return x1;
      const leader: number = segments[low]!(follower);
      // An interpolated leader that overflowed binary64 is not a travel.
      return Math.abs(leader) !== Infinity ? leader : null;
    };
  }

  /**
   * The travel range of an articulation affordance, in its kind's unit: degrees
   * for a `hinge`, `knob`, `crank` and `wheel`, metres for a `slider`,
   * `button`, `pedal` and `trigger`.
   *
   * A `wheel` turns `travel` to either side, a `crank` without `travel` has no
   * limit, a `hinge`, `knob` or `slider` runs from minus its `reverse` to
   * `travel`, and every other kind runs from 0 to `travel`, as
   * `IAutoMovieAffordance.travel` and `reverse` state; without `reverse` the
   * least travel is 0, the one-way articulation. An articulation without
   * `travel` other than a crank does not move forward, so its greatest travel
   * is 0. The kind is not checked: the caller passes an articulation.
   *
   * @param affordance The articulation.
   * @returns The least and greatest travel; null for an end without a limit.
   */
  export function affordanceTravelRange(
    affordance: IAutoMovieAffordance,
  ): IAutoMovieAffordanceTravelRange.IResult {
    const travel: number | null = affordance.travel ?? null;
    if (affordance.kind === "crank" && travel === null)
      return { minimum: null, maximum: null };
    if (affordance.kind === "wheel" && travel !== null)
      return { minimum: -travel, maximum: travel };
    return {
      minimum:
        REVERSIBLE.has(affordance.kind) && affordance.reverse !== undefined
          ? -affordance.reverse
          : 0,
      maximum: travel ?? 0,
    };
  }

  function readFollowedTable(
    table: readonly IAutoMovieAffordanceCoupling.IPoint[],
    leader: number,
    segments?: readonly ((leader: number) => number)[],
  ): number {
    if (leader <= table[0]!.leader) return table[0]!.follower;
    if (leader >= table[table.length - 1]!.leader)
      return table[table.length - 1]!.follower;

    // The last row at or before the leader's travel, and the next.
    let low: number = 0;
    let high: number = table.length - 1;
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (table[middle]!.leader <= leader) low = middle;
      else high = middle;
    }
    const { leader: x0, follower: y0 } = table[low]!;
    if (leader === x0) return y0;
    if (segments !== undefined) return segments[low]!(leader);
    const { leader: x1, follower: y1 } = table[high]!;
    return prepareInterpolateAffordanceTravel(x0, x1, y0, y1)(leader);
  }
}
