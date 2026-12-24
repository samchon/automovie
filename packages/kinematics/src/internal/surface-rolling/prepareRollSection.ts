import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlaceState } from "../least-work/IPlaceState";
import { placeSeenFrom } from "../least-work/placeSeenFrom";
import { poseBody } from "../least-work/poseBody";
import { readKnot } from "../least-work/readKnot";
import type { IRollSection } from "./IRollSection";
import type { IRolledBody } from "./IRolledBody";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { ROLL_COORDINATES } from "./ROLL_COORDINATES";
import { leastSlip } from "./leastSlip";
import { placeCarried } from "./placeCarried";
import { placeFixed } from "./placeFixed";
import { reachOf } from "./reachOf";
import { sweptLink } from "./sweptLink";
import { tieFreedoms } from "./tieFreedoms";
import { touchRound } from "./touchRound";

/** One way in which the body can move. */
interface IFreedom {
  /** Shift and turn of the root in the axes of the anchor, metres and radians. */
  readonly shift: IAutoMovieVector3;
  readonly turn: IAutoMovieVector3;

  /** Change of each coordinate, or `null` for none. */
  readonly way: Float64Array | null;
}

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Prepare how one body has to move beside its own movement so that what rolls on it slips as
 * little as it can.
 *
 * The state is the shift of its root, its turn as a quaternion, and what was added to each
 * coordinate. All touches are taken together: each asks that the round side's own point passes
 * the flat one with no speed along the directions that its relation holds, and each freedom that
 * nothing states helps with it. Over a surface that is not flat all of it counts in the plane of
 * touch as it lies at that second. So a wheel that is led turns by its way, a wheel that is turned
 * leads its axle, a trailer takes the heading that its wheels allow, and a wheel that trails
 * behind its axis swings in, all by one rule.
 *
 * @returns The rates of a state with the body as it stands then, or what is missing.
 */
