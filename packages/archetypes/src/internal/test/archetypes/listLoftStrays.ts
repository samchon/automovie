import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelDrawing, IAutoMoviePartUse, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { requireArchetypeFixture } from "./requireArchetypeFixture";
import { type IRow, type IStatedRow, rounding, strayRow } from "./strayRow";

type Loft = IAutoMovieModelDrawing.ILoft;
type Loop = Loft["loops"][number];
type Form = IAutoMovieModelDrawing["form"];

/** Compare the resolved loops of each active occurrence against its straight-sided sections. */
export function listLoftStrays(declaration: IAutoMoviePartUse): string[] {
  const { occurrences } = requireArchetypeFixture(AutoMovieGeometryModel.assemblePart({
    id: "loft", root: declaration, detail: "high",
  }));
  const findings: string[] = [];
  const checked = new Map<string, string | undefined>();
  for (const { path, drawingForm } of occurrences) {
    if (!drawingForm) continue;
    for (const { axis, loops, name } of loftsOf(drawingForm))
      for (const loop of loops) {
        // Copies may share the authored loop while drawing different sizes.
        const key = JSON.stringify([axis, loop]);
        if (!checked.has(key)) checked.set(key, checkLoop(axis, loop));
        const stray = checked.get(key);
        if (stray !== undefined) findings.push(`${path.join("/")} ${name}.${loop.name} ${stray}`);
      }
  }
  return findings;
}

function checkLoop(axis: Loft["axis"], loop: Loop): string | undefined {
  const rows = (sections: Loop["sections"]): IRow[] => {
    const mesh = requireArchetypeFixture(AutoMovieGeometryModel.drawForm({
      type: "loft", name: "probe", axis, loops: [{ name: loop.name, sections }],
    }));
    return rowsAlong(axis, mesh.positions);
  };
  const { sections } = loop;
  const bodies = sections.slice(1).map((above, k) => rows(
    [sections[k]!, above].map(({ station, outline }) => ({
      station,
      outline: outline.length > 1
        ? outline.map((knot) => "point" in knot ? { ...knot, corner: true } : knot)
        : outline,
    })),
  ));
  const stated = sections.map((section, k): IStatedRow => ({
    ...(k < bodies.length ? bodies[k]![0]! : bodies[k - 1]!.at(-1)!),
    level: JSON.stringify(section.outline) === JSON.stringify(sections[k + 1]?.outline),
  }));
  return strayRow(stated, rows(sections));
}

function loftsOf(form: Form): Loft[] {
  if (form.type === "loft") return [form];
  return form.type === "group" ? form.bodies.flatMap((body) => loftsOf(body.form)) : [];
}

/** The outline at each place of a drawn surface along a straight axis, from its lower end up. */
function rowsAlong(axis: Loft["axis"], positions: ArrayLike<number>): IRow[] {
  assert.ok(axis.type === "straight" || axis.type === "level", "Only a loft along a straight axis has rows.");
  const [u, v]: [IAutoMovieVector3, IAutoMovieVector3] = axis.type === "level"
    ? [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }]
    : [axis.u, axis.v];
  // The normal of a section plane is v x u.
  const w = { x: v.y * u.z - v.z * u.y, y: v.z * u.x - v.x * u.z, z: v.x * u.y - v.y * u.x };
  const along = (way: IAutoMovieVector3, i: number): number =>
    way.x * positions[i]! + way.y * positions[i + 1]! + way.z * positions[i + 2]!;
  const points = Array.from({ length: positions.length / 3 }, (_, i) =>
    ({ at: along(w, 3 * i), u: along(u, 3 * i), v: along(v, 3 * i) })).sort((a, b) => a.at - b.at);
  const rows: { at: number; reach: [number, number, number, number] }[] = [];
  for (const point of points) {
    let row = rows.at(-1);
    if (!row || point.at - row.at > rounding(point.at))
      rows.push(row = { at: point.at, reach: [-Infinity, -Infinity, -Infinity, -Infinity] });
    for (const [way, value] of [point.u, point.v, -point.u, -point.v].entries())
      row.reach[way] = Math.max(row.reach[way]!, value);
  }
  return rows;
}
