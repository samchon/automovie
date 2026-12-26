import assert from "node:assert/strict";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanSkeletonLaw } from "../IHumanSkeletonLaw";
import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../eye-globe/resolveHumanEyeGlobe";
import { humanHeadAnatomyResolve } from "../head-anatomy/humanHeadAnatomyResolve";
import { humanHeadLandmarksOf } from "../head-landmarks/humanHeadLandmarksOf";
import { humanHeadMidlineOf } from "../head-landmarks/humanHeadMidlineOf";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { humanHeadJointsOf } from "./humanHeadJointsOf";

const DEGREE: number = 180 / Math.PI;

/** Distance from `a` to `b` and the angle of the line between them over the horizontal, degrees. */
function line(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): [number, number] {
  const [x, y] = [b[0] - a[0], b[1] - a[1]];
  return [Math.hypot(x, y), Math.atan2(y, x) * DEGREE];
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} vs ${expected}`);
}

describe.each(Object.entries(HUMAN_TEST_PEOPLE))("humanHeadJointsOf %s", (_name, person): void => {
  const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(person.params);
  // The places of the ear and the eyes that a person may state are stated by each test itself.
  const head: IAutoMovieHumanHeadIdentity = { ...humanHeadAnatomyResolve(person.params, measures) };
  delete head.exocanthionBelowNasion;
  delete head.interpupillaryDistance;
  delete head.corneaBehindNasion;
  head.tragionTopOfHead = 0.56 * head.height;
  const mean: (typeof HUMAN_HEADBOARD_MEANS)[0 | 1] = HUMAN_HEADBOARD_MEANS[measures.sex === "female" ? 0 : 1];
  const meanLength: number = HUMAN_MEASURE_TABLE[measures.sex].headLength[0]!;
  const place = (change: Partial<IAutoMovieHumanHeadIdentity> = {}): IHumanSkeletonLaw.IHead =>
    humanHeadJointsOf(measures, { ...head, ...change });
  const joints: IHumanSkeletonLaw.IHead = place();
  const cervicale: AutoMovieVector3Tuple = [measures.cervicaleForward, measures.cervicaleHeight, 0];

  test("reaches the neck's joint 0.55 of the way to the breastbone's notch, turned up 8 degrees", () => {
    const [apart, down]: [number, number] = [(measures.sex === "female" ? 0.318 : 0.353) * measures.biacromialBreadth, measures.cervicaleHeight - measures.suprasternaleHeight];
    const notch: AutoMovieVector3Tuple = [
      cervicale[0] + Math.sqrt(apart * apart - down * down), measures.suprasternaleHeight, 0,
    ];
    const [whole, slope] = line(cervicale, notch);
    near(whole, apart, "breastbone's notch");
    const [reach, rise] = line(cervicale, joints.neck);
    near(reach, 0.55 * whole, "reach");
    near(rise, slope + 8, "rise");
  });

  test("stands tragion at its own drop under the vertex, up from cervicale at the person's own angle", () => {
    near(joints.tragion[1], measures.stature - head.tragionTopOfHead!, "height");
    near(line(cervicale, joints.tragion)[1], measures.craniovertebralAngle, "rise");
    const forward: IHumanSkeletonLaw.IHead =
      humanHeadJointsOf({ ...measures, craniovertebralAngle: 40 }, head);
    near(line(cervicale, forward.tragion)[1], 40, "own rise");
    near(forward.tragion[1], joints.tragion[1], "same height");
  });

  test("seats the skull behind and below tragion and the atlas six sevenths up the neck", () => {
    const [reach, rise] = line(joints.tragion, joints.skull);
    near(reach, 0.31 * mean.infraorbitaleAhead / meanLength * head.length, "reach");
    near(rise, -117, "rise");
    const [whole] = line(joints.neck, joints.skull);
    near(line(joints.neck, joints.atlas)[0], 6 / 7 * whole, "atlas");
    assert.deepEqual(joints.crown, [joints.skull[0], measures.stature, 0]);
  });

  test("opens the jaw about a point below its hinge and ends it at the head's height", () => {
    const size: number = head.length / meanLength;
    const hinge: AutoMovieVector3Tuple = [joints.jaw[0] + 0.2 * size, joints.jaw[1] + 32.4 * size, 0];
    near(line(joints.tragion, hinge)[0], 13 * size, "hinge");
    assert.ok(hinge[0] > joints.tragion[0] && hinge[1] > joints.tragion[1]);
    near(joints.chin[1], measures.stature - head.height, "chin");
  });

  test("seats each eye at the middle of its own fissure", () => {
    const { intercanthalWidth, eyePair: { left, right } } = head.face;
    // Two eyes that are given apart stay apart.
    const { eyes } = place({
      face: { ...head.face, eyePair: { left, right: { ...right, palpebralFissureLength: 1.06 * right.palpebralFissureLength } } },
    });
    near(eyes.left.centre[2], (intercanthalWidth + left.palpebralFissureLength) / 2, "left");
    near(eyes.right.centre[2], -(intercanthalWidth + 1.06 * right.palpebralFissureLength) / 2, "right");
    const large: IHumanSkeletonLaw.IHead = place({
      face: { ...head.face, eyeGlobe: { left: { axialLength: 26 }, right: { axialLength: 26 } } },
    });
    const deep = ({ centre, front }: IHumanSkeletonLaw.IEye): number => front[0] - centre[0];
    for (const side of ["left", "right"] as const) {
      near(deep(large.eyes[side]), humanEyeGlobeDerive(resolveHumanEyeGlobe({ axialLength: 26 })).apex, "own globe");
      assert.deepEqual(large.eyes[side].front, joints.eyes[side].front);
      near(deep(eyes[side]), humanEyeGlobeDerive(resolveHumanEyeGlobe(head.face.eyeGlobe?.[side])).apex, "globe");
    }
    for (const { centre, front } of [eyes.left, eyes.right]) {
      assert.equal(front[1], centre[1]);
      assert.equal(front[2], centre[2]);
    }
    const apart: IHumanSkeletonLaw.IHead = place({ interpupillaryDistance: 62 });
    near(apart.eyes.left.centre[2], 31, "left by the pupils");
    near(apart.eyes.right.centre[2], -31, "right by the pupils");
  });

  test("stands the eyes on the person's own nose", () => {
    const { n, sn, root } = humanHeadMidlineOf(measures, head);
    near((joints.eyes.left.centre[1] - sn) / (root - sn),
      (mean.subnasale[1] - mean.ectocanthus[1]) / (mean.subnasale[1] - mean.sellion[1]), "the survey's share of the way up to the sellion");
    const own: IHumanSkeletonLaw.IHead = place({ exocanthionBelowNasion: 3 });
    near(n - own.eyes.left.centre[1], 3, "own drop");
    assert.deepEqual(own.tragion, joints.tragion);
  });

  test("seats the cornea behind the person's own nasion and leaves the ear and the skull", () => {
    const people: readonly (readonly [cornea: number, change: Partial<IAutoMovieHumanHeadIdentity>])[] = [
      [14, { corneaBehindNasion: 14 }],
      // Where nobody measured it, the root of the nose stands 0.28 of the nose's length before the cornea (Byrd and Hobar 1993).
      [14, { nasalBridgeLength: 50 }],
      [8.5, { tragionNasionDepth: 0.73 * head.length, bitragionBreadth: 0.757 * head.length, corneaBehindNasion: 8.5 }],
    ];
    for (const [cornea, change] of people) {
      const own: IHumanSkeletonLaw.IHead = place(change);
      const [nasion] = humanHeadLandmarksOf(measures, { ...head, ...change }, own).nasion;
      for (const { front } of [own.eyes.left, own.eyes.right])
        near(nasion - front[0], cornea, "cornea");
      assert.deepEqual(own.tragion, joints.tragion);
      assert.deepEqual(own.skull, joints.skull);
      assert.deepEqual(own.jaw, joints.jaw);
    }
  });

  test("moves only the joints that read a changed measure", () => {
    const more: number = 0.02 * head.length;
    const longer: IHumanSkeletonLaw.IHead = place({ length: head.length + more });
    assert.deepEqual(longer.neck, joints.neck);
    assert.deepEqual(longer.tragion, joints.tragion);
    near(longer.chin[0] - joints.chin[0], more * (mean.menton[0] - mean.tragion[0]) / meanLength, "chin");
    const wider: IHumanSkeletonLaw.IHead =
      place({ face: { ...head.face, intercanthalWidth: head.face.intercanthalWidth + 4 } });
    near(wider.eyes.left.centre[2] - joints.eyes.left.centre[2], 2, "eye");
    assert.deepEqual(wider.skull, joints.skull);
  });
});
