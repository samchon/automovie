import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingGoal,
  IAutoMovieTolerance,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findingsOf } from "../finding-placing/findingsOf";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IStop } from "../joint-keeping/IStop";
import type { IOutside } from "../outside-influence/IOutside";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import type { IPushed } from "./IPushed";
import type { IStrike } from "./IStrike";
import { eventsOfImpacts } from "./eventsOfImpacts";
import { impactsAt } from "./impactsAt";
import { meetOutside } from "./meetOutside";
import { pushOfStrike } from "./pushOfStrike";
import { strikesAt } from "./strikesAt";

interface IDepartureReading {
  readonly speedTolerance: number;
  readonly tolerance: number | undefined;
  readonly push: number | undefined;
  readonly loss: readonly (string | undefined)[][];
  readonly gain: number | undefined;
}

interface ILaunchReading {
  readonly i: number;
  readonly reverse: boolean;
  readonly strikes: number;
  readonly push: number | undefined;
  readonly tolerance: number | undefined;
  readonly angular: number | undefined;
  readonly expectedTurn: number | undefined;
  readonly findings: readonly string[];
}

interface IImpulseReading {
  readonly short: number;
  readonly stated: boolean;
  readonly met: readonly number[];
  readonly gains: readonly number[][];
  readonly pushes: readonly number[][];
  readonly events: readonly number[];
  readonly findings: readonly string[];
}

const G: number = -TRIAL_SETTING.gravity.y;

/** Error of a push on 2 kg whose flight may miss its place by the tolerance after a second. */
const NEAR: number = 4 * TRIAL_SETTING.tolerance.distance;

/** The block shall be 4 m along X a second after the blow. */
const LANDS: IAutoMovieStagingGoal = goalOnPlace("there", atMoment("lands"), onBody("block"), { x: 4, y: 0, z: 0 });

/** What the blow has to give. */
function ask(more: readonly IAutoMovieStagingStatement[]): IPushed | null {
  return playBlow({ law: { type: "solid", rebound: 0 }, leaves: more.includes(LANDS) ? [4, 0, 0] : [0, 0, 0], more }, (timed: ITimed, pieces) => {
    const { statement } = strikesAt(timed).get(1)![0]!;
    return pushOfStrike(timed, { pieces }, statement).value;
  });
}