export function prepareRollSection(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, leads, pivot, anchor, steers, runs }: IRollSection,
): (
  second: number,
  side: AutoMovieCompilerSide,
  state: Float64Array,
) => IRolledBody | string {
  const { rig } = staging.bodies[body]!;
  const { add, addScaled, cross, length, scale, subtract } = AutoMovieGeometryVector3;
  const { inverse, multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
  const [degree, radian]: readonly [number, number] = [
    AutoMovieGeometryMath.degrees(1),
    AutoMovieGeometryMath.radians(1),
  ];
  const width: number = 6 + rig.coordinates.length;
  const open: readonly number[] = [...new Set(leads.flatMap(({ coordinates }) => coordinates))].filter(
    (one: number): boolean => !steers.has(one),
  );
  const links: Int32Array = Int32Array.from(
    leads,
    ({ roller: { pair }, round }): number => (round ? pair.round : pair.flat).link,
  );

  return (second, side, state) => {
    const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    const place = (frame: IAutoMovieResolvedFrameFixed): IPlaceState | string => placeFixed(
      staging,
      pieces,
      frame,
      second,
      side,
      seen,
    );
    const around: IPlaceState | string = anchor === null
      ? {
          at: {
            position: NONE,
            rotation: AutoMovieGeometryQuaternion.identity(),
          },
          velocity: REST_VELOCITY,
        }
      : place(anchor);
    if (typeof around === "string") return around;
    const own: IAutoMovieResolvedPose.IBody | string = poseBody(
      staging,
      pieces,
      body,
      second,
      side,
      seen,
    );
    if (typeof own === "string") return own;
    const stated: IPlaceState = placeSeenFrom(around, {
      at: own.root,
      velocity: own.velocity!,
    });

    const added = {
      values: state.slice(ROLL_COORDINATES),
      rates: new Float64Array(rig.coordinates.length),
    };
    for (const [coordinate, curve] of steers) {
      const { value, rate } = readKnot(curve, second, side);
      added.values[coordinate]! += value[0]!;
      added.rates[coordinate]! += rate[0]!;
    }
    for (const [coordinate, rate] of runs)
      added.rates[coordinate]! +=
      rate - own.rates![coordinate]!;

    // The root is turned about the pivot of its own movement and shifted then.
    const [dx, dy, dz, qx, qy, qz, qw] = state;
    const turned: IAutoMovieQuaternion = normalize({
      x: qx!,
      y: qy!,
      z: qz!,
      w: qw!,
    });
    const lever: IAutoMovieVector3 = scale(
      rotateVector(stated.at.rotation, pivot),
      -1,
    );
    const spin: IAutoMovieVector3 = scale(stated.velocity.angular, radian);
    const swings: IAutoMovieVector3 = cross(spin, lever);
    const arm: IAutoMovieVector3 = rotateVector(turned, lever);
    const root: IPlaceState = {
      at: {
        position: add(
          add(subtract(stated.at.position, lever), { x: dx!, y: dy!, z: dz! }),
          arm,
        ),
        rotation: normalize(multiply(turned, stated.at.rotation)),
      },
      velocity: {
        linear: add(
          subtract(stated.velocity.linear, swings),
          rotateVector(turned, swings),
        ),
        angular: rotateVector(turned, stated.velocity.angular),
      },
    };
    const values: Float64Array = own.values.map(
      (value: number, index: number): number => value + added.values[index]!,
    );
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig,
      want: { velocities: true, derivatives: links },
      pose: {
        body,
        root: root.at,
        velocity: root.velocity,
        values,
        rates: own.rates!.map(
          (rate: number, index: number): number => rate + added.rates[index]!,
        ),
      },
    });
    if (!swept.success) return swept.errors[0]!.reason;

    const freedoms: IFreedom[] = [];
    const touches: { readonly slip: (
      freedom: IFreedom,
    ) => readonly [speeds: readonly number[], size: number]
    }[] = [];
    const passes: number[] = [];
    const rollings: IFreedom[] = [];
    let reach: number = 0;
    for (
      const [index, { roller: { pair, held, heads, tumbles }, round: isRound, shifts, turns }] of
      leads.entries()
    ) {
      const link: number = links[index]!;
      const carrier: IPlaceState = sweptLink(swept.value, link);
      const mine: IPlaceState = placeCarried(carrier, {
        at: (isRound ? pair.round : pair.flat).transform,
        velocity: REST_VELOCITY,
      });
      const far: IPlaceState | string = place(isRound ? pair.flat : pair.round);
      if (typeof far === "string") return far;
      const other: IPlaceState = placeSeenFrom(around, far);
      const [flat, round]: readonly [IPlaceState, IPlaceState] = isRound
        ? [other, mine]
        : [mine, other];
      const touch: ReturnType<typeof touchRound> = touchRound(
        pair,
        placeSeenFrom(flat, round),
      );
      const { rotation } = flat.at;
      const point: IAutoMovieVector3 = add(
        round.at.position,
        rotateVector(rotation, touch.arm),
      );
      passes.push(
        ...touch.passes.filter((_, direction: number): boolean => held[direction]!),
      );
      const size: number = Math.max(
        length(subtract(point, carrier.at.position)),
        reachOf(pair),
      );
      reach = Math.max(reach, size + length(subtract(point, root.at.position)));

      const change: Float64Array = swept.value.derivatives![index]!;
      touches.push({
        slip: ({ shift, turn, way }) => {
          const { x, y, z }: IAutoMovieVector3 = add(shift, cross(turn, arm));
          const freedom: readonly number[] = [x, y, z, turn.x * degree, turn.y * degree, turn.z * degree, ...(way ?? [])];
          const [a, b, c, d, e, f]: readonly number[] = [0, 1, 2, 3, 4, 5].map((
            row: number,
          ): number =>
            freedom.reduce((
              sum: number,
              rate: number,
              column: number,
            ): number => (rate === 0 ? sum : sum + change[row * width + column]! * rate), 0));
          const [linear, angular]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: a!, y: b!, z: c! }, scale({ x: d!, y: e!, z: f! }, radian)];
          const speed: IAutoMovieVector3 = add(linear, cross(angular, subtract(point, carrier.at.position)));
          // What moves the flat side forward moves the round one backward over it.
          const along = touch.along(scale(rotateVector(inverse(rotation), speed), isRound ? 1 : -1));
          return [along.filter((_, direction: number): boolean => held[direction]!), length(linear) + length(angular) * size];
        },
      });
      const axis = (one: IAutoMovieVector3): IAutoMovieVector3 => rotateVector(
        rotation,
        one,
      );
      if (shifts && !freedoms.some(({ shift }): boolean => shift !== NONE))
        freedoms.push(...touch.level.map((one): IFreedom => ({ shift: axis(one), turn: NONE, way: null })));
      if (
        turns &&
        heads &&
        !freedoms.some(({ turn }): boolean => turn !== NONE)
      )
        freedoms.push({ shift: NONE, turn: axis(touch.up), way: null });
      if (turns && isRound && tumbles)
        rollings.push(...(touch.axis === null ? touch.level : [touch.axis]).map((
          one,
        ): IFreedom => ({ shift: NONE, turn: axis(one), way: null })));
    }
    freedoms.push(
      ...rollings,
      ...tieFreedoms(rig, values, open).map((way): IFreedom => ({ shift: NONE, turn: NONE, way })),
    );

    const found: readonly number[] = leastSlip(
      freedoms.map((freedom) => {
        const slips = touches.map(({ slip }) => slip(freedom));
        return {
          speeds: slips.flatMap(([speeds]) => speeds),
          size: slips.reduce((sum: number, [, one]): number => sum + one, 0),
        };
      }),
      passes,
    );
    let [shift, turn]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      NONE,
      NONE,
    ];
    const rates: Float64Array = new Float64Array(state.length);
    freedoms.forEach((freedom: IFreedom, index: number): void => {
      const rate: number = found[index]!;
      shift = addScaled(shift, freedom.shift, rate);
      turn = addScaled(turn, freedom.turn, rate);
      freedom.way?.forEach((one: number, coordinate: number): void => {
        rates[ROLL_COORDINATES + coordinate]! += rate * one;
      });
    });
    const turning: IAutoMovieQuaternion = multiply(
      { ...scale(turn, 1 / 2), w: 0 },
      turned,
    );
    rates.set([
      shift.x,
      shift.y,
      shift.z,
      turning.x,
      turning.y,
      turning.z,
      turning.w,
    ]);
    for (const [coordinate, rate] of runs)
      rates[ROLL_COORDINATES +
      coordinate] =
      rate - own.rates![coordinate]!;
    // The rates of a steered coordinate and of one that runs on stand in the sum already.
    const more: Float64Array = added.rates.map(
      (rate: number, coordinate: number): number =>
        runs.has(coordinate)
          ? rate
          : rate + rates[ROLL_COORDINATES + coordinate]!,
    );
    return {
      rates,
      added: { values: added.values, rates: more },
      played: more.map(
        (rate: number, coordinate: number): number => rate + own.rates![coordinate]!,
      ),
      root: placeCarried(around, {
        at: root.at,
        velocity: {
          linear: add(add(root.velocity.linear, shift), cross(turn, arm)),
          angular: add(root.velocity.angular, scale(turn, degree)),
        },
      }),
      stated,
      reach,
    };
  };
}
