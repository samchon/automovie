import { AutoMovieGeometryMath } from "@automovie/geometry";
/**
 * Tell where a person's skin has its thinnest triangles and faces that lie turned over, before anything is bound to it.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanTriangles.ts averageWoman`
 * from packages/human. A thin triangle ties two vertices by the cotangent of its least angle.
 */
import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { joinHumanTestSkin } from "./joinHumanTestSkin";

/** Triangles that are listed. */
const LISTED: number = 24;
/** Faces that lie turned over are counted in cubes of this side, in millimetres. */
const CUBE: number = 20;

interface ITriangle {
  readonly corners: readonly number[];
  /** Edges in millimetres, the shortest first. */
  readonly edges: readonly number[];
  /** Height over the longest edge, in millimetres. */
  readonly height: number;
  /** Greatest cotangent of its angles. */
  readonly tie: number;
}

function main([name = ""]: readonly string[]): void {
  const params: IAutoMovieHumanParameters =
    name in HUMAN_TEST_PEOPLE ? HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE].params : HUMAN_CAST[name]!.parameters;
  const { positions, normals, indices, owners, parts } = joinHumanTestSkin(params).surface!;
  const at = (corner: number): number[] => [0, 1, 2].map((axis) => 1000 * positions[3 * corner + axis]!);
  const triangles: ITriangle[] = Array.from({ length: indices.length / 3 }, (_, i): ITriangle => {
    const corners: number[] = [0, 1, 2].map((k) => indices[3 * i + k]!);
    const points: number[][] = corners.map(at);
    const ways: number[][] = points.map((point, k) => point.map((one, axis) => points[(k + 1) % 3]![axis]! - one));
    const [[ax, ay, az], [bx, by, bz]] = ways as [[number, number, number], [number, number, number]];
    const twice: number = AutoMovieGeometryMath.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
    const edges: number[] = ways.map(([x, y, z]) => AutoMovieGeometryMath.hypot(x!, y!, z!)).sort((a, b) => a - b);
    const tie: number = Math.max(...ways.map((way, k) => Math.abs(way.reduce((sum, one, axis) => sum + one * ways[(k + 1) % 3]![axis]!, 0)) / twice));
    return { corners, edges, height: twice / edges[2]!, tie };
  });
  const thin: ITriangle[] = [...triangles].sort((a, b) => b.tie - a.tie);
  /** Places of the faces that lie against their normals, by the parts that draw their corners and by cubes. */
  const turned: Map<string, number[][]> = new Map();
  for (const { corners } of triangles) {
    const [a, b, c] = corners.map(at) as [number[], number[], number[]];
    const [u, v]: number[][] = [b, c].map((point) => point.map((one, axis) => one - a[axis]!));
    const out: number = [0, 1, 2].reduce((sum, axis) => {
      const [i, k]: [number, number] = [(axis + 1) % 3, (axis + 2) % 3];
      return sum + (u![i]! * v![k]! - u![k]! * v![i]!) * corners.reduce((all, corner) => all + normals[3 * corner + axis]!, 0);
    }, 0);
    if (out > 0) continue;
    const key: string = `${[...new Set(corners.map((corner) => parts[owners[corner]!]))].sort().join(" and ")} ${a.map((one) => Math.round(one / CUBE)).join()}`;
    turned.set(key, [...turned.get(key) ?? [], a]);
  }
  console.log([
    `${[...turned.values()].reduce((sum, { length }) => sum + length, 0)} faces turned over: count, parts, middle forward, up, right in mm`,
    ...[...turned].sort(([, a], [, b]) => b.length - a.length).slice(0, 2 * LISTED).map(([key, places]) =>
      `${places.length}; ${key.slice(0, key.lastIndexOf(" "))}; ${[0, 1, 2].map((axis) => (places.reduce((sum, place) => sum + place[axis]!, 0) / places.length).toFixed(1)).join(" ")}`),
    `${name}: ${triangles.length} triangles. Ties over ${[1e2, 1e3, 1e4, 1e5, 1e6, 1e8].map((limit) => `${limit.toExponential(0)}: ${triangles.filter(({ tie }) => tie > limit).length}`).join(", ")}`,
    "tie: height, edges in mm; part; forward, up, right in mm; vertices",
    ...thin.slice(0, LISTED).map(({ corners, edges, height, tie }) =>
      `${tie.toExponential(2)}: ${height.toExponential(2)}, ${edges.map((edge) => edge.toExponential(2)).join(" ")}; ${parts[owners[corners[0]!]!]}; ${at(corners[0]!).map((one) => one.toFixed(1)).join(" ")}; ${corners.join(" ")}`),
  ].join("\n"));
}

main(process.argv.slice(2));
