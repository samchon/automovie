import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanArmObstacleBones } from "../../arm-clearance/obstacles/readHumanArmObstacleBones";
import { prepareMotionHumanAuditDepths } from "../../collider-audit/prepareMotionHumanAuditDepths";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { prepareBeyond } from "./prepareBeyond";
import { prepareCentre } from "./prepareCentre";

describe("prepareBeyond", () => {
  test("finds no probe beyond its reference where the parts' bounding spheres stay apart", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const m: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
    const obstacles: Set<AutoMovieHumanoidBone> = new Set(readHumanArmObstacleBones());
    const standing: IAutoMovieMotionHumanPosture = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    const place = prepareHumanColliderPlacement(body);
    const pose = preparePoseBones(body);
    const resolve = prepareResolveHumanPosture(body);
    const centres = m.parts.map(prepareCentre);
    const depths = m.parts.map((part) => prepareMotionHumanAuditDepths(part.shapes));
    const beyond = m.parts.map((_, i) =>
      m.parts.map((__, j) => (m.related[i]![j] ? undefined : prepareBeyond(m, i, j))),
    );
    // The right arm swept over shoulder flexion, abduction and elbow flexion,
    // read against every unrelated trunk or leg obstacle part.
    let apart: number = 0;
    let meeting: number = 0;
    let deepest: number = -Infinity;
    for (const flexion of [-40, 0, 40, 80, 120, 160])
      for (const abduction of [-20, 0, 30, 60, 90])
        for (const elbow of [0, 45, 90, 135]) {
          const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] = place(
            pose(
              resolve({
                ...standing,
                joints: {
                  ...standing.joints,
                  rightUpperArm: [flexion, abduction, 0],
                  rightLowerArm: [elbow, 0, 0],
                },
              }).pose,
            ),
          );
          for (let i: number = 0; i < placed.length; ++i) {
            if (!m.arms.right[i]) continue;
            for (let j: number = 0; j < placed.length; ++j) {
              if (m.related[i]![j] || m.arms.right[j] || !obstacles.has(placed[j]!.bone)) continue;
              const gap: number =
                AutoMovieEngineVector3.distance(centres[i]!(placed[i]!), centres[j]!(placed[j]!)) -
                m.parts[i]!.radius -
                m.parts[j]!.radius;
              if (gap < 0) {
                ++meeting;
                continue;
              }
              ++apart;
              for (const [a, b] of [[i, j], [j, i]] as const)
                for (const value of beyond[a]![b]!(placed[a]!, depths[b]!(placed[b]!)))
                  deepest = Math.max(deepest, value);
            }
          }
        }
    // The sweep holds both kinds of pair, so the bound is not vacuous.
    assert.ok(apart > 0 && meeting > 0);
    assert.ok(deepest <= 0);
  });
});
