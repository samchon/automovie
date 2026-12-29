import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { compileStagingMotion } from "../staging-playing/compileStagingMotion";
import { rebaseRidingOffset } from "../staging-playing/rebaseRidingOffset";
import { bindPasses } from "../test/bindPasses";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { turnBy } from "../test/trial/turnBy";

const boxRig = (id: string) =>
  createBlockRig({
    id,
    half: { x: 0.25, y: 0.25, z: 0.25 },
    mass: 1,
    sites: [],
  });

const sampleRootPos = (
  motion: Parameters<typeof AutoMovieKinematicsMotionPlaying.state>[0]["motion"],
  bodyIndex: number,
  second: number,
  side: "left" | "right" = "right",
) => {
  const res = AutoMovieKinematicsMotionPlaying.state({
    motion,
    second,
    side,
  });
  assert.ok(res.success);
  const body = res.value.bodies[bodyIndex]!;
  assert.equal(body.sample.type, "present");
  return {
    x: body.sample.frames[0]!,
    y: body.sample.frames[1]!,
    z: body.sample.frames[2]!,
  };
};

describe("Default riding supports (#8811)", (): void => {
  test("rebaseRidingOffset computes L = B^-1 X and local rates in rad/s for off-axis rotation", (): void => {
    const qB = turnBy("y", 90);
    const carrierAt: IAutoMovieRigidTransform = {
      position: { x: 1, y: 2, z: 3 },
      rotation: qB,
    };
    const localExpected: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0.5, z: 2 },
      rotation: turnBy("z", 15),
    };
    const riderAt =
      AutoMovieGeometryRigidTransform.prepareCompose(carrierAt)(localExpected);
    const omegaDeg = { x: 0, y: 90, z: 0 };
    const omegaRad = { x: 0, y: AutoMovieGeometryMath.radians(90), z: 0 };
    const lever = {
      x: riderAt.position.x - carrierAt.position.x,
      y: riderAt.position.y - carrierAt.position.y,
      z: riderAt.position.z - carrierAt.position.z,
    };
    const carrierLinear = { x: 1.5, y: 0, z: -0.5 };
    // Rigidly carried world velocity v = vB + omegaB x (x - b)
    const carriedLinear = {
      x: carrierLinear.x + omegaRad.y * lever.z - omegaRad.z * lever.y,
      y: carrierLinear.y + omegaRad.z * lever.x - omegaRad.x * lever.z,
      z: carrierLinear.z + omegaRad.x * lever.y - omegaRad.y * lever.x,
    };

    const welded = rebaseRidingOffset(
      { at: carrierAt, velocity: { linear: carrierLinear, angular: omegaDeg } },
      { at: riderAt, velocity: { linear: carriedLinear, angular: omegaDeg } },
    );
    assert.ok(nclose(welded.localOffset.position.x, 0, 1e-6));
    assert.ok(nclose(welded.localOffset.position.y, 0.5, 1e-6));
    assert.ok(nclose(welded.localOffset.position.z, 2, 1e-6));
    assert.ok(
      nclose(
        AutoMovieGeometryQuaternion.angle(
          welded.localOffset.rotation,
          localExpected.rotation,
        ),
        0,
        1e-6,
      ),
    );
    assert.ok(nclose(welded.localLinear.x, 0, 1e-6));
    assert.ok(nclose(welded.localLinear.y, 0, 1e-6));
    assert.ok(nclose(welded.localLinear.z, 0, 1e-6));
    assert.ok(nclose(welded.localAngularRad.x, 0, 1e-6));
    assert.ok(nclose(welded.localAngularRad.y, 0, 1e-6));
    assert.ok(nclose(welded.localAngularRad.z, 0, 1e-6));

    // A rider stopped in world space has non-zero local velocity relative to the rotating carrier
    const slipping = rebaseRidingOffset(
      { at: carrierAt, velocity: { linear: carrierLinear, angular: omegaDeg } },
      {
        at: riderAt,
        velocity: {
          linear: { x: 0, y: 0, z: 0 },
          angular: { x: 0, y: 0, z: 0 },
        },
      },
    );
    assert.ok(AutoMovieGeometryVector3.length(slipping.localLinear) > 1);
    assert.ok(nclose(slipping.localAngularRad.y, -omegaRad.y, 1e-6));
  });

  test("moving and heeling carrier transports nested riders and keeps valid siblings beside cycles", (): void => {
    const ship = boxRig("ship");
    const tray = boxRig("tray");
    const cup = boxRig("cup");
    const loopA = boxRig("loopA");
    const loopB = boxRig("loopB");
    const trayOffset: IAutoMovieRigidTransform = {
      position: { x: 2, y: 1, z: 0 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    };
    const cupOffset: IAutoMovieRigidTransform = {
      position: { x: 1, y: 0, z: 0 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    };
    const ridingSupports: readonly IAutoMovieStagingRidingSupport[] = [
      { id: "ride-tray", rider: "tray", carrier: "ship", localOffset: trayOffset },
      { id: "ride-cup", rider: "cup", carrier: "tray", localOffset: cupOffset },
      { id: "ride-loopA", rider: "loopA", carrier: "loopB", localOffset: TRIAL_ORIGIN },
      { id: "ride-loopB", rider: "loopB", carrier: "loopA", localOffset: TRIAL_ORIGIN },
    ];

    const played = compileStagingMotion({
      passes: bindPasses(),
      continues: null,
      rig: () => assert.fail("inline rigs"),
      ridingSupports,
      staging: {
        ...TRIAL_SETTING,
        id: "nested-heel",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [
          placeBody("ship", ship, { place: TRIAL_ORIGIN }, false),
          placeBody("tray", tray, { place: trayOffset }),
          placeBody("cup", cup, { place: { ...TRIAL_ORIGIN, position: { x: 3, y: 1, z: 0 } } }),
          placeBody("loopA", loopA, { place: { ...TRIAL_ORIGIN, position: { x: -5, y: 0, z: 0 } } }),
          placeBody("loopB", loopB, { place: { ...TRIAL_ORIGIN, position: { x: -5, y: 1, z: 0 } } }),
        ],
        statements: [
          momentAt("begin", 0),
          momentAt("end", 1),
          {
            type: "path",
            id: "heel",
            during: spanOf(atMoment("begin"), atMoment("end")),
            pace: { type: "eased" },
            course: {
              type: "points",
              frame: onBody("ship"),
              in: TRIAL_WORLD,
              attitude: {
                type: "keyed",
                keys: [
                  { at: atMoment("begin"), rotation: turnBy("z", 0) },
                  { at: atMoment("end"), rotation: turnBy("z", 5) },
                ],
              },
              points: [
                { place: { x: 0, y: 0, z: 0 } },
                { place: { x: 0, y: 0, z: 0 } },
              ],
            },
          },
        ],
      },
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const cupEnd = sampleRootPos(played.value.motion, 2, 1, "left");
    // Cup sits at (3, 1, 0) in ship space; 5 deg about +Z -> (2.9014, 1.2577, 0)
    assert.ok(nclose(cupEnd.x, 2.9014, 5e-4), `cup x=${cupEnd.x}`);
    assert.ok(nclose(cupEnd.y, 1.2577, 5e-4), `cup y=${cupEnd.y}`);
    assert.ok(nclose(cupEnd.z, 0, 1e-4), `cup z=${cupEnd.z}`);
  });

  test("future seat and release clip default riding without auto-return", (): void => {
    const deck = boxRig("deck");
    const seated = boxRig("seated");
    const released = boxRig("released");
    const ridingSupports: readonly IAutoMovieStagingRidingSupport[] = [
      {
        id: "ride-seated",
        rider: "seated",
        carrier: "deck",
        localOffset: { position: { x: 0, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      },
      {
        id: "ride-released",
        rider: "released",
        carrier: "deck",
        localOffset: { position: { x: 0, y: 2, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      },
    ];

    const played = compileStagingMotion({
      passes: bindPasses(),
      continues: null,
      rig: () => assert.fail("inline rigs"),
      ridingSupports,
      staging: {
        ...TRIAL_SETTING,
        id: "takeover-no-return",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [
          placeBody("deck", deck, { place: TRIAL_ORIGIN }, false),
          placeBody("seated", seated, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } }),
          placeBody("released", released, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } } }),
        ],
        statements: [
          momentAt("begin", 0),
          momentAt("tHalf", 0.6),
          momentAt("tSeatEnd", 0.9),
          momentAt("end", 1.2),
          {
            type: "path",
            id: "deck-move",
            during: spanOf(atMoment("begin"), atMoment("end")),
            pace: { type: "eased" },
            course: {
              type: "points",
              frame: onBody("deck"),
              in: TRIAL_WORLD,
              attitude: { type: "free" },
              points: [
                { place: { x: 0, y: 0, z: 0 } },
                { place: { x: 1.2, y: 0, z: 0 } },
              ],
            },
          },
          // Future world seat starting at 0.6 s (where symmetric eased deck reaches x = 0.6) and ending at 0.9 s
          {
            type: "relation",
            id: "future-seat",
            during: spanOf(atMoment("tHalf"), atMoment("tSeatEnd")),
            a: {
              type: "offset",
              from: TRIAL_WORLD,
              by: { position: { x: 0.6, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
            },
            b: onBody("seated"),
            meet: "frames",
            lead: 1,
          },
          // Explicit release at 0.6 s
          {
            type: "release",
            id: "let-go",
            during: spanOf(atMoment("tHalf"), atMoment("end")),
            body: "released",
          },
        ],
      },
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const { motion } = played.value;
    // Before 0.6 s, both riders follow the moving deck
    const deckEarly = sampleRootPos(motion, 0, 0.3);
    const seatedEarly = sampleRootPos(motion, 1, 0.3);
    const releasedEarly = sampleRootPos(motion, 2, 0.3);
    assert.ok(nclose(seatedEarly.x, deckEarly.x, 1e-3));
    assert.ok(nclose(releasedEarly.x, deckEarly.x, 1e-3));
    // After 0.9 s, seated stays at its seat position (x = 0.6) and NEVER snaps back to deck (x = 1.2)
    const seatedEnd = sampleRootPos(motion, 1, 1.2, "left");
    assert.ok(nclose(seatedEnd.x, 0.6, 5e-3), `seated auto-returned: x=${seatedEnd.x}`);
    const deckEnd = sampleRootPos(motion, 0, 1.2, "left");
    assert.ok(deckEnd.x > 1.15);
  });

  test("unrelated limb goal and untaken choice branch do not suppress riding; delayed from starts late", (): void => {
    const deck = boxRig("deck");
    const crane = createReachRig("crane", ["y"], 0.5, 0);
    const crate = boxRig("crate");
    const ridingSupports: readonly IAutoMovieStagingRidingSupport[] = [
      {
        id: "ride-crane",
        rider: "crane",
        carrier: "deck",
        localOffset: { position: { x: 0, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
      },
      {
        id: "ride-crate",
        rider: "crate",
        carrier: "deck",
        localOffset: { position: { x: 0, y: 2, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
        from: atMoment("mount"),
      },
    ];

    const played = compileStagingMotion({
      passes: bindPasses(),
      continues: null,
      rig: () => assert.fail("inline rigs"),
      ridingSupports,
      staging: {
        ...TRIAL_SETTING,
        id: "unrelated-and-choice",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [
          placeBody("deck", deck, { place: TRIAL_ORIGIN }, false),
          placeBody("crane", crane, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } }),
          placeBody("crate", crate, { place: { ...TRIAL_ORIGIN, position: { x: 0.5, y: 2, z: 0 } } }),
        ],
        statements: [
          momentAt("begin", 0),
          momentAt("mount", 0.5),
          momentAt("end", 1),
          {
            type: "path",
            id: "deck-slide",
            during: spanOf(atMoment("begin"), atMoment("end")),
            pace: { type: "eased" },
            course: {
              type: "points",
              frame: onBody("deck"),
              in: TRIAL_WORLD,
              attitude: { type: "free" },
              points: [
                { place: { x: 0, y: 0, z: 0 } },
                { place: { x: 1, y: 0, z: 0 } },
              ],
            },
          },
          // Unrelated joint goal on crane's arm (not its root!) must not suppress riding
          {
            type: "goal",
            id: "wave-arm",
            when: { type: "moment", at: atMoment("end") },
            by: [{ body: "crane", of: "h0" }],
            roots: [],
            aim: {
              type: "frame",
              frame: { type: "body", body: "crane", frame: "tip" },
              in: onBody("crane"),
              hold: { y: { type: "held", value: 0 } },
            },
          },
          // Untaken choice branch that would have released crane must not suppress riding
          {
            type: "choice",
            id: "maybe-jump",
            at: atMoment("begin"),
            groups: [
              {
                id: "never-taken",
                when: { type: "after", moment: atMoment("end") },
                statements: [
                  {
                    type: "release",
                    id: "unused-release",
                    during: spanOf(atMoment("begin"), atMoment("end")),
                    body: "crane",
                  },
                ],
              },
              {
                id: "stay-put",
                statements: [],
              },
            ],
          },
        ],
      },
    });
    if (!played.success) assert.fail(JSON.stringify(played.errors));
    const { motion } = played.value;
    const deckEnd = sampleRootPos(motion, 0, 1, "left");
    const craneEnd = sampleRootPos(motion, 1, 1, "left");
    assert.ok(nclose(craneEnd.x, deckEnd.x, 5e-3), `crane x=${craneEnd.x} vs deck ${deckEnd.x}`);
    // Crate does NOT ride before mount (0.5 s) — stays at x = 0.5 at t = 0.2 s, then rides deck to x = 1.0 by t = 1.0 s
    const crateBefore = sampleRootPos(motion, 2, 0.2);
    const crateAfter = sampleRootPos(motion, 2, 1, "left");
    assert.ok(nclose(crateBefore.x, 0.5, 1e-3), `crate moved before from: x=${crateBefore.x}`);
    assert.ok(nclose(crateAfter.x, deckEnd.x, 5e-3), `crate did not ride after from: x=${crateAfter.x}`);
  });

  test("incompatible initial weld without declared transition or impact reports a conflict", (): void => {
    const deck = boxRig("deck");
    const crate = boxRig("crate");
    const played = compileStagingMotion({
      passes: bindPasses(),
      continues: null,
      rig: () => assert.fail("inline rigs"),
      ridingSupports: [
        {
          id: "bad-weld",
          rider: "crate",
          carrier: "deck",
          localOffset: { position: { x: 0, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
        },
      ],
      staging: {
        ...TRIAL_SETTING,
        id: "weld-conflict",
        gravity: { x: 0, y: 0, z: 0 },
        end: atMoment("end"),
        bodies: [
          placeBody("deck", deck, { place: TRIAL_ORIGIN }, false),
          // Starts 2 m away from its declared localOffset without a transition or impulse
          placeBody("crate", crate, { place: { ...TRIAL_ORIGIN, position: { x: 2, y: 1, z: 0 } } }),
        ],
        statements: [momentAt("end", 1)],
      },
    });
    const findings = [
      ...(played.success ? [] : played.errors),
      ...(played.warnings ?? []),
    ];
    assert.ok(
      findings.some(({ kind, reason }) => kind === "conflict" && /bad-weld|riding weld/.test(reason)),
      `expected conflict finding, got ${JSON.stringify(findings)}`,
    );
  });
});
