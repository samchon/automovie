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
import type { IRollHeading } from "./IRollHeading";
import type { IRollLook } from "./IRollLook";
import type { IRollSection } from "./IRollSection";
import type { IRollingLead } from "./IRollingLead";
import { REST_VELOCITY } from "./REST_VELOCITY";
import { ROLL_COORDINATES } from "./ROLL_COORDINATES";
import { placeCarried } from "./placeCarried";
import { placeFixed } from "./placeFixed";
import { reachOf } from "./reachOf";
import { shareTurn } from "./shareTurn";
import { sweptLink } from "./sweptLink";
import { tieFreedoms } from "./tieFreedoms";
import { touchRound } from "./touchRound";

type Vector = IAutoMovieVector3;

const NONE: Vector = { x: 0, y: 0, z: 0 };

/**
 * Prepare how one body has to move beside its own movement so that what rolls on it does not
 * slip.
 *
 * The state is the shift of its root, its turn as a quaternion, and what was added to each
 * coordinate. Each part is found by itself and in this order, and what a part does to a touch
 * counts for those behind it:
 *
 * 1. A round side whose turn is stated leads the root by its turn times its radius. What
 *    several lead goes with their mean, and turns by what they lack and by the wheels that
 *    cannot turn aside.
 * 2. What trails behind a lead turns as it is told, see {@link IRollHeading}.
 * 3. A round side turns by its way over its radius.
 *
 * All of it counts in the plane of touch as it lies at that second.
 *
 * @returns The body with a state as it stands then, or what is missing.
 */
