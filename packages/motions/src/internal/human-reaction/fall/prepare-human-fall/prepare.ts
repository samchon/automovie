import { AutoMovieEngineAir, AutoMovieEngineVector3, AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFlight, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanFrame } from "../../../../authoring/AutoMovieMotionHumanFrame";

import type { IHumanFallPath as IPrepareHumanFallHumanFallPath } from "./IHumanFallPath";
import { GRAVITY as PREPARE_HUMAN_FALL_GRAVITY } from "./GRAVITY";
import type { IState as IPrepareHumanFallState } from "./IState";
import { ZERO as PREPARE_HUMAN_FALL_ZERO } from "./ZERO";
import type { IDescent as IPrepareHumanFallDescent } from "./IDescent";
import { prepareDescent as prepareHumanFallPrepareDescent } from "./prepareDescent";
import { crossingLimit as prepareHumanFallCrossingLimit } from "./crossingLimit";
import { prepareVertical } from "./prepareVertical";
import { prepareDragInterval } from "./prepareDragInterval";

/** Bind the air, exit and landing geometry, then prepare each drag interval. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
  origin: IAutoMovieVector3,
  start: number,
): IPrepareHumanFallHumanFallPath {
  const { canopy, drag, land } = props;
  const positive: typeof AutoMovieMotionHumanRefusal.Bound.above =
    AutoMovieMotionHumanRefusal.Bound.above;
  positive("drag", drag, 0, "m²");
  if (canopy !== undefined) {
    positive("canopy.height", canopy.height, 0, "m");
    positive("canopy.drag", canopy.drag, 0, "m²");
    positive("canopy.inflation", canopy.inflation, 0, "s");
  }
  const target: IAutoMovieVector3 | undefined =
    land === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.prepareAt(context, { target: land })(start)
          .position;
  const ground: number = target?.y ?? 0;
  const drop: number = origin.y - ground;
  if (drop <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "land",
      value: ground,
      reason: `the landing height ${ground} m is at or above the exit at ${origin.y} m`,
      fix: "place the exit above the landing",
    });
  if (canopy !== undefined && canopy.height >= drop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "canopy.height",
      value: canopy.height,
      feasible: { kind: "range", minimum: 0, maximum: drop, open: "both", unit: "m" },
      reason: `the canopy opens at ${canopy.height} m above the landing, but the exit is only ${drop} m above it`,
      fix: "open the canopy below the exit",
    });

  const factor: number =
    AutoMovieEngineAir.DENSITY / (2 * context.body.massModel.mass);
  const k: number = factor * drag;
  const terminal: number = Math.sqrt(PREPARE_HUMAN_FALL_GRAVITY / k);
  const launch: IPrepareHumanFallState = {
    position: { ...origin },
    velocity: props.velocity === undefined ? PREPARE_HUMAN_FALL_ZERO : { ...props.velocity },
  };
  const descent: IPrepareHumanFallDescent = prepareHumanFallPrepareDescent(
    launch,
    k,
    drop - (canopy?.height ?? 0),
  );
  const open: number = descent.end;
  let end: number = open;
  let inflated: number | undefined;
  let at: IPrepareHumanFallDescent["at"] = descent.at;
  if (canopy !== undefined) {
    const opening: IPrepareHumanFallState = descent.at(open);
    const openK: number = factor * canopy.drag;
    // Schulte and Moore, NASA CPAS (2011), eq. 2: interpolate drag area over the
    // fill time as a power of elapsed fraction. Use one stage with exponent
    // one and no overinflation. RocketPy 9bd6ad3 supplies the height trigger
    // and Cd A interface, but applies its full drag after a delay.
    // https://ntrs.nasa.gov/citations/20110011157
    const fillEnd: number = Math.min(
      canopy.inflation,
      prepareHumanFallCrossingLimit(
        opening,
        Math.min(k, openK),
        Math.max(k, openK),
        canopy.height,
      ),
    );
    const fill: IPrepareHumanFallDescent["at"] =
      k === openK && opening.velocity.x === 0 && opening.velocity.z === 0
        ? prepareVertical(opening, k, canopy.height).at
        : prepareDragInterval(
            opening,
            fillEnd,
            (t: number): number => k + (openK - k) * (t / canopy.inflation),
          );
    const full: IPrepareHumanFallState = fill(fillEnd);
    if (fillEnd < canopy.inflation || full.position.y <= ground)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "canopy.height",
        value: canopy.height,
        reason: `the drop from ${canopy.height} m reaches the landing before the canopy finishes inflating in ${canopy.inflation} s`,
        fix: "open higher or shorten the inflation time",
      });
    const until: number = open + fillEnd;
    const under: IPrepareHumanFallDescent = prepareHumanFallPrepareDescent(
      full,
      openK,
      full.position.y - ground,
    );
    inflated = until;
    end = until + under.end;
    at = (t: number): IPrepareHumanFallState => {
      if (t < open) return descent.at(t);
      return t < until ? fill(t - open) : under.at(t - until);
    };
  }

  const arrived: IPrepareHumanFallState = at(end);
  if (target !== undefined) {
    const miss: number = AutoMovieEngineVector3.distance(
      arrived.position,
      target,
    );
    if (miss > AutoMovieEngineFilmTolerance.SITE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "land",
        value: miss,
        reason: `the descent misses the landing target by ${miss.toFixed(3)} m`,
        fix: "put the landing on the descent path or change the exit velocity",
      });
  }
  return {
    measure: {
      success: true,
      open,
      land: end,
      terminal,
      speed: AutoMovieEngineVector3.length(arrived.velocity),
    },
    ...(inflated === undefined ? {} : { inflated }),
    at,
  };
}
