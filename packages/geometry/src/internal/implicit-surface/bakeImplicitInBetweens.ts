import type { IBatchMap } from "./IBatchMap";
import type { IImplicitInBetweenSample } from "./IImplicitInBetweenSample";
import type { IImplicitInBetweenSpec } from "./IImplicitInBetweenSpec";
import type { IImplicitInBetweenWaveRequest } from "./IImplicitInBetweenWaveRequest";
import { bakeImplicitInBetweensBatch } from "./bakeImplicitInBetweensBatch";

/**
 * Choose the in-between angles of a pose-driven sparse displacement so that
 * linear interpolation between neighbouring samples stays within `tolerance`
 * of the displacement at every angle that is read between them.
 *
 * Own: starting from both ends, an interval is accepted when the displacement
 * at its quarter points and midpoint differs from the linear interpolation of
 * its ends by at most `tolerance` at every vertex, a missing vertex counting
 * as zero; otherwise its midpoint is kept and both halves are checked, their
 * midpoints being the interval's quarter points. Checking three interior
 * points instead of the midpoint alone catches a displacement that bends
 * twice within an interval, as contact's onset does. Splitting stops at
 * `limit` kept samples, and `missed` then states the error that a span keeps at a
 * read angle or, by an estimate, where a vertex starts to move between two of them.
 * No reading proves the angles between the read ones. The caller proves them with the
 * greatest `speed` of a displacement: half of the way over the widest gap between read angles
 * is then added to every error, so the tolerance or `missed` holds at every angle.
 *
 * @param sample The displacement at an angle: the moved vertices in
 *   increasing order and their displacements `[x, y, z, ...]`.
 * @param batchMap Map each wave's angles to displacements in request order.
 *   Defaults to `Array.prototype.map`.
 * @returns The kept samples by increasing angle, both ends included.
 */
export function bakeImplicitInBetweens(input: IImplicitInBetweenSpec & {
  sample: (angle: number) => { vertices: Int32Array; shifts: Float64Array };
  batchMap?: IBatchMap;
}): IImplicitInBetweenSample[] {
  const batchMap: IBatchMap =
    input.batchMap ??
    (<T, U>(items: readonly T[], run: (item: T, index: number) => U): U[] =>
      items.map((item: T, index: number): U => run(item, index)));
  const result: IImplicitInBetweenSample[][] = bakeImplicitInBetweensBatch(
    [input],
    (
      requests: readonly IImplicitInBetweenWaveRequest[],
    ): { vertices: Int32Array; shifts: Float64Array }[] =>
      batchMap(
        requests,
        (
          request: IImplicitInBetweenWaveRequest,
        ): { vertices: Int32Array; shifts: Float64Array } => {
          // The next call may overwrite the same sparse workspace.
          const { vertices, shifts } = input.sample(request.angle);
          return { vertices: vertices.slice(), shifts: shifts.slice() };
        },
      ),
    true,
  );
  return result[0]!;
}
