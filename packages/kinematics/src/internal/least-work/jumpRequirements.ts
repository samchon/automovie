import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IRigRequirement } from "./IRigRequirement";
import { coordinateName } from "./coordinateName";
import { coordinateTolerance } from "./coordinateTolerance";
import { jumpFaults } from "./jumpFaults";
import { limitOf } from "./limitOf";
import { looseCoordinates } from "./looseCoordinates";
import type { prepareJumpReasons } from "./prepareJumpReasons";

/**
 * Ask that the root and every coordinate of a body change their speed at once only where
 * something strikes, holds or lets go.
 *
 * No force does it anywhere else, and the balance reads each piece by itself, so it cannot see
 * it. The error of a rate that has none of its own is that of its value for each second, as
 * everywhere in this check. The root of what stands fixed is not asked, and neither is what a simulation
 * moves: a cord that comes taut or a joint that meets its stop changes its speed at once by its own law.
 *
 * @param struck The bodies that hang together with this one, by `joinBodies`.
 * @param reasons The bodies whose speed may change at once at a second, by `prepareJumpReasons`.
 */
export function jumpRequirements(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  body: number,
  interval: IAutoMovieMotionInterval,
  struck: readonly number[],
  reasons: ReturnType<typeof prepareJumpReasons>,
): IRigRequirement[] {
  const { id, rig, fixed } = staging.bodies[body]!;
  const { tolerance } = staging.staging;
  const swings: ReadonlySet<number> = looseCoordinates(staging.bodies[body]!);
  let lastLoose: AutoMovieKinematicsBaseChecking.IProps["loose"] | undefined;
  let looseIntervals: readonly IAutoMovieMotionInterval[] = [];
  const isFree = (
    loose: AutoMovieKinematicsBaseChecking.IProps["loose"],
    second: number,
  ): boolean => {
    if (loose === undefined || loose.length === 0) return false;
    if (loose !== lastLoose) {
      lastLoose = loose;
      const own: IAutoMovieMotionInterval[] = [];
      for (let i: number = 0; i < loose.length; ++i) {
        const entry = loose[i]!;
        if (entry.bodies.includes(body))
          own.push(schedule.phases[entry.phase]!.interval);
      }
      looseIntervals = own;
    }
    for (let i: number = 0; i < looseIntervals.length; ++i) {
      const { start, end }: IAutoMovieMotionInterval = looseIntervals[i]!;
      if (start <= second && second <= end) return true;
    }
    return false;
  };
  const ask = (
    part: string, reads: Omit<IAutoMovieResolvedPart.IUnknown, "body">, near: number, unit: AutoMovieStagingUnit, read: Parameters<typeof jumpFaults>[1]["read"],
  ): IRigRequirement => ({
    of: limitOf(id, part, "jump", 0, unit), statement: -1, bodies: [body], reads: [{ body, ...reads }], interval, anchors: [], struck,
    test: ({ props, pieces }, asked, kept): IFaults =>
      jumpFaults(pieces(), { read, held: reads.root, tolerance: near, unit, near: tolerance.time }, asked, (
        second: number,
      ): boolean => (reads.root && isFree(props.loose, second)) || reasons(second, props.blows).has(body), kept),
  });
  const root: Omit<IAutoMovieResolvedPart.IUnknown, "body"> = {
    root: true,
    coordinates: new Int32Array(0),
  };
  const name: string = rig.links[0]!.id;
  return [
    ...(fixed ? [] : [
      ask(name, root, tolerance.distance, "m/s", ({ place }) => place),
      ask(name, root, tolerance.angle, "deg/s", ({ attitude }) => attitude),
    ]),
    ...rig.coordinates.flatMap((
      { unit },
      number: number,
    ): readonly IRigRequirement[] =>
      swings.has(number) ? [] : [ask(
        coordinateName(rig, number), { root: false, coordinates: Int32Array.of(number) }, coordinateTolerance(rig, number, tolerance),
        `${unit}/s` as AutoMovieStagingUnit, ({ coordinates, still }) => (coordinates[number] ?? still[number])!,
      )]),
  ];
}