describe("What a strike has to give", (): void => {
  test("an authored departure uses its speed allowance independently of the position allowance", (): void => {
    const speed: number = 3.04;
    const observations: readonly IDepartureReading[] = [0.001, 0.03, 0.05].map((speedTolerance: number): IDepartureReading => {
      const leaves: IAutoMovieStagingGoal = {
        type: "goal", id: "away", when: { type: "moment", at: atMoment("hit") },
        aim: {
          type: "frame", frame: onBody("block"), in: TRIAL_WORLD,
          velocity: { linear: { x: 0, y: speed, z: 0 } }, speedTolerance,
        },
      };
      return playBlow({ law: { type: "solid", rebound: 1 }, more: [leaves] }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): IDepartureReading => {
        const strikes: readonly IStrike[] = strikesAt(timed).get(1)!;
        const asked: ReturnType<typeof pushOfStrike> = pushOfStrike(timed, { pieces }, strikes[0]!.statement);
        const answer: ReturnType<typeof impactsAt> = impactsAt(timed, pieces, strikes);
        return {
          speedTolerance, tolerance: asked.value?.tolerance, push: asked.value?.push.y,
          loss: findingsOf(answer).map(({ kind, severity }: IPasses.IFinding): (string | undefined)[] => [kind, severity]),
          gain: answer.value.gains.find(({ body }: IStop): boolean => body === 1)?.impulse.y,
        };
      });
    });
    // A full rebound exchanges the two equal masses' speeds, giving 3 m/s rather than 3.04.
    for (const row of observations) {
      assert.equal(row.tolerance, row.speedTolerance, JSON.stringify(observations));
      assert.equal(row.push, 2 * speed);
      assert.equal(row.gain, 2 * speed);
      assert.deepEqual(row.loss, row.speedTolerance < 0.04 ? [["missed", "warning"]] : [], JSON.stringify(observations));
    }
  });

  test("an authored departure uses its inclusive speed limit at every distance allowance", (): void => {
    const leaves: IAutoMovieStagingGoal = {
      type: "goal", id: "away", when: { type: "moment", at: atMoment("hit") },
      aim: {
        type: "frame", frame: onBody("block"), in: TRIAL_WORLD,
        velocity: { linear: { x: 0, y: 3.03125, z: 0 } }, speedTolerance: 0.03125,
      },
    };
    playBlow({ law: { type: "solid", rebound: 1 }, more: [leaves] }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): void => {
      const { staging }: ITimed = timed;
      const strikes: readonly IStrike[] = strikesAt(timed).get(1)!;
      for (const distance of [0.001, 0.005, 0.05]) {
        const tolerance: IAutoMovieTolerance = { ...staging.staging.tolerance, distance };
        const answer: ReturnType<typeof impactsAt> = impactsAt({
          ...timed, staging: { ...staging, staging: { ...staging.staging, tolerance } },
        }, pieces, strikes);
        assert.deepEqual(findingsOf(answer), []);
        assert.equal(answer.value.gains.find(({ body }: IStop): boolean => body === 1)?.impulse.y, 6.0625);
      }
    });
  });

  test("speed and error allowance come from the same departure, even beside other wishes", (): void => {
    const frame: IAutoMovieStagingAimFrame = {
      type: "frame", in: TRIAL_WORLD, frame: onBody("block"),
      hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
    } as const;
    const when: IAutoMovieStagingGoal["when"] = { type: "moment", at: atMoment("hit") } as const;
    const leaves: IAutoMovieStagingGoal = {
      type: "goal", id: "launch", rank: 400, when,
      aim: { ...frame, velocity: { linear: { x: 0, y: 3.04, z: 0 } }, speedTolerance: 0.004 },
    };
    const competing: IAutoMovieStagingGoal = {
      type: "goal", id: "different", rank: 800, when,
      aim: { ...frame, velocity: { linear: { x: 0, y: 1, z: 0 } }, speedTolerance: 0.0001 },
    } as const;
    const turning: IAutoMovieStagingGoal = {
      type: "goal", id: "turn", rank: 300, when,
      aim: { ...frame, velocity: { angular: { x: 0, y: 0, z: 20 } }, turnTolerance: 1 },
    } as const;
    const neighbors: readonly IAutoMovieStagingGoal[] = [
      competing,
      { ...competing, when: { type: "moment", at: atMoment("begin") } },
      { ...competing, aim: { ...frame, speedTolerance: 0.0001 } },
      turning,
      { ...turning, rank: 900 },
    ];
    const all: readonly ILaunchReading[] = neighbors.flatMap((other: IAutoMovieStagingGoal, i: number): ILaunchReading[] => [false, true].map((reverse: boolean): ILaunchReading =>
      playBlow({
        law: { type: "solid", rebound: 1 }, more: reverse ? [other, leaves] : [leaves, other],
      }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): ILaunchReading => {
        const strikes: readonly IStrike[] = strikesAt(timed).get(1)!;
        const asked: ReturnType<typeof pushOfStrike> = pushOfStrike(timed, { pieces }, strikes[0]!.statement);
        return {
          i, reverse, strikes: strikes.length, push: asked.value?.push.y, tolerance: asked.value?.tolerance,
          angular: asked.value?.angular?.z, expectedTurn: other.id === "turn" ? 20 : undefined,
          findings: findingsOf(asked).map(({ kind }: IPasses.IFinding): string => kind),
        };
      })));
    for (const { strikes, push, tolerance, angular, expectedTurn, findings } of all) {
      assert.equal(strikes, 1, JSON.stringify(all));
      assert.deepEqual([push, tolerance, angular, findings], [6.08, 0.004, expectedTurn, []], JSON.stringify(all));
    }
  });

  test("a requested departure does not turn a missed strike into an external impulse", (): void => {
    const leaves: IAutoMovieStagingGoal = {
      type: "goal", id: "launch", when: { type: "moment", at: atMoment("hit") },
      aim: {
        type: "frame", in: TRIAL_WORLD, frame: onBody("block"),
        hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
        velocity: { linear: { x: 0, y: 3, z: 0 } }, speedTolerance: 0.002,
      },
    };
    const all: readonly IImpulseReading[] = [0, 0.25, 8].flatMap((short: number): IImpulseReading[] => [false, true].map((stated: boolean): IImpulseReading =>
      playBlow({ law: { type: "solid", rebound: 1 }, short, more: stated ? [leaves] : [] }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): IImpulseReading => {
        let masses: number = 0;
        const answer: ReturnType<typeof impactsAt> = impactsAt({
          ...timed,
          passes: {
            ...timed.passes,
            sweepTree: (props: Parameters<IPasses["sweepTree"]>[0]): ReturnType<IPasses["sweepTree"]> => {
              if (props.want.mass) ++masses;
              return timed.passes.sweepTree(props);
            },
          },
        }, pieces, strikesAt(timed).get(1)!);
        if (short > 0) assert.equal(masses, 0, "a miss asks for no departure mass");
        const outside: IOutside = meetOutside(timed, pieces, EMPTY_OUTSIDE, 0);
        return {
          short, stated, met: answer.value.met.map(({ speed }: typeof answer.value.met[number]): number => speed),
          gains: answer.value.gains.map(({ body, impulse }: IStop): number[] => [body, impulse.y]),
          pushes: outside.influences.pushes.map(({ body, impulse }: IOutside.IPush): number[] => [body, impulse.y]),
          events: eventsOfImpacts(timed, pieces, 1).map(({ second }: IAutoMovieStagedEvent): number => second),
          findings: findingsOf(answer).map(({ kind }: IPasses.IFinding): string => kind),
        };
      })));
    for (const { short, met, gains, pushes, events } of all) {
      const expected: readonly number[][] = short === 0 ? [[0, -6], [1, 6]] : [];
      assert.deepEqual([met, events], short === 0 ? [[3], [1]] : [[], []], JSON.stringify(all));
      assert.deepEqual([gains, pushes], [expected, expected], JSON.stringify(all));
    }
  });

  test("a small or zero departure remains a wish when the impact would send the body away", (): void => {
    for (const [speed, impulse] of [[0.02, 0.04], [0.004, 0.008], [0, 0]] as const) {
      const leaves: IAutoMovieStagingGoal = {
        type: "goal", id: "slow", when: { type: "moment", at: atMoment("hit") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("block"),
          velocity: { linear: { x: 0, y: speed, z: 0 } }, speedTolerance: 0.05,
        },
      };
      playBlow({ law: { type: "solid", rebound: 1 }, more: [leaves] }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): void => {
        const answer: ReturnType<typeof impactsAt> = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
        const gain: IStop | undefined = answer.value.gains.find(({ body }: IStop): boolean => body === 1);
        assert.equal(gain?.impulse.y ?? 0, impulse);
        assert.deepEqual(findingsOf(answer).map(({ kind, severity }: IPasses.IFinding): (string | undefined)[] => [kind, severity]), [["missed", "warning"]]);
        assert.equal(answer.value.met.length, 1);
      });
    }
  });

  test("two speeds of one touch are a wish that the strike misses, and it is told once", (): void => {
    const wished = (id: string, body: string, speed: number): IAutoMovieStagingGoal => ({
      type: "goal", id, when: { type: "moment", at: atMoment("hit") },
      aim: {
        type: "frame", in: TRIAL_WORLD, frame: onBody(body),
        hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
        velocity: { linear: { x: 0, y: speed, z: 0 } }, speedTolerance: 0.05,
      },
    });
    const more: readonly IAutoMovieStagingGoal[] = [wished("arrives", "hand", 3), wished("leaves", "block", 1)];
    playBlow({ law: { type: "solid", rebound: 1 }, more }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): void => {
      const answer: ReturnType<typeof impactsAt> = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
      assert.deepEqual(answer.value.met.map(({ speed }) => speed), [3]);
      // It leaves as stated, although a full rebound of equal masses would give it the 3 m/s of the hand.
      assert.equal(answer.value.gains.find(({ body }: IStop): boolean => body === 1)?.impulse.y, 2);
      const told: readonly IPasses.IFinding[] = findingsOf(answer);
      assert.deepEqual(told.map(({ kind, severity, segments }) => [kind, severity, segments]), [["missed", "warning", ["statements", 3]]]);
      near(told[0]!.value as number, 2, 1e-9, "metres per second between the push and the wish");
    });
  });

  test("a stated turning that the strike does not give is told, within the error that the turning allows", (): void => {
    for (const [turnTolerance, told] of [[1, [["missed", "warning", 20]]], [20, []]] as const) {
      const leaves: IAutoMovieStagingGoal = {
        type: "goal", id: "spins", when: { type: "moment", at: atMoment("hit") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("block"), turnTolerance, speedTolerance: 0.05,
          velocity: { linear: { x: 0, y: 3, z: 0 }, angular: { x: 0, y: 0, z: 20 } },
        },
      };
      // The hand meets the middle of the block, so the push turns nothing.
      playBlow({ law: { type: "solid", rebound: 1 }, more: [leaves] }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): void => {
        const answer: ReturnType<typeof impactsAt> = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
        assert.equal(answer.value.turnings.get(1)?.z, 20);
        assert.deepEqual(findingsOf(answer).map(({ kind, severity, value }) => [kind, severity, value]), told);
      });
    }
  });

  test("a requested departure supplies no impulse to a stationary or separating pair", (): void => {
    const leaves: IAutoMovieStagingGoal = {
      type: "goal", id: "launch", when: { type: "moment", at: atMoment("hit") },
      aim: {
        type: "frame", in: TRIAL_WORLD, frame: onBody("block"),
        velocity: { linear: { x: 0, y: 3, z: 0 } }, speedTolerance: 0.05,
      },
    };
    playBlow({ law: { type: "solid", rebound: 1 }, more: [leaves] }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): void => {
      const strikes: readonly IStrike[] = strikesAt(timed).get(1)!;
      for (const rate of [0, -1]) {
        const moving: readonly IAutoMovieResolvedPieces[] = pieces.map((piece: IAutoMovieResolvedPieces): IAutoMovieResolvedPieces => {
          if (piece.body !== 0) return piece;
          const place: IAutoMovieStagedCurve = piece.place!;
          const coefficients: Float64Array = place.coefficients.slice();
          coefficients[4] = -rate;
          coefficients[5] = rate;
          return { ...piece, place: { ...place, coefficients } };
        });
        const answer: ReturnType<typeof impactsAt> = impactsAt(timed, moving, strikes);
        assert.deepEqual(answer.value.met, []);
        assert.deepEqual(answer.value.gains, []);
        assert.equal(answer.value.turnings.size, 0);
        assert.equal(meetOutside(timed, moving, EMPTY_OUTSIDE, 0), EMPTY_OUTSIDE);
      }
    });
  });

  test("nothing is asked where nobody states how the block leaves", (): void => {
    assert.equal(ask([]), null);
  });

  test("a place behind the blow tells the push and its direction", (): void => {
    const { push, normal, at, mass } = ask([LANDS])!;
    near(push.x, 2 * 4, NEAR, "4 m in a second");
    near(push.y, (2 * G) / 2, NEAR, "up and down again in a second");
    near(push.z, 0, NEAR, "nothing sideways");
    assert.ok(normal !== null);
    near(normal.x, 4 / Math.sqrt(16 + G * G / 4), 1e-3, "along the push");
    assert.deepEqual([at, mass], [{ x: 0, y: 0, z: 0 }, 2]);
  });

  test("a push that the flying block shares with another body is calculated like one that it has alone, and nothing is told", (): void => {
    const kindsOf = (other: string): readonly string[] => {
      const pushes: IAutoMovieStagingStatement = {
        type: "influence", id: "pushes", when: spanOf(atMoment("hit"), atMoment("lands")),
        law: {
          type: "force", in: TRIAL_WORLD, force: { x: 0, y: 0, z: 1 },
          at: { type: "between", members: [{ frame: onBody("block", "middle"), weight: 1 }, { frame: onBody(other, "side"), weight: 1 }] },
        },
      };
      return playBlow({ law: { type: "solid", rebound: 0 }, leaves: [4, 0, 0], more: [LANDS, pushes] }, (timed, pieces) =>
        findingsOf(pushOfStrike(timed, { pieces }, strikesAt(timed).get(1)![0]!.statement)).map(({ kind }) => kind));
    };
    assert.deepEqual([kindsOf("hand"), kindsOf("block")], [[], []]);
  });
});
