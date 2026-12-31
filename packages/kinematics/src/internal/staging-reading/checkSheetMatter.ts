import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigLooseSheet,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Test what a sheet states about its matter and its inside. Its triangles are known to be sound.
 *
 * Without a thread it is alike in all directions. Its shear modulus is then its modulus of
 * elasticity over `2 (1 + ν)`, with a contraction `ν` from 0 to one half, so the resistance to
 * shearing lies between a third and a half of that to stretching, and one is without bound
 * where the other is. Only a closed sheet has an inside, and the pressure there pushes to the
 * side from which its triangles run left around.
 */
export function checkSheetMatter(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  sheet: IAutoMovieRigLooseSheet,
): void {
  const { id, thread, pressure, triangles, rest } = sheet;
  if (thread === undefined) {
    checkEven([], sheet);
    sheet.panels?.forEach((panel, index: number): void => {
      if (
        panel.stretch === undefined && panel.across === undefined && panel.shear === undefined
      )
        return;
      checkEven(["panels", index], {
        stretch: panel.stretch === undefined ? sheet.stretch : panel.stretch,
        across: panel.across,
        shear: panel.shear === undefined ? sheet.shear : panel.shear,
      });
    });
  }
  if (pressure === undefined || pressure === 0) return;
  const stride: number = Math.max(1, Math.floor(rest.length / 3));
  const useNumericKey: boolean = stride <= 0x3ffffff;
  const edges: Map<number, number> | null = useNumericKey ? new Map<number, number>() : null;
  const fallback: Map<string, number> | null = useNumericKey ? null : new Map<string, number>();
  let volume: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const a: number = triangles[first]!;
    const b: number = triangles[first + 1]!;
    const c: number = triangles[first + 2]!;
    if (edges !== null) {
      const ab: number = a * stride + b;
      const bc: number = b * stride + c;
      const ca: number = c * stride + a;
      edges.set(ab, (edges.get(ab) ?? 0) + 1);
      edges.set(bc, (edges.get(bc) ?? 0) + 1);
      edges.set(ca, (edges.get(ca) ?? 0) + 1);
    } else {
      const ab: string = `${a} ${b}`;
      const bc: string = `${b} ${c}`;
      const ca: string = `${c} ${a}`;
      fallback!.set(ab, (fallback!.get(ab) ?? 0) + 1);
      fallback!.set(bc, (fallback!.get(bc) ?? 0) + 1);
      fallback!.set(ca, (fallback!.get(ca) ?? 0) + 1);
    }
    volume += AutoMovieGeometryVector3.dot(pointAt(a), AutoMovieGeometryVector3.cross(pointAt(b), pointAt(c))) / 6;
  }
  let open: string | undefined;
  if (edges !== null) {
    for (const [edge, count] of edges) {
      const from: number = Math.floor(edge / stride);
      const to: number = edge - from * stride;
      if (count !== 1 || edges.get(to * stride + from) !== 1) {
        open = `${from} ${to}`;
        break;
      }
    }
  } else {
    for (const [edge, count] of fallback!) {
      const [from, to] = edge.split(" ");
      if (count !== 1 || fallback!.get(`${to} ${from}`) !== 1) {
        open = edge;
        break;
      }
    }
  }
  if (open !== undefined)
    refuse(["pressure"], pressure, "No pressure, because the sheet is open", `The edge ${open.replace(" ", " to ")} of "${id}" does not lie between two triangles that run around alike, so nothing holds the pressure.`, "Close the sheet, or leave the pressure out.");
  else if (volume <= 0)
    refuse(["pressure"], pressure, "Triangles that run left around as seen from outside", `The triangles of "${id}" enclose a volume of ${volume} m³, so its pressure would push inwards.`, "Turn every triangle around.");

  function checkEven(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    { stretch, across, shear }: Pick<IAutoMovieRigLooseSheet, "stretch" | "across" | "shear">,
  ): void {
    if (across !== undefined)
      refuse([...place, "across"], across, `No "across", because no thread is stated`, `"${id}" is alike in all directions, so nothing tells which of them lies across.`, "State the direction of the thread of each triangle, or leave it out.");
    const [least, most] = stretch === null
      ? [Infinity, Infinity]
      : [stretch / 3, stretch / 2];
    const own: number = shear ?? Infinity;
    if (
      own < least * (1 -
      AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE) ||
      own > most * (1 +
      AutoMovieGeometryRigReadingOperations.UNIT_TOLERANCE)
    )
      refuse([...place, "shear"], shear, stretch === null ? 'null, as "stretch" is' : `A number from ${least} to ${most}, between a third and a half of "stretch"`, `"${id}" states no thread, so it is alike in all directions, and no such matter shears like this.`, "State the direction of the thread of each triangle, or another resistance to shearing.",
        { at: [...segments, ...place, "shear"], to: stretch === null ? null : own < least ? least : most });
  }

  function pointAt(point: number): IAutoMovieVector3 {
    return {
      x: rest[3 * point]!,
      y: rest[3 * point + 1]!,
      z: rest[3 * point + 2]!,
    };
  }

  function refuse(
    place: AutoMovieGeometryRigReadingOperations.ReadingPath,
    value: number | null,
    expected: string,
    reason: string,
    fix: string,
    remedy?: AutoMovieGeometryRigReadingOperations.IReadingRemedy,
  ): void {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "conflict",
      segments: [...segments, ...place],
      value,
      expected,
      reason,
      fix,
      ...(remedy === undefined ? {} : { remedy }),
    });
  }
}
