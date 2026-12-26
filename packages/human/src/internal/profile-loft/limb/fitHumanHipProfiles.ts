import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { sliceHumanSkin } from "./sliceHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";

type Rows = readonly (readonly AutoMovieVector3Tuple[])[];

interface IThigh {
  readonly rows: AutoMovieVector3Tuple[][];
  readonly joints: readonly AutoMovieVector3Tuple[];
}

/**
 * Fit the outer thigh profiles before lofting. The widest part of a thigh can
 * lie below both the buttock station and the point farthest back. A translation
 * would also move the inner thigh and close the gap between the two legs.
 *
 * @param trunk Both halves of the trunk in the person's frame.
 * @param thighs Independent profiles with each femur drawn as a left one.
 * @param furrow Lower limit of the hip breadth measurement, in millimetres.
 * @param station Already fitted level of the buttock swelling.
 * @param top Upper limit of the hip survey.
 */
export function fitHumanHipProfiles(
  trunk: Rows, thighs: readonly IThigh[], furrow: number, station: number, top: number,
  { hipBreadth, hipCircumference }: Pick<IAutoMovieHumanBodyMeasures, "hipBreadth" | "hipCircumference">,
): void {
  if (furrow >= station) return;
  // The furthest point of a linear profile lies at a vertex or a boundary.
  let back: number = Infinity;
  let seat: number = station;
  for (const rows of [trunk, ...thighs.map(({ rows }) => rows)])
    for (const row of rows)
      for (const [, y, z] of row)
        if (y >= furrow && y <= top && z < back) {
          back = z;
          seat = y;
        }
  const half: number = hipBreadth / 2;
  const band: { row: AutoMovieVector3Tuple[]; column: number; radius: number; taper: number }[] = [];
  let breadthShare: number = 0;
  for (const { rows, joints: [hip, knee] } of thighs) {
    if (hip![1] <= knee![1]) continue;
    const slope: number = (hip![0] - knee![0]) / (hip![1] - knee![1]);
    const middle: number = (hip![1] + knee![1]) / 2;
    const upper: number = seat < station ? Math.max(hip![1], seat) : hip![1];
    for (let i: number = 1; i < rows.length; ++i) {
      const row = rows[i]!;
      const above = rows[i - 1]!;
      for (let column: number = 0; column < row.length; ++column) {
        const [x, y] = row[column]!;
        // Keep both endpoints of each edge that carries the station tape.
        if (y <= middle || y >= station || above[column]![1] >= station) continue;
        const axis: number = knee![0] + (y - knee![1]) * slope;
        if (x <= axis || axis >= half) continue;
        const radius: number = x - axis;
        const taper: number = y < furrow ? U.smoothstepBetween(middle, furrow, y)
          : y > upper ? U.smoothstepBetween(station, upper, y) : 1;
        if (x > half && above[column]![1] >= furrow)
          breadthShare = Math.max(breadthShare, (x - half) / radius);
        band.push({ row, column, radius, taper });
      }
    }
  }
  let share: number = breadthShare;
  if (seat < station) {
    // Moving the lateral support leaves the back and the depth unchanged.
    // On the cut, each point moves linearly with the same share of its radius.
    const fixed = sliceHumanSkin(seat, [trunk], []);
    const sides = thighs.map(({ rows, joints: [hip, knee] }) => {
      const axis: number = hip![1] > knee![1]
        ? knee![0] + (hip![0] - knee![0]) * (seat - knee![1]) / (hip![1] - knee![1])
        : Infinity;
      return sliceHumanSkin(seat, [rows], []).map(([x, z]) => ({ x, z, radius: Math.max(0, x - axis) }));
    });
    const error = (amount: number): number => {
      const points = fixed.slice();
      for (const { x, z, radius } of sides[0]!) points.push([x - amount * radius, z]);
      for (const { x, z, radius } of sides.at(-1)!) points.push([amount * radius - x, z]);
      return tapeHumanPoints(points) - hipCircumference;
    };
    let gap: number = error(share);
    // A lateral displacement on both sides shortens the two bridges of the tape.
    let rate: number = 2 * hipBreadth;
    for (let i: number = 0; i < 8 && gap > 0.05; ++i) {
      const next: number = share + gap / rate;
      if (next >= 1 || next <= share) break;
      const after: number = error(next);
      if (after >= gap) break;
      rate = (gap - after) / (next - share);
      gap = after;
      share = next;
    }
  }
  if (share === 0) return;
  for (const { row, column, radius, taper } of band) {
    const [x, y, z] = row[column]!;
    row[column] = [x - radius * taper * share, y, z];
  }
}
