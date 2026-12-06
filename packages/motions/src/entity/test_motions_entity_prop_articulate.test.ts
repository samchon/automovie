import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRigReader,
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfileBraked,
  IAutoMovieMotionProfilePendulum,
  IAutoMovieMotionProp,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../../../test/src/support/motions/fixtureEntities";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * `AutoMovieMotionProp.articulate` moves an entity's own joints on closed
 * profiles, chains a link's tracks, publishes launches and pendulum cycles, and
 * a link's colliders move with its joint (G16).
 *
 * Scenarios:
 *
 * 1. A door opened by hand on the minimum-jerk profile to 90 degrees, then
 *    released onto its closer, reads `to + (from − to)(1 + ω τ) e^(−ω τ)` with
 *    `ω = 2π f` after the release. The first track supplies the pose before it
 *    starts. The last-authored track supplies the pose at a shared start.
 * 2. The leaf's collider, read through the rig's forward kinematics at the planned
 *    pose, sits half the leaf's width from the hinge at the door's angle about
 *    `+Y`: `(d cos θ, 1, −d sin θ)`.
 * 3. A pendulum track publishes `swing:leaf` at the profile's exact period, and
 *    its launch value is published at the first second the leaf reaches it.
 * 4. A track that begins away from where its link's track before it ends is
 *    refused, as is one that begins before that track ends.
 * 5. A locked door's leaf swung while its bolt is out is refused at the second the
 *    rig refuses it; turned by its key first, which retracts the bolt by its
 *    coupling, the same swing is planned; a swing past the hinge's limit is
 *    refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the door, its closer, collider, pendulum, launch and lock, and the chaining and limit refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Plans real props through `AutoMovieMotionProp.articulate` and reads only their poses, colliders through the rig's forward kinematics, cycles, instants and refusals.
 * @evidence contracts/development/testing.md#independent-expectations The closer's critically damped return, the collider at `(d cos θ, 1, −d sin θ)` and the pendulum's exact period come from closed forms; a lagging collider, a wrong period or a swing through the bolt fails them.
 */
