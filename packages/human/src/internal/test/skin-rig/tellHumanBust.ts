/**
 * Print where the law, the reader and the foremost skin of the chest put the bust points of adult test people, in millimetres.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanBust.ts averageWoman`
 * from packages/human, with `--profile` before the names to list where the time of the trunks goes. All three are read on one section, that of the law, so no difference of level enters.
 */
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanParameters } from "@automovie/interface";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import { readHumanBustPointWidth } from "./readHumanBustPointWidth";
import { tellHumanProfile } from "./tellHumanProfile";

const COUNT: number = 720;

function tell(name: string): void {
  const params: IAutoMovieHumanParameters | undefined = name === "f1" ? F1_PARAMETERS :
    HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE]?.params ?? HUMAN_CAST[name]?.parameters;
  if (!params) throw new RangeError(`Nobody is called ${name}.`);
  const body = humanBodyAnatomyResolve(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const joints = humanCanonicalJointsOf(params);
  const start: number = performance.now();
  const { form, tube, effort } = layHumanTrunk(joints, body, notes);
  const time: number = performance.now() - start;
  const { place } = form.breast!;
  const points: AutoMovieVector3Tuple[] = Array.from({ length: COUNT }, (_, i) => tube.at(place, 360 * i / COUNT));
  const read: number | string = readHumanBustPointWidth(
    { points: points.map(([x, y, z]) => ({ x, y, z })), chords: points.map((_, i) => [i, (i + 1) % COUNT] as const) }, body.sex, "none");
  const front: AutoMovieVector3Tuple[] = points.slice(0, COUNT / 4 + 1);
  const foremost: AutoMovieVector3Tuple = front.reduce((far, one) => (one[2] > far[2] ? one : far));
  const law: number = front.findIndex(([x]) => x <= body.bustPointWidth / 2);
  const sternum: number = front.at(-1)![2];
  const behind: number = Math.min(...points.map(([, , z]) => z));
  console.log([
    `${name}: asked ${body.bustPointWidth.toFixed(1)}, foremost skin ${(2 * foremost[0]).toFixed(1)}, reader ${typeof read === "number" ? read.toFixed(1) : read}`,
    `  the law's point lies at ${(360 * law / COUNT).toFixed(1)} degrees round the bones and ${(foremost[2] - front[law]![2]).toFixed(1)} behind the foremost skin`,
    `  middle of the law ${tube.frame(place).origin[2].toFixed(1)}, middle of the reader ${((behind + sternum) / 2).toFixed(1)}, breastbone ${sternum.toFixed(1)} and ${(foremost[2] - sternum).toFixed(1)} behind the foremost skin, back ${behind.toFixed(1)}`,
    `  skin, left/forward: ${front.filter((_, i) => i % 8 === 0).map(([x, , z]) => `${x.toFixed(0)}/${z.toFixed(0)}`).join(" ")}`,
    `  ribs ${tube.ribs?.(place).toFixed(1)} for ${body.chestBreadth}, skin ${(2 * Math.max(...front.map(([x]) => x))).toFixed(1)}`,
    `  laid in ${time.toFixed(0)} ms: ${effort!.fits} fits of the trunk, ${effort!.rounds} rounds, ${effort!.trials} chests`,
    ...notes.map(({ detail }) => `  ${detail}`),
  ].join("\n"));
}

const [first, ...rest]: string[] = process.argv.slice(2);
const names: readonly string[] = first === "--profile" ? rest : [first!, ...rest];
if (first === "--profile") tellHumanProfile(() => names.forEach(tell));
else names.forEach(tell);
