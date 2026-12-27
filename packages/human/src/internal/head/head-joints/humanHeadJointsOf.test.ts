import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanSkeletonLaw } from "../IHumanSkeletonLaw";
import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { resolveHumanEyeGlobe } from "../eye-globe/resolveHumanEyeGlobe";
import { humanHeadAnatomyResolve } from "../head-anatomy/humanHeadAnatomyResolve";
import { humanHeadLandmarksOf } from "../head-landmarks/humanHeadLandmarksOf";
import { humanHeadMidlineOf } from "../head-landmarks/humanHeadMidlineOf";
import { humanHeadJointsOf } from "./humanHeadJointsOf";

const DEGREE: number = 180 / Math.PI;

/** Distance from `a` to `b` and the angle of the line between them over the horizontal, degrees. */
function line(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): [number, number] {
  const [x, y] = [b[0] - a[0], b[1] - a[1]];
  return [AutoMovieGeometryMath.hypot(x, y), AutoMovieGeometryMath.atan2(y, x) * DEGREE];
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
  // Gordon et al. (1989), headboard means. Read the two offsets from tragion in mm.
  const [meanLength, orbit, chin, eyeShare] = measures.sex === "female"
    ? [187.2, 78.7, 75.9, 41.3 / 47.5] as const
    : [197.1, 81.9, 83.5, 43.7 / 49.9] as const;
  const place = (change: Partial<IAutoMovieHumanHeadIdentity> = {}): IHumanSkeletonLaw.IHead =>
    humanHeadJointsOf(measures, { ...head, ...change });
  const joints: IHumanSkeletonLaw.IHead = place();
  const cervicale: AutoMovieVector3Tuple = [measures.cervicaleForward, measures.cervicaleHeight, 0];

  test("reaches the neck's joint 0.55 of the way to the breastbone's notch, turned up 8 degrees", () => {
    const [apart, down]: [number, number] = [(measures.sex === "female" ? 0.344 : 0.353) * measures.biacromialBreadth, measures.cervicaleHeight - measures.suprasternaleHeight];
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
    near(reach, 0.31 * orbit / meanLength * head.length, "reach");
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
      eyeShare, "the survey's share of the way up to the sellion");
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
    // Changing length alone also changes the inferred depth and breadth.
    // A fixed mean tragion-to-menton share would ignore the other chords.
    for (const [identity, frame] of [[head, joints], [{ ...head, length: head.length + more }, longer]] as const) {
      const face = humanHeadLandmarksOf(measures, identity, frame);
      near(frame.chin[0], face.menton[0], "menton ahead");
      near(frame.chin[1], face.menton[1], "menton height");
      const [depth, width] = measures.sex === "female"
        ? [118.9 / 187.3, 139 / 145.8] as const
        : [126.7 / 198.3, 147.9 / 152.3] as const;
      const half = (identity.bitragionBreadth ?? width * identity.length * identity.cephalicIndex / 100) / 2;
      const chord = identity.tragionNasionDepth ?? depth * identity.length;
      const rise = face.nasion[1] - frame.tragion[1];
      const projected = Math.sqrt(chord * chord - half * half - rise * rise);
      near(frame.chin[0] - frame.tragion[0], projected + face.menton[0] - face.nasion[0], "sagittal reach");
    }
    const wider: IHumanSkeletonLaw.IHead =
      place({ face: { ...head.face, intercanthalWidth: head.face.intercanthalWidth + 4 } });
    near(wider.eyes.left.centre[2] - joints.eyes.left.centre[2], 2, "eye");
    assert.deepEqual(wider.skull, joints.skull);
  });

  test("scales the measured jaw with the head and preserves fixed chords when only length changes", () => {
    // Reconstruct a head with Gordon's mean horizontal reach. N lies
    // 20 mm ahead of Me and T is 95 mm above Me in this profile.
    const height = Math.sqrt(120 * 120 - 20 * 20);
    const reach = chin * head.length / meanLength;
    const depth = AutoMovieGeometryMath.hypot(70, height - 95, reach + 20);
    const draw = (scale: number, length: number) => {
      const change = {
        length, height: 220 * scale, faceHeight: 120 * scale, tragionTopOfHead: 125 * scale,
        glabellaAheadOfNasion: 2 * scale, subnasaleAheadOfGlabella: 3 * scale,
        pogonionAheadOfGlabella: -7 * scale, pogonionAboveMenton: 15 * scale,
        bitragionBreadth: 140 * scale, tragionNasionDepth: depth * scale,
        face: { ...head.face, nose: { ...head.face.nose, height: 55 * scale } },
      };
      const frame = place(change);
      const [x, y] = frame.tragion;
      const end: AutoMovieVector3Tuple = [x + reach * scale, y - 95 * scale, 0];
      near(frame.chin[0], end[0], "measured reach");
      near(frame.chin[1], end[1], "measured drop");
      near(line(frame.jaw, frame.chin)[1], line(frame.jaw, end)[1], "jaw direction");
      return frame.chin[0] - x;
    };
    const more = 0.02 * head.length;
    const base = draw(1, head.length);
    near(draw(1, head.length + more), base, "fixed measurements");
    near(draw(1 + more / head.length, head.length + more) - base, more * chin / meanLength, "scaled measurements");
  });
});
