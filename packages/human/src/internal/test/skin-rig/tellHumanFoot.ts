/**
 * Print the drawn left foot of test people, section by section from the heel to the ball, in millimetres.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanFoot.ts averageWoman averageMan`
 * from packages/human. A place counts from the middle of the heel bone, 0, to the head of the second metatarsal, 1.
 */
import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { sketchHumanFoot } from "../../profile-loft/limb/sketchHumanFoot";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

function tell(name: keyof typeof HUMAN_TEST_PEOPLE): void {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
  const body = humanBodyAnatomyResolve(params);
  const notes: Parameters<typeof sketchHumanFoot>[3] = [];
  const { sole, parts } = sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, notes);
  console.log(Object.entries(joints).filter(([joint]) => /^left(Toe\d|Hallux|Foot)/u.test(joint)).map(([joint, at]) => `${joint} ${at.map((one) => one.toFixed(0)).join("/")}`).join(", "));
  const top: AutoMovieVector3Tuple[] = parts.foot!.rows.flat();
  for (const toe of ["bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe"]) {
    const { rows, half } = parts[toe]!;
    console.log(`${toe}, half ${half!.toFixed(1)}: forward, height of its own top, height of the foot's there | ${rows.map((row) => row.reduce((best, point) => (point[1] > best[1] ? point : best)))
      .filter(([, y], i) => i % 2 === 0 && y > 0).map(([x, y, z]) => {
        const there: number[] = top.filter((point) => Math.abs(point[0] - x) < 6 && Math.abs(point[2] - z) < 4).map((point) => point[1]);
        return `${z.toFixed(0)} ${y.toFixed(1)} ${there.length ? Math.max(...there).toFixed(1) : "-"}`;
      }).join(", ")}`);
  }
  const [toe, big]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [joints.leftToe2Proximal!, joints.leftHalluxProximal!];
  // The heads of the first two metatarsals stand level along the foot.
  const outward: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit([toe[0] - big[0], 0, toe[2] - big[2]])!;
  const line: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints.leftToe5Proximal!, joints.leftHalluxProximal!);
  console.log([
    `${name}: ball girth ${body.ballOfFootCircumference.toFixed(1)}, breadth ${params.extremities!.feet!.left.footBreadth!.toFixed(1)}, heads ${AutoMovieGeometrySolidVector.norm(line).toFixed(1)} apart, ${AutoMovieGeometrySolidVector.dot(line, outward).toFixed(1)} of it across the foot`,
    ...notes.map(({ node, detail }) => `${node}: ${detail}`),
    "place: girth, breadth along the section, height | across the foot from the line of the second toe: inside, outside | its lowest point over the ground",
  ].join("\n"));
  for (let place: number = -0.3; place <= 1.2; place += 0.05) {
    const { origin, side, front } = sole.frame(place);
    const points: AutoMovieVector3Tuple[] = Array.from({ length: 180 }, (_, i) => sole.at(place, 2 * i));
    const flat: [number, number][] = points.map((point) => [AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, origin), side), AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, origin), front)]);
    const across: number[] = points.map((point) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, toe), outward));
    const low: AutoMovieVector3Tuple = points.reduce((least, point) => (point[1] < least[1] ? point : least));
    const size = (values: readonly number[]): string => (Math.max(...values) - Math.min(...values)).toFixed(1);
    console.log(`${place.toFixed(2)}: ${tapeHumanPoints(flat).toFixed(1)} ${size(flat.map(([x]) => x))} ${size(flat.map(([, y]) => y))} | ${Math.min(...across).toFixed(1)} ${Math.max(...across).toFixed(1)} | ${low[1].toFixed(2)} at ${low[2].toFixed(0)} ahead, ${AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(low, toe), outward).toFixed(0)} across`);
  }
}

for (const name of process.argv.slice(2)) tell(name as keyof typeof HUMAN_TEST_PEOPLE);
