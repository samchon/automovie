import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanWork,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pin the displayed meeting surfaces and contact clock of a two-handed reach.
 *
 * Scenarios:
 * 1. On a 1.5 s clock, the two palms, two index tips, and a palm and dorsum
 *    meet at the given site and stay there until release.
 * 2. An omitted release holds through the final second. The other variants
 *    return to the displayed entry. Reverse reads perform no additional fits.
 * 3. A simultaneous release, an unreachable site and an occupied hand refuse
 *    on their respective input axes.
 *
 */
export async function test_motions_authoring_reach_meet(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const work: IAutoMovieMotionHumanWork[] = [];
  const context: IAutoMovieMotionHumanActionContext = {
    ...motionActionContext(body, {}),
    work: (item: IAutoMovieMotionHumanWork): void => {
      work.push(item);
    },
  };
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: 0.5, fixed: true, event: false },
        { name: "arrive", length: 0.5, fixed: true },
        { name: "separate", length: 0.5, fixed: true },
      ],
    });
  const entry: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const left: IAutoMovieVector3 =
    entry[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
  const right: IAutoMovieVector3 =
    entry[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const centre: IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(left, right)(0.5);
  const position: IAutoMovieVector3 = AutoMovieEngineVector3.add(centre, {
    x: 0,
    y: -0.16,
    z: 0.39,
  });
  const site: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const { sockets, regions } = body.surfaces;
  const cases: readonly IWitness[] = [
    {
      contact: "palms",
      left: sockets.palmLeft,
      right: sockets.palmRight,
      release: true,
    },
    {
      contact: "fingertips",
      left: regions.indexTipLeft,
      right: regions.indexTipRight,
      release: true,
    },
    {
      contact: "clasp",
      left: regions.handBackLeft,
      right: sockets.palmRight,
      release: false,
    },
  ];
  for (const witness of cases) {
    const { contact, release } = witness;
    const last: number = release ? 1 : 1.5;
    const before: number = work.length;
    const part: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanReach.meet(context, {
        phases,
        site,
        contact,
        times: {
          contact: "arrive",
          ...(release ? { release: "separate" } : {}),
        },
      });
    const fitted: number = work.length - before;
    TestValidator.predicate(
      `${contact} fits both arms during preparation`,
      fitted >= 4,
    );
    TestValidator.equals(
      `${contact} reports both contact defaults`,
      part.defaults.map((use) => use.key),
      ["contact.touch", "reach.margin"],
    );
    const window = part.contacts[0]!;
    TestValidator.predicate(
      `${contact} bears on the other hand over the authored window`,
      part.contacts.length === 1 &&
        window.part === "rightHand" &&
        window.load === 0 &&
        window.support.kind === "person" &&
        window.support.subject === context.subject &&
        window.support.type === "region" &&
        window.support.region ===
          (contact === "palms" ? "palmLeft"
            : contact === "fingertips" ? "indexTipLeft" : "handBackLeft") &&
        nclose(window.start * phases.end, 0.5) &&
        nclose(window.end * phases.end, last),
    );
    const motion: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanAuthoring.prepare(context, {
        phases,
        base: preparedMotion.part(),
        parts: [part],
        decisive: "contact",
      });
    TestValidator.predicate(
      `${contact} publishes its contact and any explicit release`,
      motion.events.some((event) => event.name === "contact" && nclose(event.time, 0.5)) &&
        motion.events.some((event) => event.name === "release" && nclose(event.time, 1)) === release,
    );
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(body);
    function shown(t: number): IAutoMovieResolvedBones {
      const posture: IAutoMovieMotionHumanPosture = read(
        t,
        [],
        undefined,
        context.entry.posture,
      );
      return body.poseResolution.resolveMap(display(posture));
    }
    const tolerance: number = 1e-6;
    for (const t of [last, 0.5, (last + 0.5) / 2, 0.5]) {
      const bones: IAutoMovieResolvedBones = shown(t);
      const a: IAutoMovieVector3 = surface(bones, witness.left);
      const b: IAutoMovieVector3 = surface(bones, witness.right);
      TestValidator.predicate(
        `${contact} at ${t} s displays both surfaces on the shared point`,
        AutoMovieEngineVector3.distance(a, position) <= tolerance &&
          AutoMovieEngineVector3.distance(b, position) <= tolerance &&
          AutoMovieEngineVector3.distance(a, b) <= tolerance,
      );
    }
    const start: IAutoMovieResolvedBones = shown(0);
    const end: IAutoMovieResolvedBones | undefined = release
      ? shown(1.5)
      : undefined;
    for (const frame of [witness.left, witness.right]) {
      const rest: IAutoMovieVector3 = surface(entry, frame);
      TestValidator.predicate(
        `${contact} starts at rest and retracts only on release`,
        vclose(surface(start, frame), rest, tolerance) &&
          (end === undefined
            ? AutoMovieEngineVector3.distance(rest, position) > tolerance
            : vclose(surface(end, frame), rest, tolerance)),
      );
    }
    TestValidator.equals(
      `${contact} sampling adds no fits or searches`,
      work.length - before,
      fitted,
    );
  }

  const request: IAutoMovieMotionHumanReach.IMeet<Instant> = {
    phases,
    site,
    contact: "palms",
    times: { contact: "arrive", release: "separate" },
  };
  const same = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.meet(context, {
      ...request,
      times: { ...request.times, release: "arrive" },
    }),
  );
  const far = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.meet(context, {
      ...request,
      site: {
        ...site,
        transform: { ...site.transform, position: { ...position, z: 10 } },
      },
    }),
  );
  const held = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanReach.meet(
      { ...context, entry: { ...context.entry, holds: { left: "cup" } } },
      request,
    ),
  );
  TestValidator.equals(
    "simultaneous release",
    [same?.kind, same?.axis],
    ["parameter", "times"],
  );
  TestValidator.equals(
    "unreachable site",
    [far?.kind, far?.axis],
    ["reach", "site"],
  );
  TestValidator.equals(
    "occupied hand",
    [held?.kind, held?.axis],
    ["affordance", "contact"],
  );
}

type Instant = "start" | "approach" | "arrive" | "separate" | "end";

interface IWitness {
  contact: IAutoMovieMotionHumanReach.IMeet["contact"];
  left: IAutoMovieHumanoidSurfaces.IFrame;
  right: IAutoMovieHumanoidSurfaces.IFrame;
  release: boolean;
}

/** Place a measured surface on its displayed bone. */
function surface(
  bones: IAutoMovieResolvedBones,
  frame: IAutoMovieHumanoidSurfaces.IFrame,
): IAutoMovieVector3 {
  const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[frame.bone]]!;
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, frame.point),
  );
}
