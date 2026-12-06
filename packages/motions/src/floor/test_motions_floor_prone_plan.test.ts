import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the prone route, hold and exit on the public floor template.
 *
 * Scenarios:
 * 1. Both foot pivots last to the knee cue. The hands cue precedes arrival.
 * 2. The settled hold lasts the authored seconds and admits a rise from rest.
 * 3. The descent cues replay with the same seed.
 * 4. The half-open base track shows the terminal root throughout the hold.
 *    Shuffled and repeated reads agree, and the track releases at its end.
 * 5. A zero hold is admitted. A negative hold is refused.
 * 6. The rise from the terminal pose opens with the palms and ends standing.
 */
export async function test_motions_floor_prone_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  function plan(hold: number): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanFloor.lieDown(
      motionActionContext<IAutoMovieMotionHumanLieDown.IParams>(
        body,
        { kind: "prone", hold },
        { seed: "prone-floor-plan" },
      ),
    );
  }
  const hold: number = 0.75;
  const motion: IAutoMovieMotionHumanPrepared = plan(hold);
  const names: readonly string[] = [
    "getDown",
    "kneeContact",
    "handsDown",
    "prone",
    "settled",
  ];
  const cues: readonly IAutoMovieMotionEvent[] = motion.events.filter(
    ({ name }: IAutoMovieMotionEvent): boolean => names.includes(name),
  );
  const [down, knee, hands, prone, settled] = cues;
  TestValidator.equals<readonly string[]>(
    "prone route cues",
    cues.map(({ name }: IAutoMovieMotionEvent): string => name),
    names,
  );
  TestValidator.predicate(
    "knee and hand cues precede the face-down arrival",
    nclose(down!.time, 0) &&
      down!.time < knee!.time &&
      knee!.time < hands!.time &&
      hands!.time < prone!.time &&
      nclose(prone!.time, settled!.time),
  );
  for (const part of ["leftFoot", "rightFoot"] as const)
    TestValidator.predicate(
      `${part} pivots on the ground until the kneel`,
      motion.contacts.some(
        (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
          contact.part === part &&
          contact.kind === "pivot" &&
          contact.support.kind === "ground" &&
          nclose(contact.start, 0) &&
          nclose(contact.end * motion.end, knee!.time),
      ),
    );

  TestValidator.equals("prone final base", motion.ends?.kind, "lying");
  TestValidator.equals("settled cue", motion.decisive, "settled");
  TestValidator.predicate(
    "0.75 s at rest",
    nclose(motion.end - settled!.time, hold),
  );
  const cut: IAutoMovieMotionHumanInterruptRow | undefined =
    motion.interrupts.getUp?.[0];
  TestValidator.equals("rise window", cut?.window, {
    start: "settled",
    end: 1,
  });
  TestValidator.equals("rise from its entry", cut?.entry, 0);
  TestValidator.equals("whole-body transition", cut?.kind, "inertialize");
  TestValidator.predicate("deliberate blend", nclose(cut?.blend ?? 0, 0.3));

  const replay: IAutoMovieMotionHumanPrepared = plan(hold);
  for (const [index, event] of motion.events.entries())
    TestValidator.predicate(
      `${event.name} replays at the same time`,
      replay.events[index]?.name === event.name &&
        nclose(replay.events[index]!.time, event.time),
    );
  const base: IAutoMovieMotionHumanPreparedPosture | undefined =
    motion.tracks.find(
      (track): track is IAutoMovieMotionHumanPreparedPosture =>
        track.type === "posture" && !track.over,
    );
  assert.ok(base, "the prone plan publishes a base posture track");
  TestValidator.predicate(
    "the base posture track spans the action",
    base.start === 0 && base.end === motion.end,
  );
  // The action's exact terminal sample still owns the prone posture.
  const terminal: IAutoMovieMotionHumanPosture = base.read(base.end);
  TestValidator.predicate(
    "the terminal pose is face down",
    terminal.pitch > 80,
  );
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const entry: IAutoMovieMotionHumanPosture = read(base.start, []);
  const readInterior: typeof read = AutoMovieMotionHumanEvaluator.prepareRead(
    body,
    { ...motion, end: motion.end + 0.25 },
  );
  const released: IAutoMovieMotionHumanPosture = readInterior(
    base.end,
    [],
    undefined,
    entry,
  );
  TestValidator.predicate(
    "the base releases the root at an interior window end",
    nclose(released.pitch, entry.pitch) && vclose(released.root, entry.root),
  );
  const samples: readonly (readonly [string, number])[] = [
    ["at the exact action end", base.end],
    ["just before the end", base.end - Number.EPSILON * base.end],
    ["at arrival", settled!.time],
    ["midway through the hold", settled!.time + hold / 2],
    ["when arrival is sampled again", settled!.time],
  ];
  for (const [name, time] of samples) {
    const posture: IAutoMovieMotionHumanPosture = read(time, []);
    TestValidator.predicate(
      `the face-down root holds ${name}`,
      nclose(posture.yaw, terminal.yaw) &&
        nclose(posture.pitch, terminal.pitch) &&
        nclose(posture.roll, terminal.roll) &&
        vclose(posture.root, terminal.root),
    );
  }

  const noHold: IAutoMovieMotionHumanPrepared = plan(0);
  TestValidator.predicate(
    "zero hold ends at the same cue",
    nclose(noHold.end, settled!.time),
  );
  assert.throws(
    () => plan(-0.01),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "hold" &&
      error.feasible?.kind === "range" &&
      error.feasible.minimum === 0,
  );

  const rise: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.getUp(
    motionActionContext(
      body,
      {},
      { posture: terminal, base: { kind: "lying" }, supports: [] },
    ),
  );
  const riseCues: readonly string[] = [
    "palmsDown",
    "handsAndKnees",
    "halfKneeling",
    "standing",
  ];
  TestValidator.equals<readonly string[]>(
    "the prone rise starts past the roll",
    rise.events
      .map(({ name }: IAutoMovieMotionEvent): string => name)
      .filter((name: string): boolean => name !== "start" && name !== "end"),
    riseCues,
  );
  TestValidator.equals("final rise base", rise.ends?.kind, "standing");
  TestValidator.equals("rise decisive cue", rise.decisive, "standing");
}