export function prepareRollSection(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, leads, pivot, anchor, runs }: IRollSection,
  pieceIndex?: Parameters<typeof poseBody>[7],
): (
  second: number,
  side: AutoMovieCompilerSide,
  state: Float64Array,
) => IRollLook | string {
  const { rig } = staging.bodies[body]!;
  const { atan2, radians, shortestDegrees, degrees, sin } = AutoMovieGeometryMath;
  const { add, addScaled, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
  const radian: number = radians(1);
  const width: number = 6 + rig.coordinates.length;
  const open: readonly number[] = [
    ...new Set(leads.flatMap(({ coordinates }) => coordinates)),
  ];
  const freedoms = tieFreedoms.prepare(rig, open);
  const links: Int32Array = Int32Array.from(
    leads,
    ({ roller: { pair }, round }): number =>
      (round ? pair.round : pair.flat).link,
  );
  const wrap = (angle: number): number =>
    radians(shortestDegrees(degrees(angle)));

  // What each touch may do is the same over the whole stretch.
  const numbers: readonly number[] = leads.map((_, index: number) => index);
  const isSteered = ({
    roller,
    round,
    coordinates,
    shifts,
  }: IRollingLead): boolean =>
    round &&
    !shifts &&
    roller.steer >= 0 &&
    coordinates.includes(roller.steer);
  const isTumbling = ({ roller, round, turns }: IRollingLead): boolean =>
    turns && round && roller.tumbles;
  const heads: boolean = leads.some(
    (lead): boolean => lead.turns && lead.roller.heads && !isTumbling(lead),
  );
  const driving: readonly number[] = numbers.filter(
    (one: number): boolean => leads[one]!.shifts,
  );
  /** Those that cannot turn aside by themselves. */
  const fixed: readonly number[] = numbers.filter((one: number): boolean => {
    const lead: IRollingLead = leads[one]!;
    return (
      lead.roller.pair.surface.rolls !== null &&
      !isSteered(lead) &&
      !isTumbling(lead)
    );
  });
  const trailing: readonly number[] =
    driving.length > 0 || !heads
      ? []
      : fixed.filter((one: number): boolean => leads[one]!.turns);
  const tumbling: readonly number[] = numbers.filter((one: number): boolean =>
    isTumbling(leads[one]!),
  );
  const steered: readonly number[] = numbers.filter(
    (one: number): boolean =>
      isSteered(leads[one]!) &&
      leads.findIndex(
        (other): boolean =>
          isSteered(other) && other.roller.steer === leads[one]!.roller.steer,
      ) === one,
  );

  return (second, side, state) => {
    const seen: Map<number, IAutoMovieResolvedPose.IBody> = new Map();
    const place = (
      frame: IAutoMovieResolvedFrameFixed,
    ): IPlaceState | string =>
      placeFixed(staging, pieces, frame, second, side, seen, pieceIndex);
    const around: IPlaceState | string =
      anchor === null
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
      undefined,
      pieceIndex,
    );
    if (typeof own === "string") return own;
    const stated: IPlaceState = placeSeenFrom(around, {
      at: own.root,
      velocity: own.velocity!,
    });

    // The root is turned about the pivot of its own movement and shifted then.
    const [dx, dy, dz, qx, qy, qz, qw] = state;
    const turned: IAutoMovieQuaternion = normalize({
      x: qx!,
      y: qy!,
      z: qz!,
      w: qw!,
    });
    const lever: Vector = scale(rotateVector(stated.at.rotation, pivot), -1);
    const swings: Vector = cross(scale(stated.velocity.angular, radian), lever);
    const arm: Vector = rotateVector(turned, lever);
    const middle: Vector = add(subtract(stated.at.position, lever), {
      x: dx!,
      y: dy!,
      z: dz!,
    });
    const root: IPlaceState = {
      at: {
        position: add(middle, arm),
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
      (value: number, index: number): number =>
        value + state[ROLL_COORDINATES + index]!,
    );
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig,
      want: { velocities: true, derivatives: links },
      pose: {
        ...own,
        root: root.at,
        velocity: root.velocity,
        values,
        rates: own.rates!.map(
          (rate: number, index: number): number => runs.get(index) ?? rate,
        ),
      },
    });
    if (!swept.success) return swept.errors[0]!.reason;

    let reach: number = 0;
    const touches: ITouch[] = [];
    for (const [
      index,
      {
        roller: { pair, held },
        round: isRound,
      },
    ] of leads.entries()) {
      const carrier: IPlaceState = sweptLink(swept.value, links[index]!);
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
      const { rotation } = flat.at;
      const seenThere: IPlaceState = placeSeenFrom(flat, round);
      const touch: ReturnType<typeof touchRound> = touchRound(pair, seenThere);
      const leave = (one: Vector): Vector => rotateVector(rotation, one);
      const point: Vector = add(round.at.position, leave(touch.arm));
      const size: number = Math.max(
        length(subtract(point, carrier.at.position)),
        reachOf(pair),
      );
      reach = Math.max(reach, size + length(subtract(point, root.at.position)));
      const [x, z]: readonly [Vector, Vector] = touch.level;
      // The directions of the relation in the plane, less those that it leaves open.
      const axes: readonly Vector[] = [0, 1]
        .filter((direction: number): boolean => held[direction]!)
        .map((direction: number): Vector =>
          leave(
            add(
              scale(x, touch.along(x)[direction]!),
              scale(z, touch.along(z)[direction]!),
            ),
          ),
        );
      const up: Vector = leave(touch.up);
      const spins: Vector | null = touch.axis && leave(touch.axis);
      const flattened: Vector | null =
        spins && addScaled(spins, up, -dot(spins, up));
      touches.push({
        carrier,
        flat,
        point,
        up,
        level: [leave(x), leave(z)],
        axes,
        spins,
        across:
          flattened &&
          (length(flattened) > UPRIGHT
            ? scale(flattened, 1 / length(flattened))
            : null),
        sign: isRound ? 1 : -1,
        slips: axes.map((one: Vector): number =>
          dot(
            one,
            leave(
              add(
                seenThere.velocity.linear,
                cross(scale(seenThere.velocity.angular, radian), touch.arm),
              ),
            ),
          ),
        ),
      });
    }

    /** How a change of all coordinates moves the link that carries a touch, metres and radians. */
    const moved = (
      touch: number,
      way: Float64Array,
    ): { readonly linear: Vector; readonly angular: Vector } => {
      const change: Float64Array = swept.value.derivatives![touch]!;
      const read = (first: number): Vector => {
        const [x, y, z]: readonly number[] = [0, 1, 2].map((row: number) =>
          way.reduce(
            (sum: number, rate: number, coordinate: number): number =>
              rate === 0
                ? sum
                : sum + change[(first + row) * width + 6 + coordinate]! * rate,
            0,
          ),
        );
        return { x: x!, y: y!, z: z! };
      };
      return { linear: read(0), angular: scale(read(3), radian) };
    };
    /** What a speed of the body at a touch does there, along the directions that the relation holds. */
    const slipsBy = (touch: number, speed: Vector): readonly number[] => {
      const { axes, sign } = touches[touch]!;
      return axes.map((one: Vector): number => sign * dot(one, speed));
    };
    const byRoot = (touch: number, { shift, turn }: IRootMove): Vector =>
      add(shift, cross(turn, subtract(touches[touch]!.point, middle)));
    const byWay = (touch: number, way: Float64Array): Vector => {
      const { linear, angular } = moved(touch, way);
      const { carrier, point } = touches[touch]!;
      return add(linear, cross(angular, subtract(point, carrier.at.position)));
    };
    const mean = (all: readonly Vector[]): Vector =>
      scale(all.reduce(add), 1 / all.length);
    /** Direction of a vector along the plane of a touch, turned about its normal. */
    const angleOf = (touch: number, one: Vector): number => {
      const [x, z] = touches[touch]!.level;
      return atan2(-dot(one, z), dot(one, x));
    };
    const headingOf = (
      touch: number,
      forward: Vector,
      behind: Vector,
      velocity: Vector,
    ): Omit<IRollHeading, "coordinate" | "change"> => {
      const { up } = touches[touch]!;
      const reached: number = -dot(behind, forward);
      const [trail, ahead]: readonly [number, Vector] =
        reached < 0 ? [-reached, scale(forward, -1)] : [reached, forward];
      const along: Vector = addScaled(velocity, up, -dot(velocity, up));
      return {
        angle: angleOf(touch, ahead),
        way: angleOf(touch, along),
        speed: length(along),
        trail: trail <= leads[touch]!.roller.tolerance.distance ? 0 : trail,
      };
    };
    /** How fast a trailing direction turns at this second, without the part of a missing trail. */
    const turnOf = ({
      angle,
      way,
      speed,
      trail,
    }: Pick<IRollHeading, "angle" | "way" | "speed" | "trail">): number =>
      trail === 0 ? 0 : (-speed / trail) * sin(angle - way);

    // 1. The root behind the round sides that lead it.
    const normal: Vector = touches[driving[0] ?? trailing[0] ?? 0]?.up ?? NONE;
    let driven: IRootMove = { shift: NONE, turn: NONE };
    if (driving.length > 0) {
      const wanted: Vector = mean(
        driving.map((one: number): Vector => {
          const { axes, slips, sign } = touches[one]!;
          return axes.reduce(
            (sum: Vector, axis: Vector, index: number): Vector =>
              addScaled(sum, axis, -sign * slips[index]!),
            NONE,
          );
        }),
      );
      const centre: Vector = mean(
        driving.map((one: number): Vector => touches[one]!.point),
      );
      let rate: number = 0;
      if (heads) {
        const levers: number[] = [];
        const speeds: number[] = [];
        for (const one of new Set([...driving, ...fixed])) {
          const { axes, slips, point, across } = touches[one]!;
          const lacks: readonly number[] = slipsBy(one, wanted).map(
            (speed: number, index: number): number => speed + slips[index]!,
          );
          const swing: readonly number[] = slipsBy(
            one,
            cross(normal, subtract(point, centre)),
          );
          if (leads[one]!.shifts) {
            levers.push(...swing);
            speeds.push(...lacks);
          } else if (across !== null) {
            // A wheel that runs along free tells the body nothing but where it may not go.
            const sideways = (all: readonly number[]): number =>
              all.reduce(
                (sum: number, speed: number, index: number): number =>
                  sum + speed * dot(axes[index]!, across),
                0,
              );
            levers.push(sideways(swing));
            speeds.push(sideways(lacks));
          }
        }
        rate = shareTurn(levers, speeds, reach);
      }
      const turn: Vector = scale(normal, rate);
      driven = {
        shift: add(wanted, cross(turn, subtract(middle, centre))),
        turn,
      };
    }

    // 2. What trails, with the way of its lead.
    const headings: IRollHeading[] = [];
    /** How fast each direction turns already. */
    const yaws: number[] = [];
    if (trailing.length > 0) {
      const forwards: readonly Vector[] = trailing.flatMap(
        (one: number): Vector[] => {
          const { across, up } = touches[one]!;
          return across === null ? [] : [cross(up, across)];
        },
      );
      const forward: Vector = forwards.reduce(
        (sum: Vector, one: Vector): Vector =>
          addScaled(sum, one, dot(one, forwards[0]!) < 0 ? -1 : 1),
        NONE,
      );
      const first: number = trailing[0]!;
      const { flat } = touches[first]!;
      const { linear, angular } = placeSeenFrom(
        flat,
        placeCarried(root, {
          at: {
            position: pivot,
            rotation: AutoMovieGeometryQuaternion.identity(),
          },
          velocity: REST_VELOCITY,
        }),
      ).velocity;
      const leave = (one: Vector): Vector =>
        rotateVector(flat.at.rotation, one);
      headings.push({
        ...headingOf(
          first,
          length(forward) > UPRIGHT
            ? scale(forward, 1 / length(forward))
            : NONE,
          subtract(
            mean(trailing.map((one: number): Vector => touches[one]!.point)),
            middle,
          ),
          leave(linear),
        ),
        coordinate: -1,
        change: null,
      });
      yaws.push(radian * dot(leave(angular), normal));
      driven = {
        shift: NONE,
        turn: scale(normal, turnOf(headings[0]!) - yaws[0]!),
      };
    }

    const ways: Float64Array[] = [...freedoms(values)];
    for (const one of steered) {
      const { steer } = leads[one]!.roller;
      const { flat, point, up, across, spins } = touches[one]!;
      const chosen: number = ways.findIndex(
        (way: Float64Array): boolean => way[steer] !== 0,
      );
      const way: Float64Array =
        chosen < 0
          ? new Float64Array(rig.coordinates.length)
          : ways.splice(chosen, 1)[0]!.slice();
      const alone: Float64Array = new Float64Array(rig.coordinates.length);
      alone[steer] = 1;
      const axis: Vector = moved(one, alone).angular;
      const carrier: IPlaceState = sweptLink(
        swept.value,
        rig.coordinates[steer]!.link,
      );
      const { position } = carrier.at;
      const ground: Vector = addScaled(
        position,
        axis,
        dot(subtract(point, position), up) / dot(axis, up),
      );
      // The link of the axis with what leads the root, at the point where the axis meets the plane.
      const { velocity } = placeSeenFrom(flat, {
        at: { position: ground, rotation: carrier.at.rotation },
        velocity: {
          linear: add(
            add(
              carrier.velocity.linear,
              cross(
                scale(carrier.velocity.angular, radian),
                subtract(ground, position),
              ),
            ),
            add(driven.shift, cross(driven.turn, subtract(ground, middle))),
          ),
          angular: carrier.velocity.angular,
        },
      });
      const side: Vector = across ?? NONE;
      headings.push({
        ...headingOf(
          one,
          cross(up, side),
          subtract(point, ground),
          rotateVector(flat.at.rotation, velocity.linear),
        ),
        coordinate: steer,
        change: way,
      });
      yaws.push(
        radian * dot(rotateVector(flat.at.rotation, velocity.angular), up),
      );
      // Radians by which one unit of the way turns the axis of rolling along the plane.
      const turns: number =
        across === null || spins === null
          ? 0
          : dot(cross(moved(one, way).angular, spins), cross(up, side)) /
            dot(spins, side);
      way.forEach((rate: number, coordinate: number): void => {
        way[coordinate] = turns === 0 ? 0 : rate / turns;
      });
    }

    // 3. Everything, with the turns that the caller has found for what trails.
    const move = (turns: readonly number[]): Float64Array => {
      const rates: Float64Array = new Float64Array(state.length);
      const slips: number[][] = touches.map((one): number[] => [...one.slips]);
      const apply = (
        speedAt: (touch: number) => Vector,
        rate: number,
      ): void => {
        for (const one of numbers)
          slipsBy(one, speedAt(one)).forEach(
            (speed: number, index: number): void => {
              slips[one]![index]! += rate * speed;
            },
          );
      };
      const serve = (
        speedAt: (touch: number) => Vector,
        served: readonly number[],
      ): number =>
        shareTurn(
          served.flatMap((one: number) => slipsBy(one, speedAt(one))),
          served.flatMap((one: number) => slips[one]!),
          reach,
        );
      const { shift }: IRootMove = driven;
      let { turn }: IRootMove = driven;
      if (trailing.length > 0) turn = scale(normal, turns[0]! - yaws[0]!);
      apply((one: number): Vector => byRoot(one, { shift, turn }), 1);
      const base: number = headings.length - steered.length;
      steered.forEach((touch: number, index: number): void => {
        const { change } = headings[base + index]!;
        const rate: number =
          turns[base + index]! -
          yaws[base + index]! -
          dot(turn, touches[touch]!.up);
        apply((one: number): Vector => byWay(one, change!), rate);
        change!.forEach((each: number, coordinate: number): void => {
          rates[ROLL_COORDINATES + coordinate]! += rate * each;
        });
      });
      if (tumbling.length > 0) {
        const { level, spins } = touches[tumbling[0]!]!;
        for (const axis of spins === null ? level : [spins]) {
          const tips = (one: number): Vector =>
            byRoot(one, { shift: NONE, turn: axis });
          const rate: number = serve(tips, tumbling);
          turn = addScaled(turn, axis, rate);
          apply(tips, rate);
        }
      }
      for (const way of ways) {
        const spun = (one: number): Vector => byWay(one, way);
        const rate: number = serve(spun, numbers);
        apply(spun, rate);
        way.forEach((each: number, coordinate: number): void => {
          rates[ROLL_COORDINATES + coordinate]! += rate * each;
        });
      }
      for (const [coordinate, rate] of runs)
        rates[ROLL_COORDINATES + coordinate] = rate - own.rates![coordinate]!;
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
      return rates;
    };
    return {
      root: placeCarried(around, root).at,
      stated: stated.at,
      values: own.values,
      reach,
      headings: headings.map((one) => ({
        ...one,
        way: one.angle - wrap(one.angle - one.way),
      })),
      move,
    };
  };
}

/** Length of a unit axis along the plane below which it stands upright on it. */
const UPRIGHT: number = 1e-9;

/** How a root moves, metres and radians per second. It turns about the point that something else holds. */
interface IRootMove {
  readonly shift: Vector;
  readonly turn: Vector;
}

/** One touch of the body, in the axes of the anchor. */
interface ITouch {
  /** The link of the body that touches, and the lower side. */
  readonly carrier: IPlaceState;
  readonly flat: IPlaceState;

  /** Where both touch. */
  readonly point: Vector;

  /** Unit normal there, and the axes along the plane. */
  readonly up: Vector;
  readonly level: readonly [Vector, Vector];

  /** Unit directions along the plane that the relation holds. */
  readonly axes: readonly Vector[];

  /** Axis about which the round side rolls, and its unit direction along the plane. */
  readonly spins: Vector | null;
  readonly across: Vector | null;

  /** 1 where the body carries the round side, and -1 where it carries the other one. */
  readonly sign: 1 | -1;

  /** Speed of the round side over the other one along those directions, metres per second. */
  readonly slips: readonly number[];
}
