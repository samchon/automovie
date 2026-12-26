import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingMeetingLaw,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { appendTouches } from "../contact-resting/appendTouches";
import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import type { IStrike } from "./IStrike";
import { strikesAt } from "./strikesAt";

function on(body: number): IAutoMovieResolvedFrameFixed {
  return { type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN };
}

/** All impacts of the blow, as its statements declare them. */
const strikes = (law?: IAutoMovieStagingMeetingLaw, more: readonly IAutoMovieStagingStatement[] = []): readonly IStrike[] =>
  playBlow({ ...(law === undefined ? {} : { law }), more }, (timed) => [...strikesAt(timed).values()].flat());

describe("The impacts that a staging declares", (): void => {
  test("an end that arrives strikes where a law lets both touch", (): void => {
    const [strike, ...others] = strikes({ type: "solid" });
    assert.equal(others.length, 0);
    const { second, kind, a, b, answers, response, holds } = strike!;
    assert.deepEqual([second, kind, a.body, b.body, answers, holds], [1, "goal", 0, 1, [true, true], []]);
    assert.deepEqual([response.friction, response.restitution, response.stated], [0.6, 0, false]);
  });

  test("without a law, or with one that keeps them from touching, nothing is struck", (): void => {
    assert.deepEqual([strikes(), strikes({ type: "pass" }), strikes({ type: "clear" })], [[], [], []]);
  });

  test("the law tells the answer and whose motion changes", (): void => {
    const [strike] = strikes({ type: "solid", rebound: 0.8, friction: 0.1, moves: "b" });
    assert.deepEqual([strike!.response.friction, strike!.response.restitution, strike!.response.stated], [0.1, 0.8, true]);
    assert.deepEqual(strike!.answers, [false, true]);
    assert.deepEqual(strikes({ type: "solid", moves: "none" })[0]!.answers, [false, false]);
  });

  test("two that stick leave together", (): void => {
    const [strike] = strikes({ type: "stick" });
    assert.deepEqual([strike!.kind, strike!.holds.length, strike!.findings.map(({ kind }) => kind)], ["goal", 6, []]);
  });

  test("an arrival strikes again only once the earlier touch has let go", (): void => {
    playBlow({ law: { type: "stick" } }, (timed: ITimed): void => {
      const meeting: IAutoMovieResolvedStatement = timed.staging.statements.find(
        ({ statement }: IAutoMovieResolvedStatement): boolean => statement.type === "meeting",
      )!;
      function times(second: number, until: number | null, reverse: boolean = false): readonly number[] {
        const { staging, touches, seconds }: ReturnType<typeof appendTouches> = appendTouches(timed.staging, [{
          meeting: addressKey(meeting.address), moment: null, second, until,
          a: on(reverse ? 1 : 0), b: on(reverse ? 0 : 1),
        }]);
        const schedule: IAutoMovieResolvedSchedule = { ...timed.schedule, seconds: Float64Array.of(...timed.schedule.seconds, ...seconds) };
        return [...strikesAt({ ...timed, staging, touches, schedule }).values()].flat().map((strike: IStrike): number => strike.second);
      }
      assert.deepEqual(times(0.5, 0.75), [0.5, 1]);
      assert.deepEqual(times(0.5, 1), [0.5, 1]);
      assert.deepEqual(times(1, null), [1]);
      assert.deepEqual(times(1.5, null), [1, 1.5]);
      assert.deepEqual(times(0.5, 1.5), [0.5]);
      assert.deepEqual(times(0.5, null, true), [0.5]);
    });
  });

  test("a touch that was found strikes by the law that lets both touch", (): void => {
    const found = playBlow({ law: { type: "solid", rebound: 0.5, friction: 0, moves: "a" } }, (timed) => {
      const meeting: number = timed.staging.statements.findIndex(({ statement }) => statement.type === "meeting");
      return strikesAt({ ...timed, touches: [{ meeting, relation: -1, second: 1.5, a: on(0), b: on(1) }] }).get(1.5)!;
    });
    assert.deepEqual(found.map(({ kind, a, b, answers, holds, response }) => [kind, a.body, b.body, answers, holds, response.restitution]), [
      ["touch", 0, 1, [true, false], [], 0.5],
    ]);
  });

  test("a relation is one at each edge that has a speed", (): void => {
    const holds = (edges: Parameters<typeof meetAt>[4]): readonly IStrike[] =>
      strikes(undefined, [meetAt("bears", spanOf(atMoment("hit"), atMoment("lands")), onBody("hand", "middle"), onBody("block", "middle"), edges)]);
    assert.deepEqual(holds({}), []);
    assert.deepEqual(
      holds({ begin: { over: 0.2, speed: 0.5 }, end: { over: 0.2, speed: 2 } }).map(({ kind, second, parts }) => [kind, second, parts]),
      [["begin", 1, 0], ["end", 2, 2]],
    );
  });
});
