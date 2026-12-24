import assert from "node:assert/strict";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSkeletonLaw,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanBodyPlacesCervicale } from "../../body-anatomy/body-places/humanBodyPlacesCervicale";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import { humanHeadAnatomyResolve } from "../head-anatomy/humanHeadAnatomyResolve";
import { humanHeadLandmarksOf } from "../head-landmarks/humanHeadLandmarksOf";
import { humanHeadMidlineOf } from "../head-landmarks/humanHeadMidlineOf";
import { HUMAN_HEADBOARD_MEANS } from "../head-prior/HUMAN_HEADBOARD_MEANS";
import { humanHeadJointsOf } from "./humanHeadJointsOf";

interface IPlaced {
  measures: IAutoMovieHumanBodyMeasures;
  head: IAutoMovieHumanHeadIdentity;
  joints: IAutoMovieHumanSkeletonLaw.IHead;
}

function place(change: (params: IAutoMovieHumanParameters) => void = (): void => {}): IPlaced {
  const params: IAutoMovieHumanParameters = createHumanParameterExample();
  params.body.anatomy.sex = "male";
  params.head!.tragionTopOfHead = 130;
  change(params);
  const measures: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve(params, measures);
  return { measures, head, joints: humanHeadJointsOf(measures, head) };
}

const DEGREE: number = 180 / Math.PI;

const [WOMAN, MAN] = HUMAN_HEADBOARD_MEANS;

/** Distance from `a` to `b` and the angle of the line between them over the horizontal, degrees. */
function line(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): [number, number] {
  const [x, y] = [b[0] - a[0], b[1] - a[1]];
  return [Math.hypot(x, y), Math.atan2(y, x) * DEGREE];
}

function near(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} vs ${expected}`);
}

describe("humanHeadJointsOf", () => {
  const { measures, head, joints }: IPlaced = place();

  test("reaches the neck's joint 0.55 of the way to the breastbone's notch, turned up 8 degrees", () => {
    const cervicale: AutoMovieVector3Tuple = [humanBodyPlacesCervicale(measures), measures.cervicaleHeight, 0];
    const notch: AutoMovieVector3Tuple = [
      cervicale[0] + 0.2736 * measures.neckBaseCircumference, measures.suprasternaleHeight, 0,
    ];
    const [whole, slope] = line(cervicale, notch);
    const [reach, rise] = line(cervicale, joints.neck);
    near(reach, 0.55 * whole, "reach");
    near(rise, slope + 8, "rise");
  });

  test("stands tragion at its own drop under the vertex, 48.9 degrees up from cervicale", () => {
    near(joints.tragion[1], measures.stature - 130, "height");
    const [, rise] = line([humanBodyPlacesCervicale(measures), measures.cervicaleHeight, 0], joints.tragion);
    near(rise, 48.9, "rise");
    const forward: IPlaced = place((params): void => { params.body.anatomy.craniovertebralAngle = 40; });
    near(line([humanBodyPlacesCervicale(measures), measures.cervicaleHeight, 0], forward.joints.tragion)[1], 40, "own rise");
    near(forward.joints.tragion[1], joints.tragion[1], "same height");
  });

  test("seats the skull behind and below tragion and the atlas six sevenths up the neck", () => {
    const [reach, rise] = line(joints.tragion, joints.skull);
    near(reach, 0.31 * MAN.infraorbitaleAhead / MAN.headLength * head.length, "reach");
    near(rise, -117, "rise");
    const [whole] = line(joints.neck, joints.skull);
    near(line(joints.neck, joints.atlas)[0], 6 / 7 * whole, "atlas");
    assert.deepEqual(joints.crown, [joints.skull[0], measures.stature, 0]);
  });

  test("hangs the jaw 13 mm of a mean head ahead of tragion and ends it at the head's height", () => {
    near(line(joints.tragion, joints.jaw)[0], 13 * head.length / MAN.headLength, "hinge");
    assert.ok(joints.jaw[0] > joints.tragion[0] && joints.jaw[1] > joints.tragion[1]);
    near(joints.chin[1], measures.stature - head.height, "chin");
  });

  test("seats each eye at the middle of its own fissure", () => {
    // Half of the 34 mm between the eyes plus each fissure, 29 and 31 mm.
    near(joints.eyes.left.centre[2], 31.5, "left");
    near(joints.eyes.right.centre[2], -32.5, "right");
    for (const { centre, front } of [joints.eyes.left, joints.eyes.right]) {
      near(front[0] - centre[0], 12, "globe");
      assert.equal(front[1], centre[1]);
      assert.equal(front[2], centre[2]);
    }
    const apart: IPlaced = place((params): void => { params.head!.interpupillaryDistance = 62; });
    near(apart.joints.eyes.left.centre[2], 31, "left by the pupils");
    near(apart.joints.eyes.right.centre[2], -31, "right by the pupils");
  });

  test("hangs the eyes under the person's own nasion", () => {
    const { n } = humanHeadMidlineOf(measures, head);
    near(n - joints.eyes.left.centre[1], (MAN.ectocanthus[1] - MAN.sellion[1]) / MAN.menton[1] * head.height, "men's share of the head");
    const own: IPlaced = place((params): void => { params.head!.exocanthionBelowNasion = 3; });
    near(n - own.joints.eyes.left.centre[1], 3, "own drop");
    assert.deepEqual(own.joints.tragion, joints.tragion);
  });

  test("seats the cornea behind the person's own nasion and leaves the ear and the skull", () => {
    const deep: IPlaced = place((params): void => { params.head!.corneaBehindNasion = 14; });
    const long: IPlaced = place((params): void => {
      Object.assign(params.head!, { tragionNasionDepth: 135, bitragionBreadth: 140, corneaBehindNasion: 8.5 });
    });
    for (const [person, behind] of [[deep, 14], [long, 8.5]] as const) {
      const [nasion] = humanHeadLandmarksOf(person.measures, person.head, person.joints).nasion;
      for (const { front } of [person.joints.eyes.left, person.joints.eyes.right])
        near(nasion - front[0], behind, "cornea");
      assert.deepEqual(person.joints.tragion, joints.tragion);
      assert.deepEqual(person.joints.skull, joints.skull);
      assert.deepEqual(person.joints.jaw, joints.jaw);
    }
  });

  test("moves only the joints that read a changed measure", () => {
    const longer: IPlaced = place((params): void => { params.head!.length = 205; });
    assert.deepEqual(longer.joints.neck, joints.neck);
    assert.deepEqual(longer.joints.tragion, joints.tragion);
    near(longer.joints.chin[0] - joints.chin[0], 20 * (MAN.menton[0] - MAN.tragion[0]) / MAN.headLength, "chin");
    const wider: IPlaced = place((params): void => { params.head!.face!.intercanthalWidth = 38; });
    near(wider.joints.eyes.left.centre[2] - joints.eyes.left.centre[2], 2, "eye");
    assert.deepEqual(wider.joints.skull, joints.skull);
  });

  test("places a woman's and a man's face by their own survey", () => {
    const woman: IPlaced = place((params): void => { params.body.anatomy.sex = "female"; });
    near(line(woman.joints.tragion, woman.joints.skull)[0], 0.31 * WOMAN.infraorbitaleAhead / WOMAN.headLength * head.length, "skull");
  });
});
