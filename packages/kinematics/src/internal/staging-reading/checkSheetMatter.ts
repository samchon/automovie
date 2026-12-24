import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigLooseSheet, IAutoMovieVector3 } from "@automovie/interface";

import type { IReadingRemedy } from "./IReadingRemedy";
import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";

/**
 * Test what a sheet states about its matter and its inside. Its triangles are known to be sound.
 *
 * Without a thread it is alike in all directions. Its shear modulus is then its modulus of
 * elasticity over `2 (1 + ν)`, with a contraction `ν` from 0 to one half, so the resistance to
 * shearing lies between a third and a half of that to stretching, and one is without bound
 * where the other is. Only a closed sheet has an inside, and the pressure there pushes to the
 * side from which its triangles run left around.
 */
export function checkSheetMatter(report: IReadingReport, segments: ReadingPath, { id, stretch, across, shear, thread, pressure, triangles, rest }: IAutoMovieRigLooseSheet): void {
  if (thread === undefined) checkEven();
  if (pressure === undefined || pressure === 0) return;
  const edges: Map<string, number> = new Map<string, number>();
  let volume: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const [a, b, c] = [triangles[first]!, triangles[first + 1]!, triangles[first + 2]!];
    for (const [from, to] of [[a, b], [b, c], [c, a]] as const) edges.set(`${from} ${to}`, (edges.get(`${from} ${to}`) ?? 0) + 1);
    volume += V.dot(pointAt(a), V.cross(pointAt(b), pointAt(c))) / 6;
  }
  const open: string | undefined = Array.from(edges.keys()).find((edge: string): boolean => {
    const [from, to] = edge.split(" ");
    return edges.get(edge) !== 1 || edges.get(`${to} ${from}`) !== 1;
  });
  if (open !== undefined)
    refuse("pressure", pressure, "No pressure, because the sheet is open", `The edge ${open.replace(" ", " to ")} of "${id}" does not lie between two triangles that run around alike, so nothing holds the pressure.`, "Close the sheet, or leave the pressure out.");
  else if (volume <= 0)
    refuse("pressure", pressure, "Triangles that run left around as seen from outside", `The triangles of "${id}" enclose a volume of ${volume} m³, so its pressure would push inwards.`, "Turn every triangle around.");

  function checkEven(): void {
    if (across !== undefined)
      refuse("across", across, `No "across", because no thread is stated`, `"${id}" is alike in all directions, so nothing tells which of them lies across.`, "State the direction of the thread of each triangle, or leave it out.");
    const [least, most] = stretch === null ? [Infinity, Infinity] : [stretch / 3, stretch / 2];
    const own: number = shear ?? Infinity;
    if (own < least * (1 - UNIT_TOLERANCE) || own > most * (1 + UNIT_TOLERANCE))
      refuse("shear", shear, stretch === null ? "null, as \"stretch\" is" : `A number from ${least} to ${most}, between a third and a half of "stretch"`, `"${id}" states no thread, so it is alike in all directions, and no such matter shears like this.`, "State the direction of the thread of each triangle, or another resistance to shearing.",
        { at: [...segments, "shear"], to: stretch === null ? null : own < least ? least : most });
  }

  function pointAt(point: number): IAutoMovieVector3 {
    return { x: rest[3 * point]!, y: rest[3 * point + 1]!, z: rest[3 * point + 2]! };
  }

  function refuse(field: string, value: number | null, expected: string, reason: string, fix: string, remedy?: IReadingRemedy): void {
    addFinding(report, { kind: "conflict", segments: [...segments, field], value, expected, reason, fix, ...(remedy === undefined ? {} : { remedy }) });
  }
}
