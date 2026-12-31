import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelElement,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareArchetype } from "./prepareArchetype";
import { requireArchetypeFixture } from "./requireArchetypeFixture";
import { separateModelDrawings } from "./separateModelDrawings";
import { type IRow, type IStatedRow, rounding, strayRow } from "./strayRow";

type Loft = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawing.ILoft, string>;
type Loop = Loft["loops"][number];
type Form = IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, string>["form"];
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;

/** One loop of a loft as declared, and its sections told by straight bodies between them. */
interface IProbe {
  readonly id: string;
  readonly axis: Loft["axis"];
  readonly loop: Loop;
}

const BOX: Part["shape"] = { type: "box", width: 1, height: 1, depth: 1 };

/**
 * The lofts of a model whose drawn surface leaves the sections that they state.
 *
 * Two sections whose knots are all corners give straight walls, so each end of such a body has
 * exactly the stated outline. The compiler reads the expressions of both.
 */
export function listLoftStrays(declaration: IAutoMovieModelDeclaration | IAutoMoviePartUse): string[] {
  const found: { part: string; form: Form }[] = [];
  if ("part" in declaration) collectPartDrawings(declaration.part, "", found);
  else for (const { part, form, when } of separateModelDrawings(declaration).drawings) {
    if (!when) found.push({ part: typeof part === "string" ? part : part.path.join("/"), form });
  }
  const probes: Map<string, IProbe> = new Map();
  for (const { part, form } of found) {
    for (const loft of loftsOf(form))
      for (const loop of loft.loops) {
        const id = `${part} ${loft.name}.${loop.name}`;
        probes.set(JSON.stringify([loft.axis, loop]), { id, axis: loft.axis, loop });
      }
  }
  if (!probes.size) return [];
  const drawings: [name: string, form: Loft][] = [...probes.values()].flatMap(({ axis, loop }, index) => {
    // A channel by itself is a body.
    const body = (sections: Loop["sections"]): Loft =>
      ({ type: "loft", name: "probe", axis, loops: [{ name: loop.name, sections }] });
    return [
      [`probe${index}`, body(loop.sections)],
      ...loop.sections.slice(1).map((above, k): [string, Loft] => [`probe${index}-${k}`, body(
        [loop.sections[k]!, above].map(({ station, outline }) => ({
          station,
          outline: outline.length > 1
            ? outline.map((knot) => "point" in knot ? { ...knot, corner: true } : knot)
            : outline,
        })),
      )]),
    ];
  });
  const { model, reader } = prepareArchetype({
    type: "model", id: "probes", location: declaration.location, name: "probes", draw: declaration.draw ?? { family: "probes", units: {} },
    parts: drawings.map(([id]) => ({ id, shape: BOX, drawn: true })),
    connections: drawings.map(([id]) => ({ parent: { part: null }, child: { part: id } })),
    drawings: drawings.map(([part, form]) => ({ part, form })),
    physics: null,
  }, { tables: ["mesh"], sites: [] });
  const rowsOf = (name: string, axis: Loft["axis"]): IRow[] => {
    const { id } = model.parts.find((part) => part.name === name)!;
    const { positions } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} })).mesh;
    return rowsAlong(axis, positions);
  };
  return [...probes.values()].flatMap(({ id, axis, loop: { sections } }, index) => {
    const bodies = sections.slice(1).map((_, k) => rowsOf(`probe${index}-${k}`, axis));
    const stated = sections.map((section, k): IStatedRow => ({
      ...(k < bodies.length ? bodies[k]![0]! : bodies[k - 1]!.at(-1)!),
      level: JSON.stringify(section.outline) === JSON.stringify(sections[k + 1]?.outline),
    }));
    const stray = strayRow(stated, rowsOf(`probe${index}`, axis));
    return stray === undefined ? [] : [`${id} ${stray}`];
  });
}

function collectPartDrawings(
  part: IAutoMoviePartUse["part"],
  prefix: string,
  out: { part: string; form: Form }[],
): void {
  if (part.type === "leaf") {
    if (part.drawing !== undefined) out.push({ part: prefix, form: part.drawing });
    return;
  }
  if (part.type !== "assembly") return;
  for (const [name, use] of Object.entries(part.uses))
    collectPartDrawings(use.part, prefix ? `${prefix}/${name}` : name, out);
  const visitBody = (body: IAutoMoviePartAssembly.IGroupBody | undefined): void => {
    if (body === undefined) return;
    if (body.childDrawings)
      for (const [name, form] of Object.entries(body.childDrawings))
        out.push({ part: prefix ? `${prefix}/${name}` : name, form });
    for (const [name, use] of Object.entries(body.uses ?? {}))
      collectPartDrawings(use.part, prefix ? `${prefix}/${name}` : name, out);
    for (const group of body.groups ?? []) visitGroup(group);
  };
  const visitGroup = (group: IAutoMoviePartAssembly.IGroup): void => {
    for (const body of [
      group.each, group.atFirst, group.atSecond, group.afterFirst, group.beforeLast, group.atLast,
      group.empty, group.even, group.odd, group.evenCount, group.oddCount,
      group.firstHalf, group.atMiddle, group.lastHalf, group.whenReflected,
      ...(group.cycle ?? []),
      ...(group.sections ?? []).flatMap((section) => section.each),
    ]) visitBody(body);
  };
  for (const group of part.groups ?? []) visitGroup(group);
}

function loftsOf(form: Form): Loft[] {
  if (form.type === "loft") return [form];
  return form.type === "group" ? form.bodies.flatMap((body) => loftsOf(body.form)) : [];
}

/** The outline at each place of a drawn surface along a straight axis, from its lower end up. */
function rowsAlong(axis: Loft["axis"], positions: ArrayLike<number>): IRow[] {
  assert.ok(axis.type === "straight" || axis.type === "level", "Only a loft along a straight axis has rows.");
  const [u, v] = axis.type === "level"
    ? [{ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }]
    : [axis.u, axis.v] as [IAutoMovieVector3, IAutoMovieVector3];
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
