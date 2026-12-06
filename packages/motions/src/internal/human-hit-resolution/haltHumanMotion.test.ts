import type { IAutoMovieMotionHumanPrepared, IAutoMovieMotionWeaponContact } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { haltHumanMotion } from "./haltHumanMotion";

const contacts = [{ time: 0.4 }] as unknown as readonly IAutoMovieMotionWeaponContact[];

test("returns no motion when no posture track takes its own stops", () => {
  const motion = {
    end: 1,
    tracks: [
      { type: "posture", prepareRead: () => undefined },
      { type: "root", stop: () => ({}) },
    ],
  } as unknown as IAutoMovieMotionHumanPrepared;
  assert.equal(haltHumanMotion(motion, contacts), undefined);
});

test("replaces each stopping posture track by its stop on the contacts and keeps the rest", () => {
  const seen: unknown[] = [];
  const other = { type: "root", end: 1 };
  const plain = { type: "posture", prepareRead: () => undefined };
  const stopping = {
    type: "posture",
    end: 1,
    prepareRead: () => undefined,
    stop: (given: unknown) => {
      seen.push(given);
      return { end: 0.4 };
    },
  };
  const motion = { end: 1, tracks: [other, plain, stopping] } as unknown as IAutoMovieMotionHumanPrepared;
  const halted = haltHumanMotion(motion, contacts)!;
  assert.deepEqual(seen, [contacts]);
  assert.equal(halted.tracks[0], other);
  assert.equal(halted.tracks[1], plain);
  const replaced = halted.tracks[2] as unknown as Record<string, unknown>;
  assert.equal(replaced.end, 0.4);
  assert.equal("prepareRead" in replaced, false);
  assert.equal(motion.tracks[2], stopping);
});
