import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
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
import { turnRoot } from "../root-carrying/turnRoot";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IPushed } from "./IPushed";
import type { IStrike } from "./IStrike";
import { eventsOfImpacts } from "./eventsOfImpacts";
import { impactsAt } from "./impactsAt";
import { meetOutside } from "./meetOutside";
import { pushOfStrike } from "./pushOfStrike";
import { strikesAt } from "./strikesAt";

interface IDepartureReading {
  readonly speedTolerance: number;
  readonly tolerance: number | null | undefined;
  readonly push: number | undefined;
  readonly loss: readonly (string | undefined)[][];
  readonly gain: number | undefined;
}

interface ILaunchReading {
  readonly i: number;
  readonly reverse: boolean;
  readonly strikes: number;
  readonly push: number | undefined;
  readonly tolerance: number | null | undefined;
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
    const arrives = wished("arrives", "hand", 3);
    const leaves = wished("leaves", "block", 1);
    for (const more of [[arrives, leaves], [leaves, arrives]]) {
      playBlow({ law: { type: "solid", rebound: 1 }, more }, check);
    }
    function check(timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): void {
      const answer: ReturnType<typeof impactsAt> = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
      assert.deepEqual(answer.value.met.map(({ speed }) => speed), [3]);
      // It leaves as stated, although a full rebound of equal masses would give it the 3 m/s of the hand.
      assert.equal(answer.value.gains.find(({ body }: IStop): boolean => body === 1)?.impulse.y, 2);
      const told: readonly IPasses.IFinding[] = findingsOf(answer);
      const index: number = timed.staging.staging.statements.findIndex(({ id }) => id === "leaves");
      assert.ok(index >= 0);
      assert.deepEqual(told.map(({ kind, severity, segments }) => [kind, severity, segments]), [["missed", "warning", ["statements", index]]]);
      assert.match(told[0]!.expected, / for leaves$/);
      assert.deepEqual(eventsOfImpacts(timed, pieces, 3).map(({ statement }) => statement.path), [["hits"]]);
      near(told[0]!.value as number, 2, 1e-9, "metres per second between the push and the wish");
    }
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

  test("the stated spin survives both an open speed and a demand for no linear gain", () => {
    for (const speed of [null, 0, 3]) {
      const spin: IAutoMovieStagingGoal = {
        type: "goal", id: "spin", when: { type: "moment", at: atMoment("hit") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("block"), turnTolerance: 1,
          hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
          velocity: {
            angular: { x: 0, y: 0, z: 20 },
            ...(speed === null ? {} : { linear: { x: 0, y: speed, z: 0 } }),
          },
        },
      };
      for (const short of [0, 0.25]) {
        playBlow({ law: { type: "solid", rebound: 1 }, more: [spin], short }, (timed, pieces) => {
          const answer = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
          const events = eventsOfImpacts(timed, pieces, 3);
          const turns = turnRoot(timed, pieces, {
            body: 1, until: 3, isLed: true, isAhead: false,
            phases: [{ start: 0, end: 1 }, { start: 1, end: 3 }].map((interval, phase) => ({
              interval, phase, bodies: [1], contacts: [], burdens: [],
            })),
          }, () => false);
          assert.ok(turns.success);
          const own = { rotation: TRIAL_ORIGIN.rotation, angular: TRIAL_ORIGIN.position };
          near(turns.value.read(1, "left", own).angular.z, 0, 1e-9, "before the blow");
          near(turns.value.read(1, "right", own).angular.z, short ? 0 : 20, 1e-9, "after the blow");
          assert.deepEqual(events.map(({ second }) => second), short ? [] : [1]);
          if (!short) {
            // A central elastic collision transfers 2 kg * 3 m/s. Spacing in [4, 8) is 4ε.
            const impulse = events[0]!.impulse;
            assert.ok(impulse);
            near(impulse.y, 6, 4 * Number.EPSILON, "elastic impulse in N s");
            assert.equal(impulse.y, answer.value.met[0]!.impulse?.y);
          }
          const gain = answer.value.gains.find(({ body }) => body === 1);
          assert.equal(gain?.impulse.y ?? 0, short || speed === 0 ? 0 : 6);
          assert.deepEqual(findingsOf(answer).map(({ kind, severity, value }) => [kind, severity, value]),
            short ? [] : [["missed", "warning", 20], ...(speed === 0 ? [["missed", "warning", 3]] : [])]);
        });
      }
    }
  });

