/**
 * Print the gaps between the drawn fingers of test people, as they rest and with every finger laid along the
 * middle one, in millimetres.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanHand.ts averageWoman averageMan`
 * from packages/human.
 */
import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { sketchHumanHand } from "../../profile-loft/limb/sketchHumanHand";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

const FINGERS = { index: "Index", middle: "Middle", ring: "Ring", pinky: "Little" } as const;
const JOINTS = ["Proximal", "Intermediate", "Distal"] as const;

type Joints = ReturnType<typeof humanCanonicalJointsOf>;

function tell(name: keyof typeof HUMAN_TEST_PEOPLE): void {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const body = humanBodyAnatomyResolve(params);
  const joints: Joints = humanCanonicalJointsOf(params);
  const root = (finger: string): AutoMovieVector3Tuple => joints[`left${finger}Proximal`]!;
  const way = (finger: string): AutoMovieVector3Tuple => AutoMovieGeometrySolidVector.sub(joints[`left${finger}Intermediate`]!, root(finger));
  const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(way("Middle"))!;
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(along, AutoMovieGeometrySolidVector.sub(root("Index"), root("Little"))))!;
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(normal, along);
  const turn = (finger: string): number => AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(way(finger), across), AutoMovieGeometrySolidVector.dot(way(finger), along));
  const laid: Joints = Object.fromEntries(Object.entries(joints).map(([joint, point]) => {
    const finger: string | undefined = Object.values(FINGERS).find((one) => joint.startsWith(`left${one}`) && JOINTS.some((end) => joint.endsWith(end)));
    if (!finger) return [joint, point];
    const [at, angle]: [AutoMovieVector3Tuple, number] = [AutoMovieGeometrySolidVector.sub(point!, root(finger)), turn(finger)];
    const [x, y]: [number, number] = [AutoMovieGeometrySolidVector.dot(at, along), AutoMovieGeometrySolidVector.dot(at, across)];
    const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
    return [joint, AutoMovieGeometrySolidVector.add(root(finger), AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(normal, AutoMovieGeometrySolidVector.dot(at, normal)), AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(along, x * cos + y * sin), AutoMovieGeometrySolidVector.scale(across, y * cos - x * sin))))];
  })) as Joints;
  console.log(`${name}: fingers turned from the middle one by ${Object.values(FINGERS).map((finger) => `${finger} ${(turn(finger) * 180 / Math.PI).toFixed(1)}`).join(", ")} degrees`);
  const palm: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(root("Middle"), joints.leftHand!);
  console.log(`  the middle finger turned from the line between wrist and its knuckle by ${(AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.dot(along, across) * AutoMovieGeometrySolidVector.dot(palm, along) - AutoMovieGeometrySolidVector.dot(palm, across), AutoMovieGeometrySolidVector.dot(palm, along)) * 180 / Math.PI).toFixed(1)} degrees`);
  const thumb: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints.leftThumbProximal!, joints.leftThumbMetacarpal!);
  const [ahead, aside, out]: number[] = [AutoMovieGeometrySolidVector.dot(thumb, along), AutoMovieGeometrySolidVector.dot(thumb, across), AutoMovieGeometrySolidVector.dot(thumb, normal)];
  console.log(`  the resting thumb points ${(AutoMovieGeometryMath.atan2(aside!, ahead!) * 180 / Math.PI).toFixed(1)} degrees to the side of the index finger and ${(AutoMovieGeometryMath.atan2(out!, AutoMovieGeometryMath.hypot(ahead!, aside!)) * 180 / Math.PI).toFixed(1)} out of the plane of the palm`);
  for (const [title, posed] of [["at rest", joints], ["laid along the middle finger", laid]] as const) {
    const { digits } = sketchHumanHand(posed, body, []);
    const middle: AutoMovieVector3Tuple[] = JOINTS.map((joint) => posed[`leftMiddle${joint}`]!);
    const levels: (readonly [string, number])[] = [
      ["half of the first bone", (AutoMovieGeometrySolidVector.dot(middle[0]!, along) + AutoMovieGeometrySolidVector.dot(middle[1]!, along)) / 2],
      ["middle joint", AutoMovieGeometrySolidVector.dot(middle[1]!, along)],
      ["end joint", AutoMovieGeometrySolidVector.dot(middle[2]!, along)],
    ];
    for (const [level, height] of levels) {
      const cuts: AutoMovieVector3Tuple[][] = Object.keys(FINGERS).map((digit) => cutRows(digits[digit]!.rows, height, along));
      console.log(`  ${title}, ${level}: ${cuts.slice(1).map((cut, i) => gap(cuts[i]!, cut)).join(", ")}`);
    }
  }
}

function gap(a: readonly AutoMovieVector3Tuple[], b: readonly AutoMovieVector3Tuple[]): string {
  return a.length && b.length ? Math.min(...a.flatMap((p) => b.map((q) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(p, q))))).toFixed(1) : "beyond its end";
}

/** Points at which the lines between the rows of a tube cross a level along an axis. */
function cutRows(rows: readonly (readonly AutoMovieVector3Tuple[])[], height: number, axis: AutoMovieVector3Tuple): AutoMovieVector3Tuple[] {
  return rows.slice(1).flatMap((row, i) => row.flatMap((b, j): AutoMovieVector3Tuple[] => {
    const a: AutoMovieVector3Tuple | undefined = rows[i]![j];
    if (!a) return [];
    const [low, high]: [number, number] = [AutoMovieGeometrySolidVector.dot(a, axis) - height, AutoMovieGeometrySolidVector.dot(b, axis) - height];
    return low < 0 === high < 0 ? [] : [AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), low / (low - high)))];
  }));
}

for (const name of process.argv.slice(2)) tell(name as keyof typeof HUMAN_TEST_PEOPLE);
