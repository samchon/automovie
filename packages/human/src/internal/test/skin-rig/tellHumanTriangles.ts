/**
 * Tell where a person's skin has its thinnest triangles, before anything is bound to it.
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
  const { positions, indices, owners, parts } = joinHumanTestSkin(params).surface!;
  const at = (corner: number): number[] => [0, 1, 2].map((axis) => 1000 * positions[3 * corner + axis]!);
  const triangles: ITriangle[] = Array.from({ length: indices.length / 3 }, (_, i): ITriangle => {
    const corners: number[] = [0, 1, 2].map((k) => indices[3 * i + k]!);
    const points: number[][] = corners.map(at);
    const ways: number[][] = points.map((point, k) => point.map((one, axis) => points[(k + 1) % 3]![axis]! - one));
    const [[ax, ay, az], [bx, by, bz]] = ways as [[number, number, number], [number, number, number]];
    const twice: number = Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx);
    const edges: number[] = ways.map((way) => Math.hypot(...way)).sort((a, b) => a - b);
    const tie: number = Math.max(...ways.map((way, k) => Math.abs(way.reduce((sum, one, axis) => sum + one * ways[(k + 1) % 3]![axis]!, 0)) / twice));
    return { corners, edges, height: twice / edges[2]!, tie };
  });
  const thin: ITriangle[] = [...triangles].sort((a, b) => b.tie - a.tie);
  console.log([
    `${name}: ${triangles.length} triangles. Ties over ${[1e2, 1e3, 1e4, 1e5, 1e6, 1e8].map((limit) => `${limit.toExponential(0)}: ${triangles.filter(({ tie }) => tie > limit).length}`).join(", ")}`,
    "tie: height, edges in mm; part; forward, up, right in mm; vertices",
    ...thin.slice(0, LISTED).map(({ corners, edges, height, tie }) =>
      `${tie.toExponential(2)}: ${height.toExponential(2)}, ${edges.map((edge) => edge.toExponential(2)).join(" ")}; ${parts[owners[corners[0]!]!]}; ${at(corners[0]!).map((one) => one.toFixed(1)).join(" ")}; ${corners.join(" ")}`),
  ].join("\n"));
}

main(process.argv.slice(2));
