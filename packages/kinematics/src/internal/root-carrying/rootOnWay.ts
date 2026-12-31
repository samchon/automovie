import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFittedBefore } from "../curve-writing/IFittedBefore";
import type { IRootCurves } from "../curve-writing/IRootCurves";
import { boundFrameCurves } from "../curve-writing/boundFrameCurves";
import { cutCurve } from "../curve-writing/cutCurve";
import { moveCurve } from "../curve-writing/moveCurve";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { standCurve } from "../curve-writing/standCurve";
import type { IMoving } from "../frame-moving/IMoving";
import { carryMotion } from "../frame-moving/carryMotion";
import { frameMotion } from "../frame-moving/frameMotion";
import { isStanding } from "../frame-moving/isStanding";
import { standingFrame } from "../frame-moving/standingFrame";
import { shiftRates } from "../least-work/shiftRates";
import type { ITimed } from "../leg-solving/ITimed";
import type { RateBound } from "../mass-movement/RateBound";
import type { IPlayedWay } from "../way-playing/IPlayedWay";
import type { ILaidRoot } from "./ILaidRoot";
import type { IRootSection } from "./IRootSection";
import { fitRoot } from "./fitRoot";

const STILL: IMoving["velocity"] = {
  linear: { x: 0, y: 0, z: 0 },
  angular: { x: 0, y: 0, z: 0 },
};

/**
 * Give a root its curves while a way leads it or another frame of its link.
 *
 * A way that rests in the axes of the bearer stays its own cubic there. One that is stated on
 * something else that moves is fitted. A way without an attitude leaves the root turned on
 * its bearer as it was.
 *
 * @param props.holder The link that bears the root, or a frame of the world.
 * @param props.bearer Where that link is at the begin.
 * @param props.turned How the root is turned in the axes of its bearer at the begin.
 * @param props.sections What gives each root its place, with the bases.
 * @param props.done The finished movement of the bodies before this one.
 * @param props.before What was written for another movement of these bodies.
 */
export function rootOnWay(props: {
  readonly timed: ITimed;
  readonly sections: readonly IRootSection[];
  readonly body: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly way: IPlayedWay;
  readonly holder: IAutoMovieResolvedFrameFixed;
  readonly bearer: IAutoMovieRigidTransform;
  readonly turned: IAutoMovieQuaternion;
  readonly done: readonly IAutoMovieResolvedPieces[];
  readonly before?: IFittedBefore<IRootCurves>;
}): IAutoMovieStagingResult<ILaidRoot> {
  const { interval, way, turned } = props;
  const frame: IAutoMovieResolvedFrame = way.way.frame;
  const resolved: IAutoMovieStagingResult<IAutoMovieRigidTransform> = resolveRootPoint(
    props,
    frame,
  );
  if (!resolved.success) return resolved;
  const point: IAutoMovieRigidTransform = resolved.value;
  const offset: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(
    point,
  );
  const { position: beside, rotation: twisted } = offset;
  const isRoot: boolean =
    Math.max(...[beside.x, beside.y, beside.z, twisted.x, twisted.y, twisted.z].map((
      number,
    ) => Math.abs(number))) ===
      0;

  const resting: IAutoMovieStagingResult<IAutoMovieRigidTransform | null> = restIn(
    props,
  );
  if (!resting.success) return resting;
  if (resting.value !== null && (way.attitude === null || isRoot)) {
    const within: IAutoMovieRigidTransform = resting.value;
    const write = (curve: IAutoMovieStagedCurve): IAutoMovieStagedCurve =>
      moveCurve(
        interval.end > interval.start
          ? cutCurve(curve, interval.start, interval.end)
          : curve,
        within,
      );
    if (way.attitude !== null)
      return { success: true, value: { place: write(way.place), attitude: write(way.attitude) } };
    const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      turned,
      point.position,
    );
    return {
      success: true,
      value: {
        place: moveCurve(write(way.place), {
          position: AutoMovieGeometryVector3.scale(arm, -1),
          rotation: AutoMovieGeometryQuaternion.identity(),
        }),
        attitude: standCurve(
          "attitude",
          [turned.x, turned.y, turned.z, turned.w],
          interval,
        ),
      },
    };
  }

  return fitRoot({
    ...props,
    within: way.way.in,
    stated: (part) => {
      const led: RateBound = boundFrameCurves(way.place, way.attitude, part);
      return led === null || led === "shorter" || way.attitude === null
        ? led
        : shiftRates(led, Float64Array.of(AutoMovieGeometryVector3.length(beside), 0, 0, 0, 0));
    },
    ...(way.attitude === null ? { arm: AutoMovieGeometryVector3.length(point.position) } : {}),
    bends: way.bends,
    terminal: [way.place, way.attitude].some((curve) =>
      curve?.terminal !== undefined && curve.times.at(-1) === interval.end),
    own: (second, side, bearer, within) => {
      const led: IMoving = carryMotion(
        within,
        readFrameCurves(way.place, way.attitude, second, side),
      );
      if (way.attitude !== null)
        return carryMotion(led, { at: offset, velocity: STILL });
      return carryMotion(
        {
          at: {
            position: led.at.position,
            rotation: AutoMovieGeometryQuaternion.multiply(
              bearer.at.rotation,
              turned,
            ),
          },
          velocity: {
            linear: led.velocity.linear,
            angular: bearer.velocity.angular,
          },
        },
        {
          at: {
            position: AutoMovieGeometryVector3.scale(point.position, -1),
            rotation: AutoMovieGeometryQuaternion.identity(),
          },
          velocity: STILL,
        },
      );
    },
  });
}

