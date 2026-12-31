import type { IAutoMovieResolvedStaging } from "@automovie/interface";

/**
 * Whether two stagings differ in nothing that a look at a movement reads beside the movement.
 *
 * Their parts are told apart by which one they are, since whoever changes one makes a new one.
 */
export function isSameStage(
  one: IAutoMovieResolvedStaging,
  other: IAutoMovieResolvedStaging,
): boolean {
  return one === other || (
    one.staging === other.staging &&
    one.statements === other.statements &&
    one.moments === other.moments &&
    one.bodies.length === other.bodies.length &&
    one.bodies.every((body, number) => {
      const { fixed, fittings, from, id, layers, rig, simulates, settles, start, to } = other.bodies[number]!;
      return body.rig === rig && body.id === id && body.fixed === fixed && body.from === from &&
        body.simulates === simulates && body.fittings === fittings && body.settles === settles &&
        body.to === to && body.start === start && body.layers === layers;
    })
  );
}