export function test_motions_entity_prop_articulate(): void {
  const entity: IAutoMovieEntity<"frame" | "leaf"> = fixtureEntities.door();
  const opening: IAutoMovieMotionProfile = {
    type: "minimum-jerk",
    from: 0,
    to: 90,
    start: 1,
    end: 2.5,
  };
  const held: number = 90 + 1e-8;
  const stop: IAutoMovieMotionProfileBraked = {
    type: "braked",
    from: 90,
    to: 90,
    start: 3,
    rate: 1,
  };
  const closing: IAutoMovieMotionProfile = {
    type: "damped",
    from: held,
    to: 0,
    start: 4,
    frequency: 0.8,
  };
  const door: IAutoMovieMotionEntityPlan<"frame" | "leaf"> = plan({
    entity,
    placement: fixtureEntities.ORIGIN,
    tracks: [
      { link: "leaf", profile: opening },
      { link: "leaf", profile: stop },
      // The accepted join tolerance lets the pose distinguish these stops.
      { link: "leaf", profile: { ...stop, from: held, to: held } },
      { link: "leaf", profile: closing },
    ],
  });

  // 1. The closer's closed form.
  const omega: number = 2 * Math.PI * 0.8;
  for (const tau of [0, 0.3, 1, 2.5]) {
    const expected: number = held * (1 + omega * tau) * Math.exp(-omega * tau);
    TestValidator.predicate(
      `closer after ${tau} s`,
      nclose(door.pose(4 + tau).travels.leaf!, expected, 1e-9),
    );
  }
  TestValidator.equals(
    "the first track holds before opening and the last coincident stop owns its exact start",
    [0.5, 3 - 1e-12, 3, 3.5].map(
      (seconds: number): number | undefined => door.pose(seconds).travels.leaf,
    ),
    [0, 90, held, held],
  );
  TestValidator.equals("a closer never settles", door.end, Infinity);

  // 2. The collider moves with the leaf.
  const reader: IAutoMovieArticulatedRigReader<"frame" | "leaf"> =
    AutoMovieEngineKinematics.prepareArticulatedRig(entity.rig);
  const leafSlot: number = reader.bones.indexOf("leaf");
  const leafDemand: IAutoMovieArticulatedRigReader.IDemand = reader.demand([
    "leaf",
  ]);
  const panel: IAutoMoviePhysicalShape = entity.bodies[0]!.shapes[0]!;
  for (const seconds of [0.5, 1.7, 3, 4.6]) {
    const theta: number = door.pose(seconds).travels.leaf!;
    const travels: (number | undefined)[] = [];
    travels[leafSlot] = theta;
    const leaf: IAutoMovieTransform = leafDemand.read(
      undefined,
      undefined,
      travels,
      [leafSlot],
    )[leafSlot]!;
    const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      leaf.rotation,
      panel.transform.position,
    );
    const centre: IAutoMovieVector3 = {
      x: leaf.translation.x + turned.x,
      y: leaf.translation.y + turned.y,
      z: leaf.translation.z + turned.z,
    };
    const d: number = fixtureEntities.LEAF / 2;
    const radians: number = (theta / 180) * Math.PI;
    TestValidator.predicate(
      `collider with the leaf at ${seconds}`,
      vclose(
        centre,
        { x: d * Math.cos(radians), y: 1, z: -d * Math.sin(radians) },
        1e-9,
      ),
    );
  }

  // 3. A pendulum and its launch.
  const pendulum: IAutoMovieMotionProfilePendulum = {
    type: "pendulum",
    release: 80,
    start: 0,
    // Hung at rest half open, so it swings between 20 and 80 degrees, inside
    // the hinge's 0 to 110.
    pendulum: { moment: 8, mass: 30, arm: 0.45, rest: 50 },
  };
  const swinging: IAutoMovieMotionEntityPlan<"frame" | "leaf"> = plan({
    entity,
    placement: fixtureEntities.ORIGIN,
    tracks: [{ link: "leaf", profile: pendulum, launch: 60 }],
  });
  const cycle: IAutoMovieMotionCycle = swinging.cycles.find(
    (candidate: IAutoMovieMotionCycle): boolean =>
      candidate.name === "swing:leaf",
  )!;
  // 4 K(sin(15 degrees)) / sqrt(mass * g * arm / moment), with K from
  // https://dlmf.nist.gov/19.5.E1 and g = 9.80665 m/s².
  TestValidator.predicate(
    "the swing cycle's period is the pendulum's",
    nclose(cycle.period(0.5), 1.5714230836939553, 1e-12),
  );
  const launch: IAutoMovieMotionEntityPlan.IInstant = swinging.instants.find(
    (instant: IAutoMovieMotionEntityPlan.IInstant): boolean =>
      instant.name === "launch:leaf",
  )!;
  TestValidator.predicate(
    "launch where the leaf first reaches 60 degrees",
    nclose(swinging.pose(launch.time).travels.leaf!, 60, 1e-9) &&
      swinging.pose(launch.time * 0.99).travels.leaf! > 60,
  );

  // 4. Refusals.
  const gap: IAutoMovieMotionProp.ISuccess | IAutoMovieMotionProp.IFailure =
    AutoMovieMotionProp.articulate({
      entity,
      placement: fixtureEntities.ORIGIN,
      tracks: [
        { link: "leaf", profile: opening },
        { link: "leaf", profile: { ...closing, from: 80 } },
      ],
    });
  TestValidator.predicate(
    "a track away from the last value is refused",
    !gap.success && gap.axis === "tracks[1].profile",
  );
  const overlap: IAutoMovieMotionProp.ISuccess | IAutoMovieMotionProp.IFailure =
    AutoMovieMotionProp.articulate({
      entity,
      placement: fixtureEntities.ORIGIN,
      tracks: [
        { link: "leaf", profile: opening },
        { link: "leaf", profile: { ...closing, start: 2 } },
      ],
    });
  TestValidator.predicate(
    "an overlapping track is refused",
    !overlap.success && overlap.axis === "tracks[1].profile.start",
  );

  // 5. A locked door.
  const locked: IAutoMovieEntity<"frame" | "leaf" | "key" | "bolt"> =
    fixtureEntities.lockedDoor();
  const swing: IAutoMovieMotionProfile = {
    type: "minimum-jerk",
    from: 0,
    to: 80,
    start: 1,
    end: 2.5,
  };
  const forced: IAutoMovieMotionProp.ISuccess | IAutoMovieMotionProp.IFailure =
    AutoMovieMotionProp.articulate({
      entity: locked,
      placement: fixtureEntities.ORIGIN,
      tracks: [{ link: "leaf", profile: swing }],
    });
  TestValidator.predicate(
    "a locked leaf does not swing",
    !forced.success &&
      forced.axis === "tracks" &&
      forced.reason.includes("locked"),
  );
  const unlocked:
    | IAutoMovieMotionProp.ISuccess
    | IAutoMovieMotionProp.IFailure = AutoMovieMotionProp.articulate({
    entity: locked,
    placement: fixtureEntities.ORIGIN,
    tracks: [
      {
        link: "key",
        profile: { type: "minimum-jerk", from: 0, to: 90, start: 0, end: 0.6 },
      },
      { link: "leaf", profile: swing },
    ],
  });
  TestValidator.predicate("unlocked first, it swings", unlocked.success);
  const beyond: IAutoMovieMotionProp.ISuccess | IAutoMovieMotionProp.IFailure =
    AutoMovieMotionProp.articulate({
      entity: fixtureEntities.door(),
      placement: fixtureEntities.ORIGIN,
      tracks: [
        { link: "leaf", profile: { ...swing, to: 100, end: 2 } },
        {
          link: "leaf",
          profile: {
            type: "minimum-jerk",
            from: 100,
            to: 130,
            start: 3,
            end: 4,
          },
        },
      ],
    });
  TestValidator.predicate(
    "a swing past the hinge is refused",
    !beyond.success && beyond.axis === "tracks",
  );
}

/* Plan a movement, failing the case on a refusal. */
function plan(
  props: IAutoMovieMotionProp.IArticulateProps<"frame" | "leaf">,
): IAutoMovieMotionEntityPlan<"frame" | "leaf"> {
  const result:
    | IAutoMovieMotionProp.ISuccess<"frame" | "leaf">
    | IAutoMovieMotionProp.IFailure = AutoMovieMotionProp.articulate(props);
  if (!result.success)
    throw new Error(
      `the movement is refused: ${result.axis}: ${result.reason}`,
    );
  return result.plan;
}
