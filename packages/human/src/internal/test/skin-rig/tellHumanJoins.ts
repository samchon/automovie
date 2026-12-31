/**
 * Print how the parts of people's bodies pass into each other, before they are joined.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanJoins.ts averageWoman averageMan`
 * from packages/human. Each line follows the skin of a part from its joined end outwards in one direction.
 */
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "./IHumanTestBody";
import { drawHumanTestBody } from "./drawHumanTestBody";

/** A part, the neighbour that its end lies in, and the width of their join as the assembly states it. */
interface IJoin {
  readonly part: string;
  readonly into: string;
  readonly width: { readonly share: number; readonly of: string };
  /** The last end is the joined one, and not the first. */
  readonly last?: boolean;
}

const JOINS: readonly IJoin[] = [
  { part: "leg", into: "trunk", width: { share: 0.1836, of: "leg" } },
  { part: "trunk", into: "leg", width: { share: 0.1836, of: "leg" } },
  { part: "arm", into: "trunk", width: { share: 0.2298, of: "arm" } },
  { part: "leg", into: "foot", width: { share: 1.2117, of: "foot" }, last: true },
  { part: "foot", into: "leg", width: { share: 1.2117, of: "foot" } },
];

/** Directions round a part that are followed. */
const LINES: number = 12;
/** Sine of the angle under which two skins run along each other, at 15 degrees. */
const ALONG: number = 0.2588;
/** Blends beyond the join after which the neighbour no longer matters. */
const FAR: number = 4;
/** Rings of a joined end whose size is told. */
const RINGS: number = 6;
/** Pieces of the way between two sketches. */
const PIECES: number = 8;

function main(names: readonly string[]): void {
  for (const name of names) {
    const params = name in HUMAN_TEST_PEOPLE ? HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE].params : HUMAN_CAST[name]!.parameters;
    const { sketches }: IHumanTestBody = drawHumanTestBody(params);
    console.log([`== ${name}`, ...JOINS.flatMap((join) => tell(join, sketches))].join("\n"));
  }
}

function tell({ part, into, width: { share, of }, last }: IJoin, sketches: IHumanTestBody["sketches"]): string[] {
  const own: IHumanSkinSketch = sketches[part]!;
  const blend: number = share * sketches[of]!.half!;
  const distance: (point: AutoMovieVector3Tuple) => number = AutoMovieGeometryLoftAssembly.prepareDistance(sketches[into]!);
  const rows: readonly (readonly AutoMovieVector3Tuple[])[] = last ? [...own.rows].reverse() : own.rows;
  const middle = (row: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple =>
    AutoMovieGeometrySolidVector.scale(row.reduce((sum, point) => AutoMovieGeometrySolidVector.add(sum, point), [0, 0, 0] as AutoMovieVector3Tuple), 1 / row.length);
  const tip: AutoMovieVector3Tuple | undefined = last ? own.end : own.start;
  const lines: string[] = Array.from({ length: LINES }, (_, i) => {
    const column: number = Math.round(i * rows[0]!.length / LINES);
    const line: AutoMovieVector3Tuple[] = rows.map((row) => row[column]!);
    const gaps: number[] = [];
    for (const point of line) {
      gaps.push(distance(point));
      if (gaps.length > 2 && gaps.at(-1)! > FAR * blend) break;
    }
    const [x, , z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(line[gaps.length - 1]!, middle(rows[gaps.length - 1]!));
    let [near, flat, leaves]: [number, number, string] = [0, 0, "never leaves"];
    for (let k: number = 1; k < gaps.length; ++k) {
      const [from, to]: [number, number] = [gaps[k - 1]!, gaps[k]!];
      const way: number = AutoMovieGeometrySolidVector.distance(line[k]!, line[k - 1]!);
      const rise: number = (to - from) / way;
      for (let p: number = 0; p < PIECES; ++p) {
        if (Math.abs(from + (p + 0.5) / PIECES * (to - from)) >= blend) continue;
        near += way / PIECES;
        if (Math.abs(rise) < ALONG) flat += way / PIECES;
      }
      if (from < 0 && to >= 0) {
        const level: number = line[k - 1]![1] + from / (from - to) * (line[k]![1] - line[k - 1]![1]);
        leaves = `leaves at ${level.toFixed(0)} by ${(AutoMovieGeometryMath.asin(Math.min(1, rise)) * 180 / Math.PI).toFixed(0)} degrees`;
      }
    }
    const turn: number = AutoMovieGeometryMath.atan2(z, x) * 180 / Math.PI;
    return `  ${turn.toFixed(0)}: end ${gaps[0]!.toFixed(1)}, deepest ${Math.min(...gaps).toFixed(1)}, ${leaves}, within a blend for ${near.toFixed(0)}, along it for ${flat.toFixed(0)}`;
  });
  const ring: number[] = rows[0]!.map(distance);
  return [
    `${part} in ${into}: blend ${blend.toFixed(1)}, last ring ${Math.min(...ring).toFixed(1)} to ${Math.max(...ring).toFixed(1)}, tip ${tip ? distance(tip).toFixed(1) : "-"}`,
    `  last rings, height by right, left, back and front: ${rows.slice(0, RINGS).map((row) => {
      const [left, ahead]: [number[], number[]] = [row.map(([x]) => x), row.map(([, , z]) => z)];
      return `${middle(row)[1].toFixed(0)} by ${[Math.min(...left), Math.max(...left), Math.min(...ahead), Math.max(...ahead)].map((side) => side.toFixed(1)).join(" ")}`;
    }).join(", ")}`,
    ...lines,
  ];
}

main(process.argv.slice(2));
