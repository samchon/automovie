/**
 * Tell how densely the sketches of a person's skin stand beside the cells they are contoured in.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanSampling.ts averageWoman`
 * from packages/human. The solid of a part takes at least one more sample between any two sketch points, so points that
 * stand closer than two cells ask for samples that no cell shows, and contouring searches all of them.
 */
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { joinHumanTestSkin } from "./joinHumanTestSkin";

function main([name = ""]: readonly string[]): void {
  const params: IAutoMovieHumanParameters =
    name in HUMAN_TEST_PEOPLE ? HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE].params : HUMAN_CAST[name]!.parameters;
  const parts = Object.entries(joinHumanTestSkin(params, false).sketches).map(([part, sketch]) => ({ part, ...measure(sketch) }));
  const total: number = parts.reduce((sum, { samples }) => sum + samples, 0);
  console.log([
    `${name}: ${total} samples at least. Ways between sketch points in cells: a tenth lie below the first, half below the second`,
    "samples; part; rows by points; cell in mm; along; round",
    ...parts.sort((a, b) => b.samples - a.samples).map(({ part, samples, rows, points, detail, along, round }) =>
      `${samples}; ${part}; ${rows} by ${points}; ${detail.toFixed(2)}; ${tell(along)}; ${tell(round)}`),
  ].join("\n"));
}

function measure({ rows, detail }: IHumanSkinSketch) {
  const between = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(b, a)) / detail;
  const points: number = rows[0]!.length;
  return {
    rows: rows.length, points, detail,
    // Every interval is halved at least once, both along the part and round it.
    samples: (2 * rows.length - 1) * 2 * points,
    along: rows.slice(1).flatMap((row, i) => row.map((point, k) => between(rows[i]![k]!, point))),
    round: rows.flatMap((row) => row.map((point, k) => between(point, row[(k + 1) % points]!))),
  };
}

function tell(ways: readonly number[]): string {
  const sorted: number[] = [...ways].sort((a, b) => a - b);
  return [0.1, 0.5].map((share) => (sorted[Math.floor(share * sorted.length)] ?? 0).toFixed(2)).join(" ");
}

main(process.argv.slice(2));