/** The frame of a way in the axes of the bearer, or `null` when one moves against the other. */
function restIn({
  timed,
  sections,
  interval,
  way,
  holder,
  bearer,
  done,
}: Parameters<typeof rootOnWay>[0]): IAutoMovieStagingResult<IAutoMovieRigidTransform | null> {
  const within: IAutoMovieResolvedFrame = way.way.in;
  if (
    within.type === "fixed" &&
    within.body === holder.body &&
    within.link === holder.link
  )
    return { success: true, value: within.transform };
  if (
    holder.link > 0 ||
    !isStanding(timed.staging, sections, holder.body, interval)
  )
    return { success: true, value: null };
  const standing: IAutoMovieStagingResult<IAutoMovieRigidTransform | null> = standingFrame(
    { timed, sections, frame: within, interval, pieces: done },
  );
  if (!standing.success || standing.value === null) return standing;
  return {
    success: true,
    value: AutoMovieGeometryRigidTransform.prepareCompose(AutoMovieGeometryRigidTransform.inverse(bearer))(
      standing.value,
    ),
  };
}

/**
 * Resolve the constant transform of a rigid root way frame in link 0's local axes.
 *
 * A `carried` frame `to * inverse(from) * carried` with frozen `carried` and `from` rides rigidly
 * with `to` at offset `toPoint * inverse(from.at) * carried.at`.
 */
function resolveRootPoint(
  props: Pick<Parameters<typeof rootOnWay>[0], "timed" | "interval" | "holder" | "done">,
  frame: IAutoMovieResolvedFrame,
): IAutoMovieStagingResult<IAutoMovieRigidTransform> {
  if (frame.type === "fixed") return { success: true, value: frame.transform };
  if (frame.type !== "derived")
    return { success: true, value: props.holder.transform };
  if (frame.rule.type === "offset") {
    const base: IAutoMovieStagingResult<IAutoMovieRigidTransform> = resolveRootPoint(
      props,
      frame.of[0]!,
    );
    if (!base.success) return base;
    const { by, shift } = frame.rule;
    const local: IAutoMovieRigidTransform = {
      position: AutoMovieGeometryVector3.add(by.position, {
        x: shift?.x ?? 0,
        y: shift?.y ?? 0,
        z: shift?.z ?? 0,
      }),
      rotation: by.rotation,
    };
    return {
      success: true,
      value: AutoMovieGeometryRigidTransform.prepareCompose(base.value)(local),
    };
  }
  if (frame.rule.type === "carried") {
    const to: IAutoMovieStagingResult<IAutoMovieRigidTransform> = resolveRootPoint(
      props,
      frame.of[2]!,
    );
    if (!to.success) return to;
    const ends: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      props.timed,
      props.done,
      [frame.of[0]!, frame.of[1]!],
      props.interval.start,
      "right",
    );
    if (!ends.success) return ends;
    const [carried, from] = ends.value as readonly [IMoving, IMoving];
    const relative: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareCompose(
      AutoMovieGeometryRigidTransform.inverse(from.at),
    )(carried.at);
    return {
      success: true,
      value: AutoMovieGeometryRigidTransform.prepareCompose(to.value)(relative),
    };
  }
  return { success: true, value: props.holder.transform };
}
