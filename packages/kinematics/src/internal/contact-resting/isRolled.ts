import type { ITimed } from "../leg-solving/ITimed";

/**
 * Whether rolling moves a coordinate at a second, so that no pose finds it.
 *
 * Where the first touch begins nothing has rolled yet, and where a statement takes the coordinate
 * over that one counts. So both borders are free, but for the last second of the body.
 */
export function isRolled(
  { staging, schedule, rolling }: Pick<ITimed, "staging" | "schedule" | "rolling">,
  body: number,
  coordinate: number,
  second: number,
): boolean {
  const last: number = schedule.seconds[staging.bodies[body]!.to]!;
  // A free turn coasts after release, but a target may take it over there.
  return rolling.layers.some((layer) =>
    layer.body === body && layer.leads.some(({ interval, coordinates }) =>
      interval.start <= second && second <= interval.end && coordinates.includes(coordinate),
    ),
  ) && rolling.written.some(
    ({ body: other, coordinate: moved, interval: { start, end } }) =>
      other === body && moved === coordinate && start < second && (second < end || (second === end && end === last)),
  );
}
