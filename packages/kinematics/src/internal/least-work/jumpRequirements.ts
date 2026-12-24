import type { AutoMovieStagingUnit, IAutoMovieMotionInterval, IAutoMovieResolvedPart, IAutoMovieResolvedPieces } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IRequirement } from "./IRequirement";
import { coordinateName } from "./coordinateName";
import { coordinateTolerance } from "./coordinateTolerance";
import { explainsJump } from "./explainsJump";
import { jumpFaults } from "./jumpFaults";
import { limitOf } from "./limitOf";

/**
 * Ask that the root and every coordinate of a body change their speed at once only where
 * something strikes, holds or lets go.
 *
 * No force does it anywhere else, and the balance reads each piece by itself, so it cannot see
 * it. The error of a rate that has none of its own is that of its value for each second, as
 * everywhere in this check. What stands fixed is not asked.
 */
export function jumpRequirements(
  props: AutoMovieKinematicsBaseChecking.IProps,
  body: number,
  interval: IAutoMovieMotionInterval,
): IRequirement[] {
  const { staging, pieces } = props;
  const { id, rig, fixed } = staging.bodies[body]!;
  if (fixed) return [];
  const { tolerance } = staging.staging;
  const own: readonly IAutoMovieResolvedPieces[] = pieces
    .filter((one: IAutoMovieResolvedPieces): boolean => one.body === body)
    .sort((a: IAutoMovieResolvedPieces, b: IAutoMovieResolvedPieces): number => a.interval.start - b.interval.start);
  const ask = (
    part: string, reads: Omit<IAutoMovieResolvedPart.IUnknown, "body">, near: number, unit: AutoMovieStagingUnit, read: Parameters<typeof jumpFaults>[1]["read"],
  ): IRequirement => ({
    of: limitOf(id, part, "jump", 0, unit), statement: -1, bodies: [body], reads: [{ body, ...reads }], interval, anchors: [],
    test: (asked: IAutoMovieMotionInterval): IFaults => ({
      missing: null,
      faults: jumpFaults(own, { read, held: reads.root, tolerance: near, unit, near: tolerance.time }, asked, (second: number): boolean => explainsJump(props, body, second)),
    }),
  });
  const root: Omit<IAutoMovieResolvedPart.IUnknown, "body"> = { root: true, coordinates: new Int32Array(0) };
  const name: string = rig.links[0]!.id;
  return [
    ask(name, root, tolerance.distance, "m/s", ({ place }) => place),
    ask(name, root, tolerance.angle, "deg/s", ({ attitude }) => attitude),
    ...rig.coordinates.map(({ unit }, number: number): IRequirement =>
      ask(
        coordinateName(rig, number), { root: false, coordinates: Int32Array.of(number) }, coordinateTolerance(rig, number, tolerance),
        `${unit}/s` as AutoMovieStagingUnit, ({ coordinates, still }) => (coordinates[number] ?? still[number])!,
      )),
  ];
}
