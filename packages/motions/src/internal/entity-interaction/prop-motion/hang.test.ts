import { AutoMovieEnginePhysics, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanSheath, IAutoMoviePhysicalSegment, IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFixture } from "../../../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { hang as propHang } from "./hang";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

/** Assert a condition, naming the check. */
function predicate(title: string, condition: boolean): void {
  assert.ok(condition, title);
}

/**
 * A carrier's hang at its wearer's own hip
 * (`propHang`): the mouth on the belt line, out to
 * the hip's side turned ahead, beyond the pelvis's colliders by the room, so
 * one authored hang fits a narrow and a broad pelvis alike. Guards the fixed
 * hips offset that laid m2's knife hand in its pelvis.
 *
 * Scenarios, a right-hip sheath canted 15 degrees on two stored people:
 *
 * 1. The mouth's height above the hip joint is the belt line, its horizontal
 *    direction from the joint the right side turned the asked degrees ahead.
 * 2. The mouth stands the room beyond the farthest point of the hips' colliders in
 *    that direction, and so farther out on the broader pelvis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the hang's three placements, the bodies and the defect the helper replaced.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public helper on two stored profiles and places the carrier's own mouth by the frame it returns.
 * @evidence contracts/development/testing.md#independent-expectations The height and the direction are the asked numbers; the pelvis's extent is the largest projection of the hips' hull points and box corners in the bone's frame, read without the engine's support function.
 */
describe("handling sheath hang", () => {
  test("a carrier's hang at its wearer's own hip", async () => {
    const half: number = (15 * Math.PI) / 360;
    const hang: IAutoMovieMotionHumanSheath.IHang = {
      side: "right",
      height: 0.05,
      ahead: 30,
      room: 0.085,
      mouth: { x: 0, y: 0.25, z: 0 },
      rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) },
    };
    const turn: number = (hang.ahead * Math.PI) / 180;
    const direction: IAutoMovieVector3 = {
      x: -Math.cos(turn),
      y: 0,
      z: Math.sin(turn),
    };
    const reached: number[] = [];
    for (const name of ["f-small", "m-average"] as const) {
      const stored: IHumanFixture = await humanFixture(name);
      const frame: IAutoMovieRigidTransform = propHang(
        stored,
        hang,
      );
      const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        hang.mouth,
      );
      const mouth: IAutoMovieVector3 = {
        x: frame.position.x + turned.x,
        y: frame.position.y + turned.y,
        z: frame.position.z + turned.z,
      };

      // 1. The belt line and the direction.
      predicate(
        `${name}: the mouth is on the belt line`,
        nclose(mouth.y, hang.height, 1e-9),
      );
      const out: number = Math.hypot(mouth.x, mouth.z);
      predicate(
        `${name}: the mouth stands the asked way out`,
        nclose(mouth.x / out, direction.x, 1e-9) &&
          nclose(mouth.z / out, direction.z, 1e-9),
      );

      // 2. The room beyond the pelvis.
      const hips: IAutoMoviePhysicalSegment = stored.profile.segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === "hips",
      )!;
      const extent: number = Math.max(
        ...hips.shapes.flatMap((shape: IAutoMoviePhysicalShape): number[] =>
          corners(shape).map((local: IAutoMovieVector3): number => {
            const inShape: IAutoMovieVector3 =
              AutoMovieEngineQuaternion.rotateVector(
                shape.transform.rotation,
                local,
              );
            const inBone: IAutoMovieVector3 =
              AutoMovieEngineQuaternion.rotateVector(hips.neutral.rotation, {
                x: shape.transform.position.x + inShape.x,
                y: shape.transform.position.y + inShape.y,
                z: shape.transform.position.z + inShape.z,
              });
            return inBone.x * direction.x + inBone.z * direction.z;
          }),
        ),
      );
      predicate(
        `${name}: the mouth stands the room off the pelvis`,
        nclose(out, extent + hang.room, 1e-9),
      );
      reached.push(out);
    }
    predicate(
      "the broader pelvis hangs the mouth farther out",
      reached[1]! > reached[0]!,
    );
  });


  /**
   * The points of a hull or a box whose projections bound the shape in any
   * direction, in the shape's own frame (`physicalShapeCore`, which has no
   * rounding to add for these two kinds).
   */
  function corners(shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] {
    if (shape.kind !== "hull" && shape.kind !== "box")
      throw new Error(
        `The hips carry a ${shape.kind}, which this test reads not`,
      );
    return AutoMovieEnginePhysics.physicalShapeCore(shape);
  }
});
