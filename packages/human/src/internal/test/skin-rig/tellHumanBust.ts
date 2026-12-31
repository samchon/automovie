/**
 * Print where the law, the reader and the foremost skin of the chest put the bust points of test people, in millimetres, and how the skin
 * leans on its ways from the bust point up to the collar bone, down to the waist and across to the median.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanBust.ts averageWoman`
 * from packages/human. All points are read on one section, that of the law, so no difference of level enters.
 */
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanParameters } from "@automovie/interface";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { readHumanBustPointWidth } from "./readHumanBustPointWidth";

const COUNT: number = 720;
/** Way between two readings of a lean, in bones and in degrees, some 10 mm on an adult. */
const [UP, ROUND]: readonly [number, number] = [0.05, 4];

function tell(name: string): void {
  const params: IAutoMovieHumanParameters | undefined = name === "f1" ? F1_PARAMETERS :
    HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE]?.params ?? HUMAN_CAST[name]?.parameters;
  if (!params) throw new RangeError(`Nobody is called ${name}.`);
  const body = humanBodyAnatomyResolve(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const joints = humanCanonicalJointsOf(params);
  const { form, tube, effort } = layHumanTrunk(joints, body, notes);
  const { place, half, fold, upper } = form.breast!;
  const points: AutoMovieVector3Tuple[] = Array.from({ length: COUNT }, (_, i) => tube.at(place, 360 * i / COUNT));
  const read: number | string = readHumanBustPointWidth(
    { points: points.map(([x, y, z]) => ({ x, y, z })), chords: points.map((_, i) => [i, (i + 1) % COUNT] as const) }, body.sex, "none");
  const front: AutoMovieVector3Tuple[] = points.slice(0, COUNT / 4 + 1);
  const foremost: AutoMovieVector3Tuple = front.reduce((far, one) => (one[2] > far[2] ? one : far));
  const law: number = front.findIndex(([x]) => x <= body.bustPointWidth / 2);
  const turn: number = 360 * law / COUNT;
  const sternum: number = front.at(-1)![2];
  const behind: number = Math.min(...points.map(([, , z]) => z));
  const degrees = (rise: number, run: number): number => AutoMovieGeometryMath.atan2(rise, run) * 180 / Math.PI;
  /** Lean of the skin between two readings. */
  const lean = (way: readonly AutoMovieVector3Tuple[], axis: 0 | 1): string => {
    const leans: number[] = way.slice(1).map((point, i) => degrees(way[i]![2] - point[2], Math.abs(point[axis] - way[i]![axis])));
    const [sharp, at]: number[] = leans.slice(1).reduce(([far, where], one, i) =>
      (leans[i]! - one > far! ? [leans[i]! - one, Math.abs(way[i + 1]![axis] - way[0]![axis])] : [far!, where!]), [0, 0]);
    return `${leans.map((one) => one.toFixed(0)).join(" ")}, comes out of the chest by ${sharp!.toFixed(1)} at ${at!.toFixed(0)} mm`;
  };
  console.log([
    `${name}: asked ${body.bustPointWidth.toFixed(1)}, foremost skin ${(2 * foremost[0]).toFixed(1)}, reader ${typeof read === "number" ? read.toFixed(1) : read}`,
    `  the law's point lies at ${turn.toFixed(1)} degrees round the bones and ${(foremost[2] - front[law]![2]).toFixed(1)} behind the foremost skin`,
    `  middle of the law ${tube.frame(place).origin[2].toFixed(1)}, middle of the reader ${((behind + sternum) / 2).toFixed(1)}, breastbone ${sternum.toFixed(1)} and ${(foremost[2] - sternum).toFixed(1)} behind the foremost skin, back ${behind.toFixed(1)}`,
    `  skin, left/forward: ${front.filter((_, i) => i % 8 === 0).map(([x, , z]) => `${x.toFixed(0)}/${z.toFixed(0)}`).join(" ")}`,
    `  ribs ${tube.ribs?.(place).toFixed(1)} for ${body.chestBreadth}, skin ${(2 * Math.max(...front.map(([x]) => x))).toFixed(1)}`,
    `  breast ${tube.bust?.(place, turn).toFixed(1)} high at the point, base ${half} degrees to a side, ${fold.toFixed(3)} down and ${upper.toFixed(3)} up from ${place.toFixed(3)}`,
    `  lean upwards: ${lean(Array.from({ length: 15 }, (_, i) => tube.at(place + UP * i, turn)), 1)}`,
    `  lean downwards: ${lean(Array.from({ length: 9 }, (_, i) => tube.at(place - UP * i, turn)), 1)}`,
    `  lean to the median: ${lean(Array.from({ length: Math.floor((90 - turn) / ROUND) + 1 }, (_, i) => tube.at(place, turn + ROUND * i)), 0)}`,
    `  laid in ${effort!.fits} fits of the trunk, ${effort!.rounds} rounds, ${effort!.trials} chests`,
    ...notes.map(({ detail }) => `  ${detail}`),
  ].join("\n"));
}

process.argv.slice(2).forEach(tell);
