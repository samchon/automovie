import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareHandstand } from "./prepareHandstand";

test("the fitted stances publish the entry and fold defaults after their own and decide once inverted", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(
    prepareHandstand(motionActionContext(body, { hold: 1 })),
  );
  const keys: readonly string[] = motion.defaults.map(
    ({ key }: IAutoMovieMotionHumanDefault.IUse): string => key,
  );
  // The fit's own defaults precede the two handstand timings, read once each.
  assert.deepEqual(keys.slice(-2), ["handstand.entry", "handstand.fold"]);
  assert.equal(keys.filter((key: string): boolean => key.startsWith("handstand.")).length, 2);
  assert.equal(motion.family, "gymnastics");
  assert.deepEqual(motion.yields, ["head"]);
  assert.equal(motion.decisive, "inverted");
  const time: (name: string) => number | undefined = (name: string): number | undefined =>
    motion.events.find((event: IAutoMovieMotionEvent): boolean => event.name === name)?.time;
  // The bound clock keeps its authored alias on the inverted instant.
  assert.equal(time("ready"), time("inverted"));
  assert.ok(time("inverted")! > time("handsDown")!);
});
