import { AutoMovieEngineSwingTwistRange } from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistRange,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

export function test_engine_kinematics_swing_twist_range(): void {
  const findings: string[] = [];
  const axes: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };
  const joint: IAutoMovieJointRotationFrame = {
    axes,
    frame: { twist: { sign: -1, neutral: 10 } },
  };

  /** Collect whole scenarios without converting their thrown errors to passes. */
  function scenario(label: string, task: () => void): void {
    try {
      task();
    } catch (error) {
      findings.push(`${label}: ${String(error)}`);
    }
  }

  /** Compose these two cardinal factors directly, without a production helper. */
  function rotation(flexion: number, twist: number): IAutoMovieQuaternion {
    const f: number = (flexion * Math.PI) / 360;
    const t: number = (twist * Math.PI) / 360;
    return {
      x: Math.sin(f) * Math.cos(t),
      y: -Math.sin(f) * Math.sin(t),
      z: Math.cos(f) * Math.sin(t),
      w: Math.cos(f) * Math.cos(t),
    };
  }

  /** Admit observed finite coordinates before comparing their physical values. */
  function physical(
    label: string,
    reading: IAutoMovieSwingTwistRange.IReading,
    flexion: number,
    twist: number,
    expectedTwist: number = 10 - twist,
  ): void {
    const radians: number = (flexion * Math.PI) / 180;
    if (
      !(
        nclose(reading.direction.x, 0) &&
        nclose(reading.direction.y, -Math.sin(radians)) &&
        nclose(reading.direction.z, Math.cos(radians)) &&
        nclose(
          Math.hypot(
            reading.direction.x,
            reading.direction.y,
            reading.direction.z,
          ),
          1,
        ) &&
        nclose(reading.swing, Math.abs(flexion)) &&
        nclose(reading.twist, expectedTwist) &&
        (flexion === 0 || nclose(reading.azimuth, flexion > 0 ? -90 : 90))
      )
    )
      findings.push(
        `${label}: physical direction, swing or clinical twist differs`,
      );
  }

  const read = AutoMovieEngineSwingTwistRange.prepareRead(joint);
  scenario("immutable prepared numerical readings", (): void => {
    const a: IAutoMovieSwingTwistRange.IReading = read(rotation(0, 30));
    const b: IAutoMovieSwingTwistRange.IReading = read(rotation(20, -15));
    const restored: IAutoMovieSwingTwistRange.IReading = read(rotation(0, 30));
    physical("A", a, 0, 30);
    physical("B", b, 20, -15);
    physical("restored A", restored, 0, 30);
    if (
      !(
        a !== b &&
        a !== restored &&
        a.direction !== b.direction &&
        a.direction !== restored.direction
      )
    )
      findings.push("prepared readings or directions share returned ownership");
    a.direction.y = 999;
    a.twist = 1234;
    const sign: IAutoMovieQuaternion = rotation(0, 30);
    physical(
      "opposite quaternion sign",
      read({ x: -sign.x, y: -sign.y, z: -sign.z, w: -sign.w }),
      0,
      30,
    );
    physical("earlier B remains owned", b, 20, -15);
    if (!(a.direction.y === 999 && a.twist === 1234))
      findings.push("a later read repaired caller-owned earlier output");
  });

  scenario("clinical twist wraps at the half turn", (): void => {
    physical("before the cut", read(rotation(0, -169)), 0, -169, 179);
    physical("at the cut", read(rotation(0, -170)), 0, -170, -180);
    physical("after the cut", read(rotation(0, -171)), 0, -171, -179);
  });

  scenario("preparation refuses an invalid axis", (): void => {
    const invalid: IAutoMovieJointRotationFrame = {
      ...joint,
      axes: { ...axes, flexion: { x: 0, y: 0, z: 0 } },
    };
    if (
      !throwsError(
        () => AutoMovieEngineSwingTwistRange.prepareRead(invalid),
        "swingTwistRange axes.flexion must have non-zero length",
      )
    )
      findings.push("preparation accepted a zero flexion axis");
    physical("original reader stays valid", read(rotation(0, 30)), 0, 30);
  });

  assert.deepEqual(findings, [], "swing/twist preparation remains operation-owned");
}
