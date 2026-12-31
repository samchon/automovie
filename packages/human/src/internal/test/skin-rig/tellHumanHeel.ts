/**
 * Print the level breadth of the drawn left heel of test people by height, from the floor to the ankle joint, in millimetres.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanHeel.ts heavyMan averageMan`
 * from packages/human. A row reads the foot alone and the foot with the leg, each behind the joint and behind the ankle bones.
 */
import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "./drawHumanTestBody";

/** Ways behind the joint from which on the skin counts: all of it, and what lies behind the ankle bones. */
const BEHIND: readonly number[] = [0, 14];

function tell(name: keyof typeof HUMAN_TEST_PEOPLE): void {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const { joints, body, sketches } = drawHumanTestBody(params);
  const [ankle, toe]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [joints.leftFoot!, joints.leftToe2Proximal!];
  const forward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit([toe[0] - ankle[0], 0, toe[2] - ankle[2]])!;
  const aside: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross([0, 1, 0], forward);
  const foot: readonly (readonly AutoMovieVector3Tuple[])[] = sketches.foot!.rows;
  const leg: readonly (readonly AutoMovieVector3Tuple[])[] = sketches.leg!.rows;
  const floor: number = Math.min(...foot.flat().map((point) => point[1]));
  console.log(`${name}: heel ${body.heelBreadth.toFixed(1)}, ankle bones ${body.bimalleolarBreadth!.toFixed(1)}, joint ${(ankle[1] - floor).toFixed(1)} high`);
  for (let share: number = 0.1; share < 1.05; share += 0.05) {
    const level: number = floor + share * (ankle[1] - floor);
    const sizes: string[] = [[foot], [foot, leg]].flatMap((parts) => {
      const cut: AutoMovieVector3Tuple[] = parts.flatMap((rows) => cutRows(rows, level)).map((point) => AutoMovieGeometrySolidVector.sub(point, ankle));
      return BEHIND.map((from) => {
        const ways: number[] = cut.filter((off) => AutoMovieGeometrySolidVector.dot(off, forward) <= -from).map((off) => AutoMovieGeometrySolidVector.dot(off, aside));
        return ways.length ? (Math.max(...ways) - Math.min(...ways)).toFixed(1) : "-";
      });
    });
    console.log(`  ${share.toFixed(2)}: ${sizes.join(" ")}`);
  }
}

/** Points at which the edges of a part cross a level. */
function cutRows(rows: readonly (readonly AutoMovieVector3Tuple[])[], level: number): AutoMovieVector3Tuple[] {
  return rows.flatMap((row, i) => row.flatMap((point, j) => [row[(j + 1) % row.length]!, ...(i > 0 ? [rows[i - 1]![j]!] : [])].flatMap((other): AutoMovieVector3Tuple[] => {
    if (other === undefined || point[1] < level === other[1] < level) return [];
    return [AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(other, point), (level - point[1]) / (other[1] - point[1])))];
  })));
}

for (const name of process.argv.slice(2)) tell(name as keyof typeof HUMAN_TEST_PEOPLE);
