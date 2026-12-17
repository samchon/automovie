import type {
  IAutoMovieAngleRange,
  IAutoMovieMotionInterval,
  IAutoMovieMotionTravelRate,
} from "@automovie/interface";

import type { IMovementRoot } from "../IMovementRoot";
import type { MovementResult } from "../MovementResult";
import { refuseMovement } from "../refuseMovement";
import type { IMovementTravel } from "./IMovementTravel";
import { prepareMovementReach } from "./prepareMovementReach";
import type { IMovementRig } from "./prepareMovementRig";

/** Degrees a second of one unit of rate. */
const UNITS: Readonly<Record<IAutoMovieMotionTravelRate["unit"], number>> = {
  rpm: 6,
  "rad/s": 180 / Math.PI,
};

/** One stretch between two rates. */
interface ISegment {
  readonly start: number;

  /** Seconds the rate takes to change; none for a step that has none to make. */
  readonly seconds: number;

  /** Degrees per second where it begins. */
  readonly from: number;

  /** Degrees per second where the change ends. */
  readonly to: number;

  /** Degrees turned before it. */
  readonly turned: number;
}

/**
 * Turn a shaft at keyed rates.
 *
 * The turn is the rate's own integral. A change over stated seconds eases by
 * `Math::smoothstep` (Godot 7c97c297793c, `core/math/math_funcs.h`), as
 * `AutoMovieCoreEnvelope` reads it, and a change between two keys is a constant
 * angular acceleration.
 *
 * @param travel The shaft and its rates.
 * @param path Where the movement declares it.
 * @param rig The moved entity's joints.
 * @param root The root's motion, for rates asked by its flight legs.
 * @param span The seconds it turns in; it holds outside.
 * @returns The turn, or the finding of the shaft or of a key out of order.
 */
export function prepareRateTravel(
  travel: IAutoMovieMotionTravelRate,
  path: string,
  rig: IMovementRig,
  root: IMovementRoot,
  span: IAutoMovieMotionInterval,
): MovementResult<IMovementTravel> {
  const sign = rig.sign(travel.link, travel.axis, `${path}.link`);
  if (!sign.success) return sign;
  const unit: number = UNITS[travel.unit] * sign.value;
  const { keys, change }: IAutoMovieMotionTravelRate = travel;
  const times: number[] = [];
  for (const [i, { at }] of keys.entries()) {
    const time: number | undefined =
      at === "start"
        ? span.start
        : "time" in at
          ? at.time
          : root.legs?.[at.leg]?.start;
    if (time === undefined || (i > 0 && !(time >= times[i - 1]!)))
      return refuseMovement(
        {
          kind: "temporal",
          path: `${path}.keys[${i}].at`,
          value: at,
          ...(time === undefined
            ? {}
            : {
                feasible: {
                  kind: "range" as const,
                  minimum: times[i - 1]!,
                  maximum: null,
                  unit: "s",
                },
              }),
          expected:
            time === undefined ? "a leg of the course" : "a second no earlier than the key before",
          reason:
            time === undefined
              ? "The course has no such flight leg."
              : "The rates are out of film order.",
          fix: "Key each rate at a later second or at a leg of the course.",
          location: rig.location,
        },
        null,
      );
    times.push(time);
  }

  const segments: ISegment[] = [];
  for (const [i, { rate }] of keys.entries()) {
    const start: number = times[i]!;
    const last: ISegment | undefined = segments[i - 1];
    const from: number =
      change === undefined || last === undefined ? rate * unit : speed(last, start);
    segments.push({
      start,
      seconds: change ?? (times[i + 1] ?? start) - start,
      from,
      to: change === undefined ? (keys[i + 1]?.rate ?? rate) * unit : rate * unit,
      turned: last === undefined ? 0 : last.turned + turn(last, start),
    });
  }
  const value = (t: number): number => {
    const within: number = Math.max(span.start, Math.min(t, span.end));
    let i: number = segments.length - 1;
    while (i > 0 && segments[i]!.start > within) --i;
    const segment: ISegment = segments[i]!;
    return segment.turned + turn(segment, within);
  };
  const opening: number = value(span.start);
  const at = (t: number): number => value(t) - opening;
  const rates: number[] = segments.flatMap(({ from, to }): number[] => [from, to]);
  const least: number = Math.min(...rates);
  const greatest: number = Math.max(...rates);
  return {
    success: true,
    value: {
      span,
      moves: [
        {
          link: travel.link,
          path,
          start: span.start,
          end: span.end,
          settled: span.end,
          breaks: segments
            .flatMap(({ start, seconds }): number[] => [start, start + seconds])
            .filter((t): boolean => t > span.start && t < span.end),
          at,
          reach: (from: number, to: number): IAutoMovieAngleRange => {
            const first: number = Math.max(span.start, Math.min(from, span.end));
            const last: number = Math.max(span.start, Math.min(to, span.end));
            // Rates of one sign turn the shaft one way. Others bound its turn.
            return least >= 0 || greatest <= 0 || first === last
              ? prepareMovementReach.hull([at(first), at(last)])
              : {
                  min: at(first) + least * (last - first),
                  max: at(first) + greatest * (last - first),
                };
          },
        },
      ],
    },
  };

  /** Degrees a segment has turned by a second; its first rate holds before it. */
  function turn({ start, seconds, from, to }: ISegment, t: number): number {
    const passed: number = t - start;
    if (passed <= 0) return from * passed;
    const changing: number = Math.min(passed, seconds);
    const u: number = seconds > 0 ? changing / seconds : 0;
    const blend: number =
      change === undefined ? u ** 2 / 2 : u ** 3 - u ** 4 / 2;
    return (
      from * changing +
      (to - from) * seconds * blend +
      (to === 0 ? 0 : to * Math.max(0, passed - seconds))
    );
  }

  /** Degrees per second at a second within a segment. */
  function speed({ start, seconds, from, to }: ISegment, t: number): number {
    const u: number = seconds > 0 ? Math.max(0, Math.min((t - start) / seconds, 1)) : 1;
    return from + (to - from) * u ** 2 * (3 - 2 * u);
  }
}
