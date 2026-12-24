import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsFlight } from "@automovie/physics";

import type { IMassState } from "./IMassState";
import type { ITimed } from "./ITimed";
import { massAt } from "./massAt";
import { readPose } from "./readPose";
import { stagingFinding } from "./stagingFinding";

/**
 * Tell how the mass of some bodies lies about the root of one of them over a time.
 *
 * Between two entries every number is taken as straight, so a piece is halved until its middle
 * is met. The centre counts with the tolerance of a place. The inertia and the momentum of the
 * parts count by the angle that their errors would turn the bodies over the whole time. Where no
 * halving meets it, the nearest shape counts and is told once.
 *
 * @param props.seconds Begin, bends and end of the time.
 */
export function shapeOver(props: {
  readonly timed: Pick<ITimed, "passes" | "staging">;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly body: number;
  readonly bodies: readonly number[];
  readonly seconds: readonly number[];
}): IAutoMovieStagingResult<readonly [IShape, ...IShape[]]> {
  const { timed, pieces, body, bodies, seconds } = props;
  const { passes, staging } = timed;
  const { distance, angle } = staging.staging.tolerance;
  const whole: number = seconds.at(-1)! - seconds[0]!;

  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IShape> => {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies,
      second,
      side,
    });
    if (!pose.success) return pose;
    const { root, velocity } = pose.value.bodies.find(
      (one) => one.body === body,
    )!;
    const inward = (one: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(root.rotation),
        one,
      );
    /** The bodies as one stiff thing that turns about the root, radians per second. */
    const turned = (
      turning: IAutoMovieVector3,
    ): IAutoMovieStagingResult<IMassState> =>
      massAt(
        passes,
        staging,
        {
          bodies: pose.value.bodies.map((one) => ({
            ...one,
            velocity: {
              linear: AutoMovieGeometryVector3.cross(
                turning,
                AutoMovieGeometryVector3.subtract(
                  one.root.position,
                  root.position,
                ),
              ),
              angular: AutoMovieGeometryVector3.scale(
                turning,
                AutoMovieGeometryMath.degrees(1),
              ),
            },
            rates: new Float64Array(one.values.length),
          })),
        },
        bodies,
      );
    const now: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      bodies,
    );
    if (!now.success) return now;
    const stiff: IAutoMovieStagingResult<IMassState> = turned(
      AutoMovieGeometryVector3.scale(
        velocity!.angular,
        AutoMovieGeometryMath.radians(1),
      ),
    );
    if (!stiff.success) return stiff;
    const columns: IAutoMovieVector3[] = [];
    for (
      const axis of
      [
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
      ]
    ) {
      const one: IAutoMovieStagingResult<IMassState> = turned(
        AutoMovieGeometryQuaternion.rotateVector(root.rotation, axis),
      );
      if (!one.success) return one;
      columns.push(inward(one.value.turning));
    }
    const [x, y, z] = columns as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
    return {
      success: true,
      value: {
        second,
        centre: inward(
          AutoMovieGeometryVector3.subtract(now.value.centre, root.position),
        ),
        inertia: Float64Array.of(x.x, y.y, z.z, y.z, z.x, x.y),
        inner: inward(
          AutoMovieGeometryVector3.subtract(
            now.value.turning,
            stiff.value.turning,
          ),
        ),
      },
    };
  };

  const first: IAutoMovieStagingResult<IShape> = read(seconds[0]!, "right");
  if (!first.success) return first;
  const shapes: [IShape, ...IShape[]] = [first.value];
  // What keeps its shape is one entry, and its flight is then a formula.
  if (isFirm(pieces, body, bodies, seconds[0]!, seconds.at(-1)!))
    return { success: true, value: [{ ...first.value, inner: { x: 0, y: 0, z: 0 } }] };
  let unmet: number = 0;
  const lay = (
    from: IShape,
    to: IShape,
    depth: number,
  ): IAutoMovieStagingResult<null> => {
    const middle: IAutoMovieStagingResult<IShape> = read(
      (from.second + to.second) / 2,
      "right",
    );
    if (!middle.success) return middle;
    const between = (name: "centre" | "inner"): number =>
      AutoMovieGeometryVector3.distance(
        AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.add(from[name], to[name]),
          1 / 2,
        ),
        middle.value[name],
      );
    const { inertia } = middle.value;
    const greatest: number = Math.max(inertia[0]!, inertia[1]!, inertia[2]!);
    const away: number = Math.max(
      ...inertia.map((one, k) => Math.abs((from.inertia[k]! + to.inertia[k]!) / 2 - one)),
    );
    const near: number = AutoMovieGeometryMath.radians(angle);
    const isMet: boolean = between("centre") <= distance &&
      away <= near * greatest &&
      between("inner") * whole <= near * greatest;
    if (isMet || depth === HALVINGS || unmet === UNMET) {
      if (!isMet && unmet < UNMET && ++unmet === 1)
        passes.tell(
          stagingFinding({
            kind: "undecided",
            segments: ["bodies", body],
            value: middle.value.second,
            expected: "A change of shape without a jump",
            reason: `The shape of ${staging.bodies[body]!.id} in the air could not be followed near ${middle.value.second} s. The nearest one counts.`,
            fix: "Give the movement of its joints there more time.",
          }),
        );
      shapes.push(to);
      return { success: true, value: null };
    }
    const before: IAutoMovieStagingResult<null> = lay(
      from,
      middle.value,
      depth + 1,
    );
    return before.success ? lay(middle.value, to, depth + 1) : before;
  };
  for (const second of seconds.slice(1)) {
    const to: IAutoMovieStagingResult<IShape> = read(second, "left");
    if (!to.success) return to;
    const laid: IAutoMovieStagingResult<null> = lay(
      shapes.at(-1)!,
      to.value,
      0,
    );
    if (!laid.success) return laid;
  }
  return { success: true, value: shapes };
}

type IShape = AutoMoviePhysicsFlight.IShape;

/** Halvings of one piece after which no shape is found. */
const HALVINGS: number = 16;

/** Pieces whose shape is not near enough, after which every other one is taken as it is. */
const UNMET: number = 16;

/** Whether nothing moves inside of some bodies over a time, nor against the root of one of them. */
function isFirm(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  bodies: readonly number[],
  start: number,
  end: number,
): boolean {
  const rests = (curve: IAutoMovieStagedCurve | null): boolean =>
    curve === null ||
      curve.coefficients.every((value, at) => at % 4 === 0 || value === 0);
  return pieces
    .filter((one) => bodies.includes(one.body) && one.interval.start < end && start < one.interval.end)
    .every(
      (one) =>
        one.coordinates.every(rests) && (one.body === body || (one.holder !== -1 && rests(one.place) && rests(one.attitude))),
    );
}
