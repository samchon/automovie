import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { auditStanceMotion } from "../../../../tooling/test-runner/src/support/motions/auditStanceMotion";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A fixed ground plane carries its heel pivot, shape clearance and footprint.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Separates a rotating held heel, tangent drift, normal offset, and the projected bearing outline.
 * @evidence contracts/development/testing.md#behavioral-verification Reads a fixed ground contact through public performance display and reports support limits through public verdicts.
 * @evidence contracts/development/testing.md#independent-expectations A rigid plane transform preserves the held heel, tangent translation, and differences of normal collider depth. Rotating the plane with the sole keeps the uphill toe in the bearing outline.
 */
export async function test_motions_audit_inclined_ground_support(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, { hold: 1 });
  const stood: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanEveryday.stand(
    context,
  );
  const standing: IAutoMovieResolvedBones = auditStanceMotion(body).bones(SUBJECT)(
    0,
  );
  const heel: IAutoMovieVector3 = socket(standing, "heelRight");
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0.7, z: 2 },
    rotation: pitch(-10),
  };
  const support: IAutoMovieMotionHumanContactWindowGround = {
    kind: "ground",
    frame,
  };
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(frame);
  const plant: IAutoMovieMotionHumanContactWindow = {
    part: "rightFoot",
    kind: "plant",
    socket: "heel",
    support,
    start: 0,
    end: 1,
  };
  const pivot: IAutoMovieMotionHumanContactWindow = { ...plant, kind: "pivot" };
  const still: IAutoMovieResolvedBones = posed(0, 0, 0);
  const rocking = (t: number): IAutoMovieResolvedBones => posed(0, 0, -12 * t);
  TestValidator.predicate(
    "the ankle actually turns about the same displayed heel",
    vclose(socket(rocking(1), "heelRight"), socket(still, "heelRight"), 1e-9) &&
      !vclose(rocking(1)[RIGHT_FOOT]!.worldPosition, still[RIGHT_FOOT]!.worldPosition, 1e-3),
  );
  TestValidator.equals(
    "a retained inclined heel does not lift off",
    verdict(pivot, rocking, "lift"),
    0,
  );
  TestValidator.predicate(
    "lifting a rotating heel is measured along the plane normal",
    nclose(
      verdict(pivot, (t) => posed(0, 0.04, -12 * t), "lift"),
      0.04,
      1e-8,
    ),
  );
  TestValidator.predicate(
    "a slide along the incline measures its full tangent distance",
    nclose(
      verdict(plant, (t) => posed(0.2 * t, 0, 0), "slip"),
      0.2,
      1e-8,
    ),
  );
  const shallow: number = verdict(plant, () => posed(0, -0.08, 0), "floor");
  const deep: number = verdict(plant, () => posed(0, -0.12, 0), "floor");
  TestValidator.predicate(
    "collider penetration changes by the displacement along the normal",
    shallow > 0 && nclose(deep - shallow, 0.04, 1e-8),
  );

  // Put the mass line under the forefoot of a held sole. On a 10-degree
  // plane the forefoot is too high in world Y to be a horizontal bearing.
  const ball: IAutoMovieVector3 = socket(still, "ballRight");
  const mass: IAutoMovieMotionHumanBody = {
    ...body,
    massModel: {
      mass: 1,
      segments: [
        {
          bone: "hips",
          mass: 1,
          point: ZERO,
          inertia: { x: 1, y: 1, z: 1 },
          axes: { x: 0, y: 0, z: 0, w: 1 },
        },
      ],
    },
  };
  const underForefoot: IAutoMovieResolvedBones = still.map((bone) =>
    bone?.bone === "hips"
      ? {
          ...bone,
          worldPosition: { ...bone.worldPosition, x: ball.x, z: ball.z },
        }
      : bone,
  );
  const loaded: IAutoMovieMotionHumanContactWindow = { ...plant, load: 1 };
  TestValidator.equals(
    "the matching plane includes the uphill forefoot in its outline",
    verdict(loaded, () => underForefoot, "statics", mass),
    0,
  );
  TestValidator.predicate(
    "the horizontal outline excludes the elevated forefoot",
    verdict({ ...loaded, support: { kind: "ground" } }, () => underForefoot, "statics", mass) > 0,
  );

  const materialPoint: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0.25 };
  const performance = new AutoMovieMotionHumanPerformance({
    seed: "inclined ground",
    performers: [{
      subject: SUBJECT,
      body,
      at: ZERO,
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [],
    composition: AutoMovieMotionHumanChain.subject(SUBJECT).play({
      name: "stand",
      params: { hold: 1 },
      template: (given): IAutoMovieMotionHumanPrepared => ({
        ...AutoMovieMotionHumanEveryday.stand(given),
        contacts: [{
          ...plant,
          material: {
            bone: "rightFoot",
            point: materialPoint,
            normal: { x: 0, y: 1, z: 0 },
            clearance: 0,
          },
        }],
      }),
    }).node,
  });
  const displayed = performance.frame({
    people: [{ subject: SUBJECT, contacts: true }],
  });
  if (!displayed.success) throw new Error(displayed.reason);
  for (const time of [0.75, 0.25]) {
    const contact = displayed.value(time).people[0]!.contacts!.active[0]!;
    const geometry = contact.support.geometry;
    TestValidator.predicate(
      "the stationary support displays its transformed local anchor and normal",
      geometry.type === "normal" &&
        vclose(geometry.point, {
          x: 1 + materialPoint.x,
          y: 0.7 + materialPoint.z * Math.sin(Math.PI / 18),
          z: 2 + materialPoint.z * Math.cos(Math.PI / 18),
        }, 1e-9) &&
        vclose(geometry.normal, { x: 0, y: Math.cos(Math.PI / 18), z: -Math.sin(Math.PI / 18) }, 1e-9) &&
        vclose(contact.supportFrame!.position, frame.position, 1e-9),
    );
  }

  function posed(along: number, above: number, rocker: number): IAutoMovieResolvedBones {
    const turn = pitch(rocker);
    return standing.map((bone) => {
      if (bone === undefined) return undefined;
      const rocks: boolean = bone.bone === "rightFoot" || bone.bone === "rightToes";
      const position: IAutoMovieVector3 = rocks
        ? AutoMovieEngineVector3.add(
            heel,
            AutoMovieEngineQuaternion.rotateVector(
              turn,
              AutoMovieEngineVector3.subtract(bone.worldPosition, heel),
            ),
          )
        : bone.worldPosition;
      return {
        ...bone,
        worldPosition: place({
          x: position.x,
          y: position.y - heel.y + above,
          z: position.z + along,
        }),
        worldRotation: AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          rocks
            ? AutoMovieEngineQuaternion.multiply(turn, bone.worldRotation)
            : bone.worldRotation,
        ),
      };
    });
  }

  function socket(bones: IAutoMovieResolvedBones, name: "heelRight" | "ballRight"): IAutoMovieVector3 {
    const surface = body.surfaces.sockets[name];
    return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface)(
      bones[AutoMovieEngineBoneIndex[surface.bone]]!,
    );
  }

  function verdict(
    contact: IAutoMovieMotionHumanContactWindow,
    bones: (t: number) => IAutoMovieResolvedBones,
    name: string,
    auditBody: IAutoMovieMotionHumanBody = body,
  ): number {
    const plan: IAutoMovieMotionHumanPrepared = {
      ...stood,
      contacts: [contact],
    };
    const input: IAutoMovieMotionHumanVerdicts.IPerformance = {
      end: 1,
      performers: [{ subject: SUBJECT, body: auditBody }],
      pose: () => () => context.entry.pose,
      bones: () => bones,
      prop: () => {
        throw new Error("No props");
      },
      flights: () => [],
      segments: () => [
        {
          id: "stand",
          index: 0,
          name: "stand",
          offset: 0,
          entryTime: 0,
          end: 1,
          params: {},
          motion: plan,
        },
      ],
    };
    return AutoMovieMotionHumanVerdicts.read(input, 4).findings.find(({ check }) => check === name)?.value ?? 0;
  }
}

const SUBJECT: string = "actor";
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const RIGHT_FOOT: number = AutoMovieEngineBoneIndex.rightFoot;
const pitch: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
