import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanTargetGridBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanTargetGridBaseSource,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieMotionHumanTargetGridGridPlace,
} from "@automovie/interface";

import { HUMAN_TARGET_DEFAULTS } from "./HUMAN_TARGET_DEFAULTS";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_TARGET_GRID_HEIGHTS } from "./HUMAN_TARGET_GRID_HEIGHTS";
import { HUMAN_TARGET_GRID_LATERALS } from "./HUMAN_TARGET_GRID_LATERALS";
import { HUMAN_TARGET_GRID_DISTANCES } from "./HUMAN_TARGET_GRID_DISTANCES";
import { HUMAN_TARGET_GRID_NUDGE } from "./HUMAN_TARGET_GRID_NUDGE";
import { humanTargetGridHeight } from "./humanTargetGridHeight";

/*
 * The share record a place resolves to on a body, for the acting side.
 * Parameter body: The body.
 * Parameter side: The acting hand, which the lateral names and a nudge's `out`
 * mirror by.
 * Parameter input: The place, on any rung.
 * Returns: The share record `fallback` and `resolve` take.
 * When a nudge's component exceeds `NUDGE`, a between share
 * lies outside [0, 1] or joins two facings, or an explicit place has an
 * empty source.
 */
export function placeHumanTargetGrid(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
  input: IAutoMovieMotionHumanTargetGrid.Place,
): IAutoMovieMotionHumanTarget.IDefault {
  const place: IAutoMovieMotionHumanTargetGrid.IPlaceSource =
    admitPlace(input);
  switch (place.type) {
    case "named":
    case "grid":
      return named(body, side, place);
    case "explicit":
      if (place.source.trim() === "")
        throw new Error("An explicit place states its source");
      return place.explicit;
    case "nudged": {
      const base: IAutoMovieMotionHumanTargetGridBaseSource = admitBase(
        place.at,
      );
      return nudged(body, side, named(body, side, base), place.nudge, base);
    }
    case "between": {
      AutoMovieMotionHumanRefusal.Bound.within("between.share", place.share, 0, 1);
      const a: IAutoMovieMotionHumanTarget.IDefault = named(
        body,
        side,
        admitBase(place.between[0]),
      );
      const b: IAutoMovieMotionHumanTarget.IDefault = named(
        body,
        side,
        admitBase(place.between[1]),
      );
      if (a.facing !== b.facing)
        throw new Error("A place between two facings has no facing");
      const share: number = place.share;
      function mix(from: number, to: number): number {
        return from + (to - from) * share;
      }
      const mixed: IAutoMovieMotionHumanTarget.IDefault = {
        height: mix(a.height, b.height),
        range: mix(a.range, b.range),
        lateral: mix(a.lateral ?? 0, b.lateral ?? 0),
        facing: a.facing,
      };
      return place.nudge === undefined
        ? mixed
        : nudged(body, side, mixed, place.nudge, undefined);
    }
  }
}

/*
 * The tagged source of a place. A place name or a plain grid is the base
 * shorthand, and untagged adjustments and explicit records predate the tag;
 * the type gives each saved form the others' fields as `never`, so its own
 * field tells them apart.
 */
function admitPlace(
  input: IAutoMovieMotionHumanTargetGrid.Place,
): IAutoMovieMotionHumanTargetGrid.IPlaceSource {
  if (typeof input === "string") return { type: "named", name: input };
  if (input.type !== undefined) return input;
  if (input.explicit !== undefined)
    return { type: "explicit", explicit: input.explicit, source: input.source };
  if (input.at !== undefined)
    return { type: "nudged", at: input.at, nudge: input.nudge };
  if (input.between !== undefined)
    return {
      type: "between",
      between: input.between,
      share: input.share,
      ...(input.nudge === undefined ? {} : { nudge: input.nudge }),
    };
  return gridOf(input);
}

/*
 * The tagged base a nudged or blended place starts from: a place name is the
 * named shorthand and an untagged grid predates the grid tag.
 */
function admitBase(
  input: AutoMovieMotionHumanTargetGridBase,
): IAutoMovieMotionHumanTargetGridBaseSource {
  if (typeof input === "string") return { type: "named", name: input };
  return input.type === undefined ? gridOf(input) : input;
}

/*
 * An untagged grid under its tag.
 */
function gridOf(
  grid: IAutoMovieMotionHumanTargetGridGrid,
): IAutoMovieMotionHumanTargetGridGridPlace {
  return {
    type: "grid",
    height: grid.height,
    lateral: grid.lateral,
    distance: grid.distance,
    ...(grid.facing === undefined ? {} : { facing: grid.facing }),
  };
}

/*
 * The share record of a whole place name or of three grid names, the lateral
 * mirrored by the side.
 */
function named(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
  base: IAutoMovieMotionHumanTargetGridBaseSource,
): IAutoMovieMotionHumanTarget.IDefault {
  return base.type === "named"
    ? HUMAN_TARGET_DEFAULTS[base.name]
    : {
        height: humanTargetGridHeight(body, base.height),
        range: HUMAN_TARGET_GRID_DISTANCES[base.distance],
        lateral:
          (side === "left" ? 1 : -1) *
          HUMAN_TARGET_GRID_LATERALS[base.lateral],
        facing: base.facing ?? "performer",
      };
}

/*
 * A share record moved by a nudge, each component converted from arm lengths to
 * its axis's unit; a component past the bound throws and names the neighbouring
 * name of `base`, when it has one.
 */
function nudged(
  body: Pick<IAutoMovieMotionHumanBody, "measure">,
  side: AutoMovieHumanSide,
  record: IAutoMovieMotionHumanTarget.IDefault,
  nudge: IAutoMovieMotionHumanTargetGrid.INudge,
  base: IAutoMovieMotionHumanTargetGridBaseSource | undefined,
): IAutoMovieMotionHumanTarget.IDefault {
  const m = body.measure;
  const arm: number = m.upperArm + m.forearm;
  function component(axis: "out" | "up" | "forward"): number {
    const value: number = nudge[axis] ?? 0;
    if (Math.abs(value) > HUMAN_TARGET_GRID_NUDGE) {
      const names: readonly string[] =
        axis === "up"
          ? HUMAN_TARGET_GRID_HEIGHTS
          : Object.keys(
              axis === "out"
                ? HUMAN_TARGET_GRID_LATERALS
                : HUMAN_TARGET_GRID_DISTANCES,
            );
      const next: string | undefined =
        base?.type !== "grid"
          ? undefined
          : names[
              names.indexOf(
                axis === "up"
                  ? base.height
                  : axis === "out"
                    ? base.lateral
                    : base.distance,
              ) + (value > 0 ? 1 : -1)
            ];
      throw new Error(
        `A nudge of ${value} ${axis} exceeds ${HUMAN_TARGET_GRID_NUDGE} arm lengths; ${
          next === undefined
            ? "state the place by nearer names"
            : `use the name ${next}`
        }`,
      );
    }
    return value;
  }
  return {
    height: record.height + (component("up") * arm) / m.stature,
    range: record.range + component("forward"),
    lateral:
      (record.lateral ?? 0) +
      ((side === "left" ? 1 : -1) * component("out") * arm) /
        m.shoulderHalfWidth,
    facing: record.facing,
  };
}
