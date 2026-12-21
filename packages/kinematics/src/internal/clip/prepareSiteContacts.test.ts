import { nclose, qclose, vclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieBone,
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetResult,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieResolvedBone,
  IAutoMovieRetargetContactProps,
  IAutoMovieRetargetSiteContact,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
  AutoMovieGeometryKinematicsOperations as K,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import { prepareSampleMotion } from "./prepareSampleMotion";
import { prepareSiteContacts } from "./prepareSiteContacts";
import { retargetMotion } from "./retargetMotion";

/** Ankle height, metres. */
const ANKLE: number = 0.08;

/** Contact points below the ankle and ahead of it, and one in the palm. */
const SOCKETS: NonNullable<IAutoMovieRetargetContactProps["sockets"]> = {
  heelLeft: socket("leftFoot", 0, -ANKLE, -0.05),
  ballLeft: socket("leftFoot", 0, -ANKLE, 0.13),
  toeLeft: socket("leftFoot", 0, -ANKLE, 0.2),
  gripRight: socket("rightHand", -0.08, -0.02, 0),
};

/** One micrometre: the fit resolves a metre-scale leg far below it. */
const EXACT: number = 1e-6;

function socket(
  bone: AutoMovieHumanoidBone,
  x: number,
  y: number,
  z: number,
): NonNullable<(typeof SOCKETS)[AutoMovieHumanoidSocket]> {
  return { bone, point: { x, y, z }, normal: { x: 0, y: -1, z: 0 } };
}

/** A T-posed body 1.7 m tall whatever its legs take of it. */
function body(id: string, leg: number): IAutoMovieSkeleton {
  const hips: number = leg + ANKLE;
  const rows: [
    AutoMovieHumanoidBone,
    AutoMovieHumanoidBone | null,
    number,
    number,
    number,
  ][] = [
    ["hips", null, 0, hips, 0],
    ["spine", "hips", 0, 1.35 - hips, 0],
    ["head", "spine", 0, 0.35, 0],
    ["leftUpperLeg", "hips", 0.1, 0, 0],
    ["leftLowerLeg", "leftUpperLeg", 0, -leg / 2, 0],
    ["leftFoot", "leftLowerLeg", 0, -leg / 2, 0],
    ["rightUpperLeg", "hips", -0.1, 0, 0],
    ["rightLowerLeg", "rightUpperLeg", 0, -leg / 2, 0],
    ["rightFoot", "rightLowerLeg", 0, -leg / 2, 0],
    ["rightUpperArm", "spine", -0.15, 0, 0],
    ["rightLowerArm", "rightUpperArm", -0.28, 0, 0],
    ["rightHand", "rightLowerArm", -0.26, 0, 0],
  ];
  return {
    id,
    bones: rows.map(
      ([bone, parent, x, y, z]): IAutoMovieBone => ({
        bone,
        parent,
        constraint: null,
        rest: {
          translation: { x, y, z },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      }),
    ),
  };
}

/** One second of bent-kneed travel: the root moves, turns and takes its feet along. */
function clip(
  root: (time: number) => { z: number; yaw: number },
  joints: (time: number) => IAutoMovieJointPose[],
): IAutoMovieMotion {
  return {
    id: "take",
    skeleton: "source",
    duration: 1,
    loop: "none",
    gaitCycle: null,
    keyframes: [0, 0.5, 1].map((time: number): IAutoMovieKeyframe => {
      const { z, yaw }: { z: number; yaw: number } = root(time);
      return {
        time,
        pose: {
          skeleton: "source",
          root: {
            translation: { x: 0, y: -0.06, z },
            rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({
              x: 0,
              y: 1,
              z: 0,
            })(yaw),
            scale: { x: 1, y: 1, z: 1 },
          },
          joints: joints(time),
        },
        expression: null,
        easing: "linear",
        bezier: null,
      };
    }),
  };
}

/** Both legs bent so far that the soles stay level. */
function crouch(): IAutoMovieJointPose[] {
  return (["left", "right"] as const).flatMap((side): IAutoMovieJointPose[] => [
    { bone: `${side}UpperLeg`, flexion: 25, abduction: 0, twist: 0 },
    { bone: `${side}LowerLeg`, flexion: 45, abduction: 0, twist: 0 },
  ]);
}

const walk = (): IAutoMovieMotion =>
  clip((time) => ({ z: 0.12 * time, yaw: 0 }), crouch);

function run(
  target: IAutoMovieSkeleton,
  motion: IAutoMovieMotion,
  sites: IAutoMovieRetargetSiteContact[],
  props: Partial<IAutoMovieRetargetContactProps> = {},
): IAutoMovieHumanoidRetargetResult {
  return retargetMotion({
    source: body("source", 0.84),
    target,
    motion,
    contacts: {
      plants: undefined,
      plantSpeed: 0,
      tolerance: 0,
      sockets: SOCKETS,
      sites,
      ...props,
    },
  });
}

/** Output frames with the world place of a contact point and its bone. */
function places(
  target: IAutoMovieSkeleton,
  motion: IAutoMovieMotion,
  site: AutoMovieHumanoidSocket,
): {
  time: number;
  point: IAutoMovieVector3;
  bone: IAutoMovieRigidTransform;
}[] {
  const resolve: ReturnType<typeof K.prepareResolvePose> = K.prepareResolvePose(
    target,
    AutoMovieGeometryHumanoidJointAxes,
    AutoMovieHumanoidRestFrame,
  );
  const sample: ReturnType<typeof prepareSampleMotion> =
    prepareSampleMotion(motion);
  const { bone, point } = SOCKETS[site]!;
  return Array.from({ length: 25 }, (_, frame: number) => {
    const time: number = frame / 24;
    const {
      worldPosition: position,
      worldRotation: rotation,
    }: IAutoMovieResolvedBone = resolve(sample(time).pose).find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === bone,
    )!;
    return {
      time,
      point: AutoMovieGeometryRigidTransform.preparePoint({
        position,
        rotation,
      })(point),
      bone: { position, rotation },
    };
  });
}

function admitted(
  result: IAutoMovieHumanoidRetargetResult,
): NonNullable<IAutoMovieHumanoidRetargetResult["value"]> {
  assert.ok(result.success, JSON.stringify(result));
  assert.ok(result.value !== null);
  return result.value;
}

describe("prepareSiteContacts", (): void => {
  test("measure every sole socket against the support even within budget", () => {
    const skeleton: IAutoMovieSkeleton = body("source", 0.84);
    const warnings: IAutoMovieConstraintError[] = [];
    const errors: IAutoMovieConstraintError[] = [];
    const { contacts, motion } = prepareSiteContacts(
      {
        skeleton,
        jointAxes: AutoMovieGeometryHumanoidJointAxes,
        restFrames: AutoMovieHumanoidRestFrame,
      },
      {
        sockets: SOCKETS,
        sites: [
          {
            site: "heelLeft",
            freedom: "hold",
            start: 0,
            budget: 1,
            support: () => ({
              position: { x: 0, y: 0.1, z: 0 },
              rotation: AutoMovieGeometryQuaternion.identity(),
            }),
          },
        ],
      },
      warnings,
      errors,
    )(walk());
    assert.deepEqual([...errors, ...warnings], []);
    const depth: number = Math.max(
      ...(["ballLeft", "toeLeft", "heelLeft"] as const).flatMap((site) =>
        places(skeleton, motion, site).map(({ point }) => 0.1 - point.y),
      ),
    );
    assert.ok(depth > 0);
    assert.ok(nclose(contacts[0]!.penetration, depth, EXACT));
    assert.equal(contacts[0]!.corrected, false);
    assert.ok(nclose(contacts[0]!.slip, 0.12, EXACT));
  });
  test("correct off-grid contacts at their boundaries and the declared output rate", () => {
    const skeleton: IAutoMovieSkeleton = body("source", 0.84);
    const warnings: IAutoMovieConstraintError[] = [];
    const errors: IAutoMovieConstraintError[] = [];
    const { contacts, motion } = prepareSiteContacts(
      {
        skeleton,
        jointAxes: AutoMovieGeometryHumanoidJointAxes,
        restFrames: AutoMovieHumanoidRestFrame,
      },
      {
        sockets: SOCKETS,
        sampleRate: 12,
        sites: [
          {
            site: "ballLeft",
            freedom: "hold",
            start: 0.1,
            release: 0.7,
            budget: 0.001,
          },
        ],
      },
      warnings,
      errors,
    )(walk());
    assert.deepEqual([...errors, ...warnings], []);
    assert.equal(contacts[0]!.corrected, true);
    const times: number[] = motion.keyframes.map(({ time }) => time);
    assert.ok(times.includes(0.1) && times.includes(0.7));
    const from: IAutoMovieVector3 = places(skeleton, walk(), "ballLeft")[0]!
      .point;
    for (const { time, point } of places(skeleton, motion, "ballLeft"))
      if (time > 0.1 && time < 0.7 && Number.isInteger(time * 12)) {
        assert.ok(times.includes(time));
        assert.ok(nclose(point.z, from.z + 0.012, EXACT));
      }
  });
  for (const [name, leg] of [
    ["longer", 0.95],
    ["shorter", 0.7],
  ] as const)
    test(`hold a travelling body's foot on ${name} legs at the same height`, (): void => {
      const target: IAutoMovieSkeleton = body("target", leg);
      const { motion, contacts } = admitted(
        run(target, walk(), [
          {
            site: "ballLeft",
            freedom: "hold",
            start: 0.25,
            release: 0.75,
            budget: 0.002,
          },
        ]),
      );
      const free: ReturnType<typeof places> = places(
        target,
        admitted(run(target, walk(), [])).motion,
        "ballLeft",
      );
      const held: ReturnType<typeof places> = places(
        target,
        motion,
        "ballLeft",
      );
      const lock: IAutoMovieVector3 = free[6]!.point;
      for (const [i, { time, point }] of held.entries()) {
        if (time < 0.25 || time >= 0.95)
          assert.ok(vclose(point, free[i]!.point, EXACT), `${time}`);
        else if (time < 0.75) {
          assert.ok(
            nclose(point.x, lock.x, EXACT) && nclose(point.z, lock.z, EXACT),
            `${time}`,
          );
          // The height it arrives with settles onto the floor in 0.2 s.
          if (time >= 0.45) assert.ok(nclose(point.y, 0, EXACT), `${time}`);
        }
      }
      // The freed foot gains on the clip without a jump: at most 60 mm in a frame.
      for (let i: number = 18; i < 24; ++i)
        assert.ok(
          AutoMovieGeometryVector3.distance(
            held[i]!.point,
            held[i + 1]!.point,
          ) < 0.06,
        );
      const [report] = contacts;
      assert.ok(
        report!.corrected && report!.miss === null && report!.slip < EXACT,
      );
      assert.ok(report!.authored > 0.04);
      // Every 24th of a second, and the instant the return ends.
      assert.equal(motion.keyframes.length, 26);
    });

  test("keep a foot still on a step that moves and turns under it", (): void => {
    const target: IAutoMovieSkeleton = body("target", 0.95);
    let reads: number = 0;
    const support = (time: number): IAutoMovieRigidTransform => {
      ++reads;
      return {
        position: { x: 0.03 * time, y: 0.02, z: 0.1 * time },
        rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({
          x: 0,
          y: 1,
          z: 0,
        })(12 * time),
      };
    };
    const site: IAutoMovieRetargetSiteContact = {
      site: "heelLeft",
      freedom: "hold",
      start: 0,
      budget: 0.001,
      support,
    };
    const { motion, contacts } = admitted(run(target, walk(), [site]));
    const relative: IAutoMovieVector3[] = places(
      target,
      motion,
      "heelLeft",
    ).map(
      ({ time, point }): IAutoMovieVector3 =>
        AutoMovieGeometryRigidTransform.prepareLocalPoint(support(time))(point),
    );
    for (const [i, { x, z, y }] of relative.entries()) {
      assert.ok(
        nclose(x, relative[0]!.x, EXACT) && nclose(z, relative[0]!.z, EXACT),
      );
      if (i >= 5) assert.ok(nclose(y, 0, EXACT));
    }
    assert.equal(contacts[0]!.miss, null);
    // The check itself reads 25. Measurement and solving share each frame.
    assert.equal(reads - 25, 25);
    const still: ReturnType<typeof places> = places(
      target,
      admitted(run(target, walk(), [{ ...site, support: undefined }])).motion,
      "heelLeft",
    );
    assert.ok(
      vclose(
        { ...still[24]!.point, y: 0 },
        { ...still[0]!.point, y: 0 },
        EXACT,
      ),
    );
  });

  test("roll from the heel onto the ball while the body turns", (): void => {
    const target: IAutoMovieSkeleton = body("target", 0.95);
    const turn: IAutoMovieMotion = clip(
      (time) => ({ z: 0, yaw: 30 * time }),
      (time) => [
        ...crouch(),
        {
          bone: "leftFoot",
          flexion: time < 1 ? 0 : -15,
          abduction: 0,
          twist: 0,
        },
      ],
    );
    const { motion, contacts } = admitted(
      run(target, turn, [
        {
          site: "heelLeft",
          freedom: "hold",
          start: 0,
          release: 0.5,
          budget: 0.001,
        },
        { site: "ballLeft", freedom: "hold", start: 0.5, budget: 0.001 },
      ]),
    );
    const heel: ReturnType<typeof places> = places(target, motion, "heelLeft");
    const ball: ReturnType<typeof places> = places(target, motion, "ballLeft");
    for (let i: number = 1; i < 25; ++i) {
      const [before, after] =
        i <= 12 ? [heel[0]!, heel[i]!] : [ball[12]!, ball[i]!];
      assert.ok(
        AutoMovieGeometryVector3.horizontalDistance(before.point, after.point) <
          EXACT,
        `${i}`,
      );
    }
    // The heel swings about the ball it no longer carries.
    const swing: number = AutoMovieGeometryVector3.horizontalDistance(
      heel[12]!.point,
      heel[24]!.point,
    );
    assert.ok(
      swing > 0.04,
      `${swing} ${JSON.stringify([heel[12]!.point, heel[24]!.point, ball[24]!.point])}`,
    );
    for (const { slip, miss } of contacts)
      assert.ok(slip < EXACT && miss === null);
  });

  test("keep a grip on a carried camera, and its facing", (): void => {
    const target: IAutoMovieSkeleton = body("target", 0.95);
    const arm = (): IAutoMovieJointPose[] => [
      ...crouch(),
      { bone: "rightUpperArm", flexion: 30, abduction: 20, twist: 0 },
      { bone: "rightLowerArm", flexion: 60, abduction: 0, twist: 0 },
    ];
    const motion: IAutoMovieMotion = clip(() => ({ z: 0, yaw: 0 }), arm);
    const free: ReturnType<typeof places> = places(
      target,
      admitted(run(target, motion, [])).motion,
      "gripRight",
    );
    const start: IAutoMovieVector3 = free[0]!.point;
    const camera = (time: number): IAutoMovieRigidTransform => ({
      position: AutoMovieGeometryVector3.add(start, {
        x: 0.05 * time,
        y: 0.06 * time,
        z: 0.02 * time,
      }),
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({
        x: 0,
        y: 0,
        z: 1,
      })(6 * time),
    });
    const site: IAutoMovieRetargetSiteContact = {
      site: "gripRight",
      freedom: "hold",
      start: 0,
      budget: 0.001,
      turn: 1,
      support: camera,
      at: { x: 0, y: 0, z: 0 },
    };
    const held: NonNullable<IAutoMovieHumanoidRetargetResult["value"]> =
      admitted(run(target, motion, [site]));
    for (const { time, point, bone } of places(
      target,
      held.motion,
      "gripRight",
    )) {
      assert.ok(vclose(point, camera(time).position, EXACT), `${time}`);
      assert.ok(
        qclose(
          AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.inverse(camera(time).rotation),
            bone.rotation,
          ),
          free[0]!.bone.rotation,
          1e-6,
        ),
        `${time}`,
      );
    }
    assert.equal(held.contacts[0]!.miss, null);

    const far: IAutoMovieHumanoidRetargetResult = run(target, motion, [
      { ...site, at: { x: 0, y: 3, z: 0 } },
    ]);
    assert.equal(admitted(far).contacts[0]!.miss, "unreachable");
    assert.ok(
      far.success &&
        far.warnings!.some(
          ({ path, reason }: IAutoMovieConstraintError): boolean =>
            path === "$input.contacts.sites[0]" &&
            /cannot reach that far/u.test(reason),
        ),
    );
  });

  test("blame the joints when the limb is long enough but may not bend", (): void => {
    const target: IAutoMovieSkeleton = body("target", 0.95);
    const stiff: IAutoMovieBone = target.bones.find(
      ({ bone }: IAutoMovieBone): boolean => bone === "rightLowerArm",
    )!;
    stiff.constraint = {
      flexion: { min: 0, max: 5 },
      abduction: null,
      twist: { min: 0, max: 0 },
    };
    const motion: IAutoMovieMotion = clip(() => ({ z: 0, yaw: 0 }), crouch);
    const shoulder: IAutoMovieVector3 = {
      x: -0.15,
      y: 1.35 - 0.06 * ((0.95 + ANKLE) / (0.84 + ANKLE)),
      z: 0,
    };
    const { contacts } = admitted(
      run(target, motion, [
        {
          site: "gripRight",
          freedom: "hold",
          start: 0,
          budget: 0.001,
          // Between a third and all of the 0.54 m arm.
          support: (): IAutoMovieRigidTransform => ({
            position: AutoMovieGeometryVector3.add(shoulder, {
              x: -0.35,
              y: 0,
              z: 0.1,
            }),
            rotation: AutoMovieGeometryQuaternion.identity(),
          }),
          at: { x: 0, y: 0, z: 0 },
        },
      ]),
    );
    assert.equal(contacts[0]!.miss, "range");
  });

  test("land the ball where it belongs when the ankle stops short", (): void => {
    const target: IAutoMovieSkeleton = body("target", 0.95);
    // Level on the crouch needs the ankle at zero, and the longer leg a little
    // more; two degrees of it are refused.
    target.bones.find(
      ({ bone }: IAutoMovieBone): boolean => bone === "leftFoot",
    )!.constraint = {
      flexion: { min: -1, max: 1 },
      abduction: { min: -1, max: 1 },
      twist: { min: -1, max: 1 },
    };
    const { motion, contacts } = admitted(
      run(target, walk(), [
        { site: "ballLeft", freedom: "hold", start: 0, budget: 0.001 },
      ]),
    );
    const held: ReturnType<typeof places> = places(target, motion, "ballLeft");
    const level: IAutoMovieVector3[] = held.map(
      ({ bone }): IAutoMovieVector3 =>
        AutoMovieGeometryQuaternion.rotateVector(bone.rotation, {
          x: 0,
          y: 1,
          z: 0,
        }),
    );
    // The foot does tip, and the ball stays.
    assert.ok(
      level.some(
        ({ y }: IAutoMovieVector3): boolean => y < Math.cos(Math.PI / 180),
      ),
    );
    for (const { point } of held)
      assert.ok(
        AutoMovieGeometryVector3.horizontalDistance(point, held[0]!.point) <
          4e-5,
      );
    assert.equal(contacts[0]!.miss, null);
  });

  test("leave a slide and a contact within its budget to the clip", (): void => {
    const target: IAutoMovieSkeleton = body("target", 0.95);
    const base: IAutoMovieMotion = admitted(run(target, walk(), [], {})).motion;
    const loose: NonNullable<IAutoMovieHumanoidRetargetResult["value"]> =
      admitted(
        run(target, walk(), [
          { site: "ballLeft", freedom: "hold", start: 0, budget: 0.5 },
        ]),
      );
    assert.deepEqual(loose.motion, base);
    assert.equal(loose.contacts[0]!.corrected, false);
    const slid: NonNullable<IAutoMovieHumanoidRetargetResult["value"]> =
      admitted(
        run(target, walk(), [
          { site: "ballLeft", freedom: "slide", start: 0, budget: 0.0001 },
        ]),
      );
    const free: ReturnType<typeof places> = places(target, base, "ballLeft");
    for (const [i, { point }] of places(
      target,
      slid.motion,
      "ballLeft",
    ).entries()) {
      assert.ok(
        nclose(point.x, free[i]!.point.x, EXACT) &&
          nclose(point.z, free[i]!.point.z, EXACT),
      );
      if (i >= 5) assert.ok(nclose(point.y, 0, EXACT));
    }
  });

  test("refuse a contact the limb, its sockets or its schedule cannot carry", (): void => {
    const target: IAutoMovieSkeleton = body("target", 0.95);
    const site: IAutoMovieRetargetSiteContact = {
      site: "ballLeft",
      freedom: "hold",
      start: 0,
      budget: 0.01,
    };
    const paths = (result: IAutoMovieHumanoidRetargetResult): string[] => {
      assert.ok(!result.success);
      return result.errors.map(
        ({ path }: IAutoMovieConstraintError): string => path,
      );
    };
    assert.deepEqual(
      paths(
        run(target, walk(), [site, { ...site, site: "heelLeft", start: 0.5 }]),
      ),
      ["$input.contacts.sites[1].start"],
    );
    assert.deepEqual(
      paths(run(target, walk(), [{ ...site, release: 0, budget: -1 }])),
      ["$input.contacts.sites[0].release", "$input.contacts.sites[0].budget"],
    );
    assert.deepEqual(
      paths(
        run(target, walk(), [site], {
          plants: [{ foot: "leftFoot", start: 0 }],
        }),
      ),
      ["$input.contacts.sites[0].site"],
    );
    assert.deepEqual(
      paths(run(target, walk(), [{ ...site, site: "ballRight" }])),
      ["$input.contacts.sockets.ballRight"],
    );
    assert.deepEqual(paths(run(target, walk(), [site], { sampleRate: 0 })), [
      "$input.contacts.sampleRate",
    ]);
    assert.deepEqual(
      paths(
        run(target, walk(), [site], {
          sockets: {
            ...SOCKETS,
            toeLeft: { ...SOCKETS.toeLeft!, bone: "leftToes" },
          },
        }),
      ),
      ["$input.contacts.sockets.toeLeft.bone"],
    );
    const invalid: IAutoMovieHumanoidRetargetResult = run(target, walk(), [
      {
        ...site,
        support: (time: number) => ({
          position: { x: 0, y: 0, z: 0 },
          rotation: time === 0.5
            ? { x: 0, y: 0, z: 0, w: 2 }
            : AutoMovieGeometryQuaternion.identity(),
        }),
      },
    ]);
    assert.deepEqual(paths(invalid), ["$input.contacts.sites[0].support"]);
    assert.equal(
      invalid.value?.characterization.contactPolicy,
      "carry-joint-angles",
    );
    const legless: IAutoMovieSkeleton = {
      ...target,
      bones: target.bones.filter(
        ({ bone }: IAutoMovieBone): boolean => bone !== "leftFoot",
      ),
    };
    assert.ok(
      paths(run(legless, walk(), [site])).includes(
        '$input.target.bones["leftFoot"]',
      ),
    );
  });
});
