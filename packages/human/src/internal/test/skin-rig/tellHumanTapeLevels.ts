/**
 * Print where a trunk stands out before and behind, and how long a tape round it is, from the hips to the armpits, in millimetres. The
 * level of the drawn bust is marked, so a tailor's landmark that is sought as an extreme can be held against it.
 *
 * Run
 * `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/source.ts src/internal/test/skin-rig/tellHumanTapeLevels.ts hana`
 * from packages/human. It reads the trunk alone, without legs, arms and skin mesh.
 */
import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_LUMBAR_SHARE } from "../../kinematics/skeleton-law/HUMAN_LUMBAR_SHARE";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";

/** Way between two levels, in bones, some 10 mm on an adult. */
const STEP: number = 0.1;
const TURN: number = 5;
const hullOf = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");

function tell(name: string): void {
  const params: IAutoMovieHumanParameters | undefined =
    HUMAN_TEST_PEOPLE[name as keyof typeof HUMAN_TEST_PEOPLE]?.params ?? HUMAN_CAST[name]?.parameters;
  if (!params) throw new RangeError(`Nobody is called ${name}.`);
  const joints = humanCanonicalJointsOf(params);
  const { form, tube } = layHumanTrunk(joints, humanBodyAnatomyResolve(params), []);
  const [hips, neck, spine, arm]: number[] = ["hips", "neck", "spine", "leftUpperArm"].map((joint) => joints[joint]![1]);
  console.log(`${name}: hips ${hips!.toFixed(0)}, crest ${((hips! + spine!) / 2).toFixed(0)}, ribs ${
    (hips! + HUMAN_LUMBAR_SHARE * (neck! - hips!)).toFixed(0)}, arm ${arm!.toFixed(0)}, neck ${neck!.toFixed(0)}, bust at place ${
    form.breast?.place.toFixed(2)}`);
  for (let place: number = tube.placeOf(joints.hips!) ?? 0; ; place += STEP) {
    const ring: AutoMovieVector3Tuple[] = Array.from({ length: 360 / TURN }, (_, i) => tube.at(place, TURN * i));
    const [front, back]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [
      ring.reduce((far, one) => (one[2] > far[2] ? one : far)), ring.reduce((far, one) => (one[2] < far[2] ? one : far)),
    ];
    if (front[1] > arm!) break;
    const hull = hullOf(ring.map(([x, , z]) => ({ x, y: z })));
    const girth: number = hull.reduce((sum, a, i) => {
      const b = hull[(i + 1) % hull.length]!;
      return sum + Math.hypot(b.x - a.x, b.y - a.y);
    }, 0);
    console.log(`  ${place.toFixed(2)}${Math.abs(place - (form.breast?.place ?? -9)) <= STEP / 2 ? " BUST" : ""}: front ${
      front[2].toFixed(1)} at height ${front[1].toFixed(0)}, back ${back[2].toFixed(1)} at ${back[1].toFixed(0)}, tape ${girth.toFixed(0)}`);
  }
}

process.argv.slice(2).forEach(tell);
