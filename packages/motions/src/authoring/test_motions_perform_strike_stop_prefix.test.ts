import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineComposition,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionWeaponContact,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * The sweep supplies a fresh, ordered prefix of the stops on one action.
 *
 * Scenarios:
 *
 * 1. Two actors' three capsules open on the same instant inside a third
 *    person's pelvis. The first actor's two different limbs stop in weapon
 *    order. The second actor's stop belongs only to its own callback.
 * 2. A callback that retains the prefix it receives can still read the single
 *    original stop after another stop is appended to that action.
 * 3. A clean preparation returns the same hits. Sequential and shuffled
 *    playback reads never re-enter the stop callbacks.
 * 4. Each actor's settled template receives its full sequence of stops once.
 * 5. A capsule on the forearm met by a strike stops on the same instant as
 *    the striker, even when it would not touch the striker by itself.
 */
export async function test_motions_perform_strike_stop_prefix(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performers: IAutoMovieMotionHumanPerformer[] = [
    "first", "second", "target",
  ].map(
    (subject: string, i: number): IAutoMovieMotionHumanPerformer => ({
      subject,
      body,
      at: { x: (i - 2) * 4, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }),
  );
  const contact: number = 0.25;
  const marker: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "marker",
    { affordances: [] },
    { at: { x: 0, y: body.measure.hipHeight, z: 0 }, yaw: 0 },
  );
  function weapon(
    id: string,
    bone: IAutoMovieMotionHumanPreparedWeapon["bone"],
  ): IAutoMovieMotionHumanPreparedWeapon {
    const centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    return {
      id,
      bone,
      prop: marker.subject,
      tip: centre,
      tail: centre,
      radius: 0.25,
      start: contact,
      end: 0.75,
      speed: 0,
    };
  }
  function stage(
    snapshots: ISnapshot[],
    settled: Record<string, string[][]> = {},
    forearm?: IAutoMovieVector3,
  ): AutoMovieMotionHumanPerformance {
    function action(
      subject: string,
      weapons: readonly IAutoMovieMotionHumanPreparedWeapon[],
    ): AutoMovieMotionHumanChain {
      return AutoMovieMotionHumanChain.subject(subject).play({
        name: "stand",
        params: {},
        template(
          context: IAutoMovieMotionHumanActionContext,
        ): IAutoMovieMotionHumanPrepared {
          if (context.settled === true)
            (settled[subject] ??= []).push(
              (context.stops ?? []).map(({ weapon }): string => weapon),
            );
          const phases: IAutoMovieMotionHumanPhases =
            AutoMovieMotionHumanPhases.sequence(context, {
              phases: [{ name: "sweep", length: 1, fixed: true }],
            });
          const motion: IAutoMovieMotionHumanPrepared =
            AutoMovieMotionHumanAuthoring.prepare(context, {
              phases,
              base: AutoMovieMotionHumanBase.entered(context, { phases }),
              parts: [],
            });
          const read: IAutoMovieMotionHumanPreparedPosture["read"] =
            () => context.entry.posture;
          const track: IAutoMovieMotionHumanPreparedPosture = {
            type: "posture", name: "observe-stop", slot: 0, start: 0, end: 1,
            over: true, channels: [], driven: [], read,
            stop(
              contacts: readonly IAutoMovieMotionWeaponContact[],
            ): IAutoMovieMotionHumanPreparedPosture.IReads {
              snapshots.push({
                subject,
                contacts,
                names: contacts.map(({ weapon }): string => weapon),
              });
              return { read };
            },
          };
          return { ...motion, weapons, tracks: [...motion.tracks, track] };
        },
      });
    }
    const first: AutoMovieMotionHumanChain = action(
      "first",
      forearm === undefined
        ? [weapon("a", "leftHand"), weapon("b", "rightHand")]
        : [weapon("a", "leftHand")],
    );
    const partner: AutoMovieMotionHumanChain =
      forearm === undefined
        ? action("second", [weapon("c", "leftHand")])
        : action("target", [
            {
              id: "counter",
              bone: "leftLowerArm",
              tip: { x: 0, y: 0, z: 0 },
              tail: body.bones[AutoMovieEngineBoneIndex.leftHand]!.rest.translation,
              radius: 0.025,
              start: contact,
              end: 0.75,
              speed: 0,
            },
          ]);
    return new AutoMovieMotionHumanPerformance({
      seed: "strike-stop-prefix",
      performers,
      props: [
        forearm === undefined
          ? marker
          : { ...marker, frame: { ...marker.frame, position: forearm } },
      ],
      composition: AutoMovieEngineComposition.parallel(first, partner),
    });
  }

  const snapshots: ISnapshot[] = [];
  const settled: Record<string, string[][]> = {};
  const film: AutoMovieMotionHumanPerformance = stage(snapshots, settled);
  const fresh: AutoMovieMotionHumanPerformance = stage([]);
  TestValidator.equals(
    "each settled template receives its ordered stops once",
    settled,
    {
      first: [["a", "b"]],
      second: [["c"]],
    },
  );
  const hits = film.hits("target");
  TestValidator.equals(
    "three separate hits",
    hits.map(({ actor }) => actor),
    ["first", "first", "second"],
  );
  TestValidator.predicate(
    "the capsules hit at their common opening",
    hits.every(({ time }) => nclose(time, contact)),
  );
  TestValidator.equals(
    "fresh hit identity and order",
    hits.map(({ id }) => id),
    fresh.hits("target").map(({ id }) => id),
  );
  const first: ISnapshot[] = snapshots.filter(
    ({ subject }) => subject === "first",
  );
  const prefix: ISnapshot | undefined = first.find(
    ({ names }) => names.length === 1,
  );
  const extended: ISnapshot | undefined = first.find(
    ({ names }) => names.length === 2,
  );
  TestValidator.predicate(
    "the extension gives the callback fresh contact records",
    prefix !== undefined && extended !== undefined && prefix.contacts[0] !== extended.contacts[0],
  );
  TestValidator.predicate(
    "the independent actor's stops were observed",
    snapshots.some(({ subject }) => subject === "second"),
  );
  for (const { subject, contacts, names } of snapshots) {
    TestValidator.equals<readonly string[]>(
      "the retained prefix is unchanged",
      contacts.map(({ weapon }) => weapon),
      names,
    );
    TestValidator.equals(
      "only the action's own stops in order",
      names,
      subject === "first" ? ["a", "b"].slice(0, names.length) : ["c"],
    );
  }
  const preparedCalls: number = snapshots.length;
  const pose: (t: number) => IAutoMoviePose = film.pose("first");
  const recomputed: (t: number) => IAutoMoviePose = fresh.pose("first");
  for (const t of [0, contact, 0.73, 1, 0.73, contact, 0])
    TestValidator.predicate(
      "stationary pose across fresh and shuffled reads",
      nclose(pose(t).root!.translation.x, recomputed(t).root!.translation.x),
    );
  TestValidator.equals(
    "playback adds no stop callback",
    snapshots.length,
    preparedCalls,
  );

  const target: IAutoMovieResolvedBones = body.poseResolution
    .prepareBones(["leftLowerArm", "leftHand"])
    .map(fresh.pose("target")(contact));
  const forearm: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    target[AutoMovieEngineBoneIndex.leftLowerArm]!.worldPosition,
    target[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
  )(0.5);
  const mutual = stage([], {}, forearm).hits();
  TestValidator.equals(
    "both capsules stop at the incoming capsule's first contact",
    mutual.map(({ actor, target, time }) => [actor, target, time]),
    [
      ["first", "target", contact],
      ["target", "first", contact],
    ],
  );
}

/** A stop prefix retained by a placed action's callback. */
interface ISnapshot {
  subject: string;
  contacts: readonly IAutoMovieMotionWeaponContact[];
  names: readonly string[];
}
