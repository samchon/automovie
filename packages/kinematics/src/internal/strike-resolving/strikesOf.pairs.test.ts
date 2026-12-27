import type {
  IAutoMovieFrameBody,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieStagingInterval,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { strikesOf } from "./strikesOf";

test("a touch follows both links in either order, regardless of the named sites", (): void => {
  const arm: IAutoMovieRig = createReachRig("arm", ["x"], 0.5, 0);
  const rig: IAutoMovieRig = {
    ...arm,
    sites: [...arm.sites!, {
      ...arm.sites![0]!, id: "base", on: { type: "link" as const, id: "root", frame: TRIAL_ORIGIN },
    }],
  };
  const during: IAutoMovieStagingInterval = spanOf(atMoment("begin"), atMoment("end"));
  const tip: IAutoMovieFrameBody = onBody("one", "tip");
  const base: IAutoMovieFrameBody = onBody("two", "base");
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "pair", end: atMoment("end"),
    bodies: [placeBody("one", rig), placeBody("two", rig)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
      { type: "meeting", id: "touch", during, law: { type: "stick" },
        a: { bodies: ["one"] }, b: { bodies: ["two"] } },
      meetAt("holds", during, tip, base),
      { type: "goal", id: "join", when: { type: "moment", at: atMoment("middle") },
        aim: { type: "frame", frame: tip, in: base } },
    ],
  });
  function index(id: string): number {
    return timed.staging.statements.findIndex(({ statement }: IAutoMovieResolvedStatement): boolean => statement.id === id);
  }
  const first: IAutoMovieResolvedFrameFixed = { type: "fixed" as const, body: 0, link: 1, site: -1, transform: TRIAL_ORIGIN };
  const second: IAutoMovieResolvedFrameFixed = { ...first, body: 1, link: 0 };
  function suppressed(a: IAutoMovieResolvedFrameFixed, b: IAutoMovieResolvedFrameFixed): boolean {
    return strikesOf({
      ...timed,
      touches: [{ meeting: index("touch"), relation: index("holds"), second: 0, a, b }],
    }, index("join")).length === 0;
  }
  for (const [one, other] of [[first, second], [second, first]] as const) {
    assert.equal(suppressed(one, other), true);
    assert.equal(suppressed(one, one), false);
    assert.equal(suppressed(one, { ...other, body: one.body }), false);
    assert.equal(suppressed({ ...one, link: other.link }, other), false);
    assert.equal(suppressed({ ...one, link: other.link }, { ...other, link: one.link }), false);
  }
});
