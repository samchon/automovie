/**
 * Count for each part of a person's skin how many of its vertices only that part shapes, and how many a join.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/countHumanSkin.ts averageWoman`
 * from packages/human. The person's sides have to be reflections of each other.
 */
import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ASSEMBLY } from "../../profile-loft/HUMAN_SKIN_ASSEMBLY";
import type { IHumanSkinNode } from "../../profile-loft/IHumanSkinNode";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { joinHumanTestSkin } from "./joinHumanTestSkin";

/** One of so many vertices is looked at. */
const PICKED: number = 13;
/** An edge shorter than this share of the part's detail comes from a cell that was divided to keep two sheets apart. */
const DIVIDED: number = 0.7;
/** Farthest that a skin stands off the points of its sketches, in millimetres. */
const ROOM: number = 8;

interface IPart {
  readonly name: string;
  readonly mirrored: boolean;
  readonly sketch: IHumanSkinSketch;
  /** Bounds of the sketch as it is drawn, low and high for each axis. */
  readonly box: readonly (readonly [number, number])[];
  readonly distance: (point: AutoMovieVector3Tuple) => number;
}

function main([person]: readonly string[]): void {
  const { sketches, surface } = joinHumanTestSkin(HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE].params);
  const { positions, indices, owners, parts } = surface!;
  const placed: Map<string, IPart> = new Map();
  const drawn: Map<string, Omit<IPart, "name" | "mirrored">> = new Map();
  /** Widths of the joins of a part with every other one. */
  const joins: Map<string, Map<string, number>> = new Map();
  const visit = (node: IHumanSkinNode, mirrored: boolean): readonly string[] => {
    if (typeof node === "string") {
      const name: string = mirrored ? `${node}.right` : node;
      const sketch: IHumanSkinSketch = sketches[node]!;
      const points: AutoMovieVector3Tuple[] = [...sketch.rows.flat(), ...(sketch.start ? [sketch.start] : []), ...(sketch.end ? [sketch.end] : [])];
      const own = drawn.get(node) ?? {
        sketch, distance: AutoMovieGeometryLoftAssembly.prepareDistance(sketch),
        box: [0, 1, 2].map((axis): [number, number] => [
          points.reduce((low, point) => Math.min(low, point[axis]!), Infinity), points.reduce((high, point) => Math.max(high, point[axis]!), -Infinity),
        ]),
      };
      drawn.set(node, own);
      placed.set(name, { ...own, name, mirrored });
      joins.set(name, new Map());
      return [name];
    }
    const width: number = typeof node.radius === "number" ? node.radius
      : Math.min(...node.radius.of.map((name) => Math.max(sketches[name]!.detail, (node.radius as { share: number }).share * sketches[name]!.half!)));
    const groups: (readonly string[])[] = node.type === "pair"
      ? [visit(node.child, false), visit(node.child, true)] : node.children.map((child) => visit(child, mirrored));
    groups.forEach((group, i) => groups.forEach((other, k) => {
      if (i !== k) for (const a of group) for (const b of other) joins.get(a)!.set(b, width);
    }));
    return groups.flat();
  };
  visit(HUMAN_SKIN_ASSEMBLY, false);

  const [lengths, edges]: [Float64Array, Uint16Array] = [new Float64Array(owners.length), new Uint16Array(owners.length)];
  for (let i: number = 0; i < indices.length; ++i) {
    const [a, b]: [number, number] = [indices[i]!, indices[i % 3 === 2 ? i - 2 : i + 1]!];
    let squared: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const delta: number = positions[3 * a + axis]! - positions[3 * b + axis]!;
      squared += delta * delta;
    }
    const way: number = 1000 * Math.sqrt(squared);
    for (const v of [a, b]) { lengths[v] = lengths[v]! + way; edges[v] = edges[v]! + 1; }
  }
  const rows: Map<string, { all: number; looked: number; joined: number; divided: number; dividedAlone: number; edge: number }> = new Map();
  for (let v: number = 0; v < owners.length; ++v) {
    const own: IPart = placed.get(parts[owners[v]!]!)!;
    const key: string = own.name.replace(/\.right$/u, "");
    const row = rows.get(key) ?? { all: 0, looked: 0, joined: 0, divided: 0, dividedAlone: 0, edge: 0 };
    rows.set(key, row);
    ++row.all;
    if (v % PICKED !== 0) continue;
    ++row.looked;
    const point: AutoMovieVector3Tuple = [-1000 * positions[3 * v + 2]!, 1000 * positions[3 * v + 1]!, 1000 * positions[3 * v]!];
    const joined: boolean = [...joins.get(own.name)!].some(([other, width]) => {
      const { mirrored, box, distance }: IPart = placed.get(other)!;
      const at: AutoMovieVector3Tuple = [mirrored ? -point[0] : point[0], point[1], point[2]];
      return box.every(([low, high], axis) => at[axis]! > low - width - ROOM && at[axis]! < high + width + ROOM) && distance(at) < width;
    });
    const edge: number = lengths[v]! / edges[v]!;
    row.edge += edge;
    if (joined) ++row.joined;
    if (edge < DIVIDED * own.sketch.detail) { ++row.divided; if (!joined) ++row.dividedAlone; }
  }
  const percent = (part: number, whole: number): string => `${(100 * part / Math.max(1, whole)).toFixed(0)} %`;
  const listed = [...rows].sort(([, a], [, b]) => b.all - a.all);
  console.log(`${person}: ${owners.length} vertices, one of ${PICKED} looked at`);
  for (const [name, { all, looked, joined, divided, dividedAlone, edge }] of listed)
    console.log(`${name}: ${all} vertices, detail ${sketches[name]!.detail.toFixed(2)}, mean edge ${(edge / Math.max(1, looked)).toFixed(2)}, in a join ${percent(joined, looked)}, in divided cells ${percent(divided, looked)}, of these alone ${percent(dividedAlone, divided)}`);
  const sum = (key: "looked" | "joined" | "divided"): number => listed.reduce((total, [, row]) => total + row[key], 0);
  console.log(`all: in a join ${percent(sum("joined"), sum("looked"))}, in divided cells ${percent(sum("divided"), sum("looked"))}`);
}

main(process.argv.slice(2));
