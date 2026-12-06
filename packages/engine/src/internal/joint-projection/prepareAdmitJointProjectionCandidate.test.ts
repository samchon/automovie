import type { IAutoMovieJointPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import { prepareAdmitJointProjectionCandidate } from "./prepareAdmitJointProjectionCandidate";

function axis(read: "flexion" | "twist"): IClinicalAxis {
  return {
    read: (joint: IAutoMovieJointPose): number | null => joint[read],
    moved: (joint: IAutoMovieJointPose, value: number): IAutoMovieJointPose => ({ ...joint, [read]: value }),
    direction: () => ({ x: 0, y: 0, z: 1 }),
    // A clinical reading that runs opposite to the rig.
    clinical: (angle: number): number => -angle,
    rig: (clinical: number | null): number | null => (clinical === null ? null : -clinical),
    zero: 0,
    half: 180,
  };
}

const REFERENCE: IAutoMovieJointPose = { bone: "leftUpperArm", flexion: 1, abduction: 2, twist: 3 };

function record(seen: [IJointClamp, IAutoMovieJointPose][]): IJointProjectionClamp {
  const clamp: IJointClamp = (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
  return {
    props: { clamp },
    initial: clamp,
    nativeInitial: true,
    admit: (used: IJointClamp, joint: IAutoMovieJointPose): IAutoMovieJointPose => {
      seen.push([used, joint]);
      return { ...joint, abduction: 0 };
    },
    reference: REFERENCE,
  };
}

describe("prepareAdmitJointProjectionCandidate", () => {
  test("moves one axis of the reference to the clinical value and admits it through the props' clamp", () => {
    const seen: [IJointClamp, IAutoMovieJointPose][] = [];
    const clamp = record(seen);
    const admitted = prepareAdmitJointProjectionCandidate(axis("flexion"), undefined)(clamp, 30, 99);
    assert.deepEqual(admitted, { ...REFERENCE, flexion: -30, abduction: 0 });
    assert.equal(seen.length, 1);
    assert.equal(seen[0]![0], clamp.props.clamp);
    assert.deepEqual(seen[0]![1], { ...REFERENCE, flexion: -30 });
  });

  test("moves a second axis by the second coordinate", () => {
    const admitted = prepareAdmitJointProjectionCandidate(axis("flexion"), axis("twist"))(record([]), 30, -45);
    assert.deepEqual(admitted, { ...REFERENCE, flexion: -30, abduction: 0, twist: 45 });
  });
});