  test("a ball receives only the spin perpendicular to its push from a point on its surface", () => {
    for (const [parallel, across] of [[15, 0], [0, 15], [15, 15], [60, 15]] as const) {
      const spin: IAutoMovieStagingGoal = {
        type: "goal", id: "spin", when: { type: "moment", at: atMoment("hit") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("block"), turnTolerance: 1,
          hold: { x: { type: "open" }, y: { type: "open" }, z: { type: "open" } },
          velocity: {
            linear: { x: 0, y: 1, z: 0 },
            angular: { x: 0, y: AutoMovieGeometryMath.degrees(parallel), z: AutoMovieGeometryMath.degrees(across) },
          },
        },
      };
      playBlow({ law: { type: "solid", rebound: 1 }, more: [spin] }, ({ staging: { staging } }, pieces) => {
        const [hand, ball] = staging.bodies;
        assert.ok(hand && ball && ball.rig.type === "rig");
        const rig: IAutoMovieRig = {
          ...ball.rig,
          links: [{
            id: "blockBody", mass: { mass: 1, centre: TRIAL_ORIGIN.position, moments: { x: 0.004, y: 0.004, z: 0.004 }, products: TRIAL_ORIGIN.position },
            solids: [{ id: "blockSolid", material: "surface", kind: "sphere", radius: 0.1, transform: TRIAL_ORIGIN }],
          }],
        };
        const link = rig.links[0]!;
        const sphere = link.solids[0]!;
        const mass = link.mass!;
        const box = ball.rig.links[0]!.solids[0]!;
        for (const variant of [
          { ...link, solids: [sphere, { ...box, id: "box" }] },
          { ...link, solids: [{ ...box, id: "box" }, sphere] },
          { ...link, mass: { ...mass, centre: { x: 0.01, y: 0, z: 0 } } },
          { ...link, mass: { ...mass, moments: { ...mass.moments, z: 0.005 } } },
          { ...link, mass: { ...mass, products: { ...mass.products, x: 0.001 } } },
        ]) {
          const shape = { ...rig, links: [variant] };
          withTimed({ ...staging, bodies: [hand, { ...ball, rig: shape }] }, (timed) => {
            const strike = strikesAt(timed).get(1)![0]!;
            const asked = pushOfStrike(timed, { pieces }, strike).value;
            assert.ok(asked?.normal);
            assert.deepEqual(asked.at, variant.mass!.centre);
            near(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(asked.normal, asked.push)),
              0, 1e-14, "no scalar sphere torque on an offset or compound body");
          });
        }
        withTimed({ ...staging, bodies: [hand, { ...ball, rig }] }, (timed) => {
          const strikes = strikesAt(timed).get(1)!;
          const asked = pushOfStrike(timed, { pieces }, strikes[0]!).value;
          assert.ok(asked?.normal);
          const { at, normal, push } = asked;
          near(AutoMovieGeometryVector3.length(normal), 1, 1e-14, "unit normal");
          near(AutoMovieGeometryVector3.length(at), 0.1, 1e-14, "radius in metres");
          near(normal.x, across ? -0.6 : 0, 1e-14, "transverse part");
          near(normal.y, across ? 0.8 : 1, 1e-14, "forward part");
          const moment = AutoMovieGeometryVector3.cross(at, push);
          near(moment.z, 0.004 * across, 1e-14, "angular impulse about Z");
          near(moment.y, 0, 1e-14, "no torque about the push");
          const answer = impactsAt(timed, pieces, strikes);
          assert.deepEqual(answer.value.met[0]!.normal, normal);
          assert.deepEqual(eventsOfImpacts(timed, pieces, 1)[0]!.normal, normal);
          // The named point of this blow is the centre, so the actual impulse cannot spin the ball.
          const turns = findingsOf(answer).filter(({ expected }) => expected.includes("deg/s"));
          assert.equal(turns.length, 1);
          assert.equal(turns[0]!.severity, "warning");
          near(Number(turns[0]!.value), AutoMovieGeometryMath.degrees(Math.sqrt(parallel * parallel + across * across)), 1e-9, "unmet turning");
        });
      });
    }
  });

  test("the whole change of momentum is compared with a single departure, in either contact order", () => {
    for (const direction of [1, -1]) for (const error of [0, 0.5]) {
      // Three equal masses. Two approach at 3 m/s, with opposite velocities
      // or from the same side. A plastic impact gives the mean velocity.
      const velocity = 1 + direction + error;
      const leaves: IAutoMovieStagingGoal = {
        type: "goal", id: "launch", when: { type: "moment", at: atMoment("hit") },
        aim: {
          type: "frame", in: TRIAL_WORLD, frame: onBody("block"),
          velocity: { linear: { x: 0, y: velocity, z: 0 } }, speedTolerance: 0.01,
        },
      };
      playBlow({ law: { type: "solid", rebound: 0 }, more: [leaves] }, (original, pieces) => {
        const { staging } = original.staging;
        const first = strikesAt(original).get(1)![0]!;
        const place = pieces[0]!.place!;
        const moving = [
          ...pieces,
          { ...pieces[0]!, body: 2, place: { ...place, coefficients: place.coefficients.map((value) => value * direction) } },
        ];
        const second: IStrike = {
          ...first, a: { ...first.a, body: 2 },
          witness: { point: TRIAL_ORIGIN.position, normal: { x: 0, y: direction, z: 0 } },
        };
        withTimed({ ...staging, bodies: [...staging.bodies, { ...staging.bodies[0]!, id: "other" }] }, (timed) => {
          for (const strikes of [[first, second], [second, first]]) {
            const answer = impactsAt(timed, moving, strikes);
            const { met, gains } = answer.value;
            assert.equal(met.length, 2);
            const actual = met.reduce((sum, one) => sum + one.impulse!.y, 0);
            near(actual, 2 * (1 + direction), 1e-6, "sum of both contact impulses");
            // The first body slows from 3 to the common velocity. The second
            // approaches at signed speed 3 * direction in the same world axis.
            const common = (3 + 3 * direction) / 3;
            const impulses = met.map((one) => one.impulse!.y).sort((a, b) => a - b);
            const expected = [2 * (3 - common), 2 * (3 * direction - common)].sort((a, b) => a - b);
            for (const [index, value] of impulses.entries())
              near(value, expected[index]!, 1e-6, "individual momentum transfer");
            near(gains.find(({ body }) => body === 1)?.impulse.y ?? 0, 2 * velocity, 1e-6, "declared departure");
            const findings = findingsOf(answer);
            const goal = staging.statements.findIndex(({ id }) => id === "launch");
            assert.deepEqual(findings.map(({ kind, severity, segments }) => [kind, severity, segments]),
              error ? [["missed", "warning", ["statements", goal]]] : []);
            if (error) near(Number(findings[0]!.value), error, 1e-6, "one speed discrepancy");
          }
        });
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
    const observed: unknown[] = [];
    const kindsOf = (other: string): readonly string[] => {
      const pushes: IAutoMovieStagingStatement = {
        type: "influence", id: "pushes", when: spanOf(atMoment("hit"), atMoment("lands")),
        law: {
          type: "force", in: TRIAL_WORLD, force: { x: 0, y: 0, z: 1 },
          at: { type: "between", members: [{ frame: onBody("block", "middle"), weight: 1 }, { frame: onBody(other, "side"), weight: 1 }] },
        },
      };
      return playBlow({ law: { type: "solid", rebound: 0 }, leaves: [4, 0, 0], more: [LANDS, pushes] }, (timed, pieces) => {
        const strike = strikesAt(timed).get(1)![0]!;
        const answer = pushOfStrike(timed, { pieces }, strike.statement);
        const findings = findingsOf(answer);
        observed.push({ other, statement: strike.statement, second: strike.second, findings, departure: answer.value });
        return findings.map(({ kind }) => kind);
      });
    };
    assert.deepEqual([kindsOf("hand"), kindsOf("block")], [[], []], JSON.stringify(observed));
  });
});
