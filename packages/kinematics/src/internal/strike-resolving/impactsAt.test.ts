import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieVector3,
  IAutoMovieStagingGoal,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findingsOf } from "../finding-placing/findingsOf";
import { readPose } from "../frame-moving/readPose";
import type { IStop } from "../joint-keeping/IStop";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { viewPieces } from "../motion-measuring/viewPieces";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playBlow } from "../test/trial/playBlow";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { IStrike } from "./IStrike";
import { eventsOfImpacts } from "./eventsOfImpacts";
import { impactsAt } from "./impactsAt";
import { meetOutside } from "./meetOutside";
import { strikesAt } from "./strikesAt";
import { struckTurnings } from "./struckTurnings";
import { writeImpact } from "./writeImpact";

type IMet = ReturnType<typeof impactsAt>["value"]["met"][number];
type ISite = Parameters<typeof createBlockRig>[0]["sites"][number];

interface IWorldReading {
  readonly gap: number;
  readonly reverse: boolean;
  readonly site: boolean;
  readonly hits: readonly number[][];
  readonly gains: readonly number[];
  readonly issues: readonly string[];
  readonly events: readonly number[];
}

interface IJointReading {
  readonly reverse: boolean;
  readonly rebound: number;
  readonly moves: "a" | "none";
  readonly rate: number;

  /** Mass sweeps of the moving body. */
  readonly sweeps: number;
  readonly resolves: number;

  /** Momentum along Y that it gains, newton seconds. */
  readonly gained: number | undefined;
  readonly hits: readonly (number | undefined)[][];
  readonly gains: readonly number[];
  readonly findings: readonly string[];
  readonly outgoing: number | undefined;
}

interface ISlowReading {
  readonly speed: number;
  readonly met: readonly number[];
  readonly transfers: readonly number[];
  readonly events: readonly number[];
  readonly findings: readonly string[];
}

const EXACT: number = 1e-6;
const ELASTIC: IAutoMovieStagingMeetingLaw = { type: "solid", rebound: 1 };

/** What each body gains along Y, by its number, with how many pairs met. */
const gainsOf = (law: IAutoMovieStagingMeetingLaw, short: number = 0): { readonly met: number; readonly gains: ReadonlyMap<number, number> } =>
  playBlow({ law, short }, (timed, pieces) => {
    const { met, gains } = impactsAt(timed, pieces, strikesAt(timed).get(1)!).value;
    return { met: met.length, gains: new Map(gains.map(({ body, impulse }) => [body, impulse.y])) };
  });

describe("An impact between two bodies that are led", (): void => {
  test("an unrelated body is never posed for an impact, even when it begins at the impact", () => {
    const other = createBlockRig({
      id: "other", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
    });
    playBlow({ law: ELASTIC }, (timed, pieces) => {
      const answer = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
      assert.equal(answer.value.met.length, 1);
      const { staging } = timed.staging;
      withTimed({
        ...staging, bodies: [...staging.bodies, placeBody("other", other)],
      }, (input) => {
        for (const start of [0, 1]) {
          let reads = 0;
          const extra: IAutoMovieResolvedPieces = {
            ...pieces[1]!, body: 2, interval: { start, end: 3 },
            get place() {
              ++reads;
              return pieces[1]!.place;
            },
          };
          const actual = impactsAt(input, [...pieces, extra], strikesAt(input).get(1)!);
          assert.deepEqual(actual, answer);
          assert.equal(reads, 0);
        }
      });
    });
  });

  test("a world target delivers an impulse only to a surface that the motion actually reaches", (): void => {
    const half: IAutoMovieVector3 = { x: 0.1, y: 0.1, z: 0.1 };
    const top: ISite = { id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.1, z: 0 } } };
    const moving: playStated.IBody = {
      id: "driven", rig: createBlockRig({ id: "driver", half, mass: 2, sites: [top] }),
      place: [0, [-1.2, 1], 0],
    };
    const wall: IAutoMovieRig = createBlockRig({ id: "panel", half, mass: null, sites: [] });
    function observe(gap: number, reverse: boolean, site: boolean): IWorldReading {
      const other: playStated.IBody = { id: "stop", rig: wall, fixed: true, place: [0, gap, 0] };
      const { staging, motion }: playStated.IPlayed = playStated({
        end: 1, bodies: reverse ? [other, moving] : [moving, other],
        statements: [{
          type: "meeting", id: "limit", during: spanOf(atMoment("start")),
          a: { bodies: [moving.id] }, b: { bodies: [other.id] }, law: { type: "solid", rebound: 0 },
        }, goalOnPlace("arrive", atMoment("last"), onBody(moving.id, site ? "top" : undefined), {
          x: 0, y: site ? -0.1 : -0.2, z: 0,
        })],
      });
      const pieces: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, motion);
      return withTimed(staging.staging, (timed: ITimed): IWorldReading => {
        const positions: readonly IStrike[] = strikesAt(timed).get(1) ?? [];
        const result: ReturnType<typeof impactsAt> | null = positions.length === 0 ? null : impactsAt(timed, pieces, positions);
        return {
          gap, reverse, site,
          hits: result?.value.met.map(({ speed, normal }: IMet): number[] => [speed, normal.y]) ?? [],
          gains: result?.value.gains.map(({ impulse }: IStop): number => impulse.y) ?? [],
          issues: result ? findingsOf(result).map(({ kind }: IPasses.IFinding): string => kind) : [],
          events: eventsOfImpacts(timed, pieces, 1).map(({ second }: IAutoMovieStagedEvent): number => second),
        };
      });
    }
    const all: readonly IWorldReading[] = [false, true].flatMap((reverse: boolean): IWorldReading[] => [true, false].flatMap((site: boolean): IWorldReading[] =>
      [0, 0.25, 8].map((gap: number): IWorldReading => observe(gap, reverse, site))));
    const report: string = JSON.stringify(all);
    for (const { gap, hits, gains, issues, events } of all) {
      assert.deepEqual(issues, [], report);
      assert.deepEqual(events, gap === 0 ? [1] : [], report);
      assert.equal(hits.length, Number(gap === 0), report);
      assert.equal(gains.length, Number(gap === 0), report);
      if (gap === 0) {
        assert.deepEqual(hits, [[1, 1]], report);
        near(gains[0]!, -2, EXACT, "a two kilogram body stops at the wall");
      }
    }
  });

  test("a fixed root still transmits the changed rate of its moving joint", (): void => {
    const half: IAutoMovieVector3 = { x: 0.1, y: 0.1, z: 0.1 };
    function face(y: number): ISite {
      return { id: "face", frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } } };
    }
    const base: IAutoMovieRig = createBlockRig({ id: "base", half, mass: 1, sites: [] });
    const head: IAutoMovieRig = createBlockRig({ id: "head", half, mass: 2, sites: [face(0.1)] });
    const wall: IAutoMovieRig = createBlockRig({ id: "panel", half, mass: null, sites: [face(-0.1)] });
    const slider: IAutoMovieRig = {
      ...head, links: [...base.links, ...head.links],
      joints: [{
        id: "rail", parent: base.links[0]!.id, child: head.links[0]!.id,
        frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } },
        motion: { type: "axes", axes: [{
          id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -2, most: 2 }, rest: 0,
        }] },
      }],
    };
    const ram: playStated.IBody = {
      id: "carriage", rig: slider, fixed: true, place: [0, -2.2, 0], values: { "rail.travel": [-1, 1] },
    };
    const panel: playStated.IBody = { id: "stop", rig: wall, fixed: true };
    function observe(reverse: boolean, rebound: number, moves: "a" | "none"): IJointReading {
      const { staging, motion }: playStated.IPlayed = playStated({
        end: 1.5, instants: { arrives: 1 }, bodies: reverse ? [panel, ram] : [ram, panel],
        statements: [{
          type: "meeting", id: "limit", during: spanOf(atMoment("start")),
          a: { bodies: [ram.id], only: [{ body: ram.id, part: head.links[0]!.id }] },
          b: { bodies: [panel.id] }, law: { type: "solid", moves, rebound },
        }, {
          type: "goal", id: "seat", when: { type: "moment", at: atMoment("arrives") },
          aim: { type: "frame", frame: onBody(ram.id, "face"), in: onBody(panel.id, "face") },
        }],
      });
      const pieces: readonly IAutoMovieResolvedPieces[] = viewPieces(staging, motion);
      return withTimed(staging.staging, (timed: ITimed): IJointReading => {
        let inspected: number = 0;
        const strikes: readonly IStrike[] = strikesAt(timed).get(1)!.map((strike: IStrike): IStrike => ({
          ...strike,
          response: {
            ...strike.response,
            get friction(): number {
              ++inspected;
              return strike.response.friction;
            },
          },
        }));
        const pose: IAutoMovieResolvedPose = acceptStaged(readPose({
          ...timed, pieces, bodies: staging.bodies.keys(), second: 1, side: "left",
        }));
        const { request }: { readonly request: AutoMoviePhysicsImpact.IProps } = acceptStaged(writeImpact(timed, pieces, pose, strikes, [null]));
        const physical: ReturnType<typeof AutoMoviePhysicsImpact.resolve> = AutoMoviePhysicsImpact.resolve(request);
        const driver: number = request.bodies.findIndex(({ body }: AutoMoviePhysicsImpact.IProps["bodies"][number]): boolean => body === Number(reverse));
        const rate: number = physical.value.bodies[driver]!.rates[0]!;
        // Calibrate the number of response reads against one real solve of
        // the same request.
        const once: number = inspected;
        assert.ok(once > 0);
        inspected = 0;
        let sweeps: number = 0;
        const result: ReturnType<typeof impactsAt> = impactsAt({
          ...timed, passes: {
            ...timed.passes,
            sweepTree: (input: Parameters<IPasses["sweepTree"]>[0]): ReturnType<IPasses["sweepTree"]> => {
              if (input.pose.body === Number(reverse) && input.want.mass) ++sweeps;
              return timed.passes.sweepTree(input);
            },
          },
        }, pieces, strikes);
        return {
          reverse, rebound, moves, rate, sweeps,
          outgoing: result.value.changed.get(Number(reverse))?.get(0),
          resolves: inspected / once,
          gained: result.value.gains.find(({ body }: IStop): boolean => body === Number(reverse))?.impulse.y,
          hits: result.value.met.map(({ speed, impulse }: IMet): (number | undefined)[] => [speed, impulse?.y]),
          gains: result.value.gains.map(({ body }: IStop): number => body), findings: findingsOf(result).map(({ kind }: IPasses.IFinding): string => kind),
        };
      });
    }
    const all: readonly IJointReading[] = [false, true].flatMap((reverse: boolean): IJointReading[] => [
      observe(reverse, 0, "a"), observe(reverse, 1, "a"), observe(reverse, 1, "none"),
    ]);
    for (const { rate, sweeps, gained, resolves,rebound, moves, hits, outgoing, findings } of all) {
      assert.equal(resolves, 1, JSON.stringify(all));
      assert.equal(hits.length, 1, JSON.stringify(all));
      assert.ok(rate !== null && Math.abs(rate - (moves === "none" ? 1 : -rebound)) <= EXACT, JSON.stringify(all));
      assert.deepEqual(findings, []);
      if (moves === "a") {
        assert.equal(sweeps, 1, `one pose has one mass ${JSON.stringify(all)}`);
        assert.ok(outgoing !== undefined);
        near(outgoing, -rebound, EXACT, "the moving joint carries the outgoing speed");
        near(gained!, -2 * (1 + rebound), EXACT, "the head loses what the wall receives");
        near(hits[0]![1]!, 2 * (1 + rebound), EXACT, "the wall receives the lost momentum");
      } else {
        assert.equal(outgoing, undefined);
        assert.equal(hits[0]![1], undefined);
      }
    }
  });

  test("a solver finding follows its own stroke past another touch in either order", () => {
    const other = goalOnPlace("second", atMoment("hit"), onBody("hand", "middle"), TRIAL_ORIGIN.position);
    playBlow({ law: ELASTIC, more: [other] }, (timed, pieces) => {
      const first = strikesAt(timed).get(1)![0]!;
      const statement = timed.staging.statements.findIndex(({ statement }) => statement.id === "second");
      const address = timed.staging.staging.statements.findIndex(({ id }) => id === "second");
      const bad: IStrike = {
        ...first, statement, witness: { point: TRIAL_ORIGIN.position, normal: TRIAL_ORIGIN.position },
      };
      for (const strokes of [[first, bad], [bad, first]]) {
        const answer = impactsAt(timed, pieces, strokes);
        const faults = findingsOf(answer).filter(({ kind }) => kind === "range");
        assert.deepEqual(faults.map(({ segments, value }) => [segments, value]),
          [[["statements", address], strokes.indexOf(bad)]]);
      }
    });
  });

  test("a held kilogram and a two kilogram slide stop together whichever reaches the wall", () => {
    const half = { x: 0.1, y: 0.1, z: 0.1 };
    const block = (id: string, mass: number | null) => createBlockRig({
      id, half, mass, sites: [0.1, -0.1].map((y) => ({
        id: y > 0 ? "top" : "bottom", frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } },
      })),
    });
    const head = block("head", 2);
    const slider: IAutoMovieRig = {
      ...head, links: [...createBlockRig({ id: "base", half, mass: 1, sites: [] }).links, ...head.links],
      joints: [{
        id: "rail", parent: "baseBody", child: "headBody",
        frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 2, z: 0 } },
        motion: { type: "axes", axes: [{
          id: "travel", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: -2, most: 2 }, rest: 0,
        }] },
      }],
    };
    for (const direct of [true, false]) for (const reverse of [false, true]) {
      const front = direct ? "ram" : "load";
      const rear = direct ? "load" : "ram";
      const bodies: playStated.IBody[] = [
        { id: "ram", rig: slider, fixed: true, place: [0, direct ? -2.2 : -2.4, 0], values: { "rail.travel": [-1, 1] } },
        { id: "load", rig: block("load", 1), place: [0, [direct ? -1.4 : -1.2, 1], 0] },
        { id: "wall", rig: block("wall", null), fixed: true },
        { id: "other", rig: block("other", 1), place: [0, 0.2, 0] },
      ];
      if (reverse) bodies.reverse();
      const whole = spanOf(atMoment("start"), atMoment("last"));
      const { staging, motion } = playStated({
        end: 1.5, instants: { hit: 1 }, bodies,
        statements: [
          meetAt("held", whole, onBody(rear, "top"), onBody(front, "bottom")),
          meetAt("behind", whole, onBody("wall", "top"), onBody("other", "bottom")),
          {
            type: "meeting", id: "limit", during: whole,
            a: { bodies: [front], only: [{ body: front, part: direct ? "headBody" : "loadBody" }] },
            b: { bodies: ["wall"] }, law: { type: "solid", moves: "a", rebound: 0 },
          },
          {
            type: "goal", id: "seat", when: { type: "moment", at: atMoment("hit") },
            aim: { type: "frame", frame: onBody(front, "top"), in: onBody("wall", "bottom") },
          },
        ],
      });
      const pieces = viewPieces(staging, motion);
      withTimed(staging.staging, (timed) => {
        const strikes = strikesAt(timed).get(1)!;
        const ram = bodies.findIndex(({ id }) => id === "ram");
        const load = bodies.findIndex(({ id }) => id === "load");
        const other = bodies.findIndex(({ id }) => id === "other");
        const pose = acceptStaged(readPose({ ...timed, pieces, bodies: bodies.keys(), second: 1, side: "left" }));
        const { request } = acceptStaged(writeImpact(timed, pieces, pose, strikes, [null]));
        assert.equal(request.joins.length, 1);
        assert.ok(request.bodies.every(({ body }) => body !== other));
        assert.equal(request.bodies.length, 3);
        const result = impactsAt(timed, pieces, strikes);
        assert.deepEqual(findingsOf(result), []);
        const { gains, changed, met } = result.value;
        assert.equal(met.length, 1);
        near(met[0]!.impulse!.y, 3, EXACT, "the wall stops three kilograms at one metre per second");
        assert.equal(gains.length, 2);
        near(gains.find(({ body }) => body === ram)!.impulse.y, -2, EXACT, "moving head");
        near(gains.find(({ body }) => body === load)!.impulse.y, -1, EXACT, "held load");
        near(changed.get(ram)!.get(0)!, 0, EXACT, "the slide stops even on an indirect hit");
      });
    }
  });

  test("a nonzero impulse on a slower approach still has its impact event", (): void => {
    const observations: readonly ISlowReading[] = [3, 0.003, 0].map((speed: number): ISlowReading => playBlow({ law: ELASTIC }, (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]): ISlowReading => {
      const moving: readonly IAutoMovieResolvedPieces[] = pieces.map((part: IAutoMovieResolvedPieces): IAutoMovieResolvedPieces => {
        if (part.body !== 0) return part;
        const place: IAutoMovieStagedCurve = part.place!;
        const coefficients: Float64Array = place.coefficients.slice();
        coefficients[4] = -speed;
        coefficients[5] = speed;
        return { ...part, place: { ...place, coefficients } };
      });
      const result: ReturnType<typeof impactsAt> = impactsAt(timed, moving, strikesAt(timed).get(1)!);
      return {
        speed, met: result.value.met.map((item: IMet): number => item.speed),
        transfers: result.value.gains.map(({ impulse }: IStop): number => impulse.y),
        events: eventsOfImpacts(timed, moving, 1).map((event: IAutoMovieStagedEvent): number => event.second),
        findings: findingsOf(result).map(({ kind }: IPasses.IFinding): string => kind),
      };
    }));
    for (const { speed, met, transfers, events, findings } of observations) {
      assert.deepEqual(findings, [], JSON.stringify(observations));
      assert.equal(met.length, Number(speed > 0), JSON.stringify(observations));
      assert.deepEqual(events, speed > 0 ? [1] : [], JSON.stringify(observations));
      if (speed > 0) {
        near(met[0]!, speed, EXACT, "closing speed");
        near(transfers[0]!, -2 * speed, EXACT, "incoming momentum");
        near(transfers[1]!, 2 * speed, EXACT, "outgoing momentum");
      }
    }
  });

  test("two equal ones that rebound whole change their speeds", (): void => {
    const { met, gains } = gainsOf(ELASTIC);
    assert.equal(met, 1);
    near(gains.get(0)!, -6, EXACT, "2 kg from 3 m/s to rest");
    near(gains.get(1)!, 6, EXACT, "2 kg from rest to 3 m/s");
  });

  test("without a rebound they go on together", (): void => {
    const { gains } = gainsOf({ type: "solid", rebound: 0 });
    near(gains.get(0)!, -3, EXACT, "half of the momentum");
    near(gains.get(1)!, 3, EXACT, "the other half");
  });

  test("a solved arrival takes the place of that of the movement, and the movement gives every body that is not solved", (): void => {
    playBlow({ law: ELASTIC }, (timed, pieces) => {
      const strikes: readonly IStrike[] = strikesAt(timed).get(1)!;
      const { bodies }: IAutoMovieResolvedPose = acceptStaged(readPose({ ...timed, pieces, bodies: [0, 1], second: 1, side: "left" }));
      const bare: ReturnType<typeof impactsAt> = impactsAt(timed, pieces, strikes);
      // The pose of the movement itself changes nothing, whichever body it holds.
      for (const known of [[], [bodies[0]!], [bodies[1]!], bodies])
        assert.deepEqual(impactsAt(timed, pieces, strikes, { bodies: known }), bare);
      // The hand comes with 5 m/s and not with the 3 m/s of the movement. The block is not solved and rests.
      const faster: IAutoMovieResolvedPose = {
        bodies: [{ ...bodies[0]!, velocity: { linear: { x: 0, y: 5, z: 0 }, angular: { x: 0, y: 0, z: 0 } } }],
      };
      const { met, gains } = impactsAt(timed, pieces, strikes, faster).value;
      near(met[0]!.speed, 5, EXACT, "closing speed");
      near(gains.find(({ body }) => body === 0)!.impulse.y, -10, EXACT, "2 kg from 5 m/s to rest");
      near(gains.find(({ body }) => body === 1)!.impulse.y, 10, EXACT, "2 kg from rest to 5 m/s");
      // A hand that was solved short of the block meets nothing.
      const { root } = bodies[0]!;
      const short: IAutoMovieResolvedPose = {
        bodies: [{ ...bodies[0]!, root: { ...root, position: { ...root.position, y: root.position.y - 0.1 } } }],
      };
      assert.deepEqual(impactsAt(timed, pieces, strikes, short).value.met, []);
    });
  });

  test("one that goes on as before gives twice its speed and gains nothing", (): void => {
    const { gains } = gainsOf({ type: "solid", rebound: 1, moves: "b" });
    assert.equal(gains.has(0), false);
    near(gains.get(1)!, 12, EXACT, "2 kg from rest to 6 m/s");
  });

  test("a stated departure is given, and a strike that would give another one is a warning", (): void => {
    const lands: IAutoMovieStagingGoal = goalOnPlace("there", atMoment("lands"), onBody("block"), { x: 4, y: 0, z: 0 });
    playBlow({ law: ELASTIC, leaves: [4, 0, 0], more: [lands] }, (timed, pieces) => {
      const found = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
      const gain = found.value.gains.find(({ body }) => body === 1)!;
      near(gain.impulse.x, 2 * 4, 0.01, "2 kg over 4 m in a second");
      assert.equal(found.success, true);
      assert.deepEqual(findingsOf(found).map(({ kind, severity }) => [kind, severity]), [["missed", "warning"]]);
    });
  });

  test.each([[1, 1], [2, 1.5]])("a hand never goes on faster than the block that leaves before it at a stated %d m/s", (stated, left): void => {
    // Without a rebound 2 kg at 3 m/s and 2 kg at rest go on at 1.5 m/s. Only a slower block stops the hand further.
    const y: number = stated - 9.80665 / 2;
    const lands: IAutoMovieStagingGoal = goalOnPlace("there", atMoment("lands"), onBody("block"), { x: 0, y, z: 0 });
    playBlow({ law: { type: "solid", rebound: 0 }, leaves: [0, y, 0], more: [lands] }, (timed, pieces) => {
      const { gains } = impactsAt(timed, pieces, strikesAt(timed).get(1)!).value;
      const gained = (body: number): number => gains.find((one) => one.body === body)!.impulse.y;
      near(gained(1), 2 * stated, 1e-3, "2 kg from rest to the stated speed");
      near(gained(0), 2 * (left - 3), 1e-3, "2 kg from 3 m/s to what is left");
    });
  });

  test("an end that does not get there meets nothing", (): void => {
    const { met, gains } = gainsOf(ELASTIC, 0.1);
    assert.deepEqual([met, gains.size], [0, 0]);
  });

  test("an end that the surface of the other one keeps from its place meets it there", (): void => {
    // Two cubes of 0.2 m touch while their middles are 0.2 m apart. Equal masses swap 2 kg at 3 m/s.
    const { met, gains } = gainsOf(ELASTIC, 0.2);
    assert.equal(met, 1);
    near(gains.get(0)!, -6, EXACT, "the hand gives its push");
    near(gains.get(1)!, 6, EXACT, "the block gets it");
  });

  test("the masses get it as pushes whose sum is nothing", (): void => {
    const pushes = playBlow({ law: ELASTIC }, (timed, pieces) => meetOutside(timed, pieces, EMPTY_OUTSIDE, 0).influences.pushes);
    assert.deepEqual(pushes.map(({ second }) => second), pushes.map(() => 1));
    assert.deepEqual([...new Set(pushes.map(({ body }) => body))].sort(), [0, 1]);
    near(pushes.reduce((sum, { impulse }) => sum + impulse.y, 0), 0, EXACT, "momentum of both");
    assert.equal(playBlow({}, (timed, pieces) => meetOutside(timed, pieces, EMPTY_OUTSIDE, 0)), EMPTY_OUTSIDE);
  });

  test("a push beside the centre turns the body", (): void => {
    const turnings = playBlow({ law: ELASTIC, site: "side" }, (timed, pieces) => struckTurnings(timed, pieces, 1));
    // A cube of 2 kg whose half side is 0.1 m, met 0.1 m beside its centre by another 2 kg.
    const inertia: number = (2 / 3) * (0.1 * 0.1 + 0.1 * 0.1);
    const push: number = (2 * 3) / (1 / 2 + 1 / 2 + (0.1 * 0.1) / inertia);
    const { change, angular } = turnings.get(1)!;
    near(change.z, AutoMovieGeometryMath.degrees((0.1 * push) / inertia), 1e-3, "degrees per second about Z");
    assert.deepEqual([turnings.size, angular], [1, null]);
  });

  test("the motion tells it once, and not behind its end", (): void => {
    const eventsUntil = (end: number) => playBlow({ law: ELASTIC }, (timed, pieces) => eventsOfImpacts(timed, pieces, end));
    const [event, ...others] = eventsUntil(Infinity);
    assert.deepEqual([others.length, event!.kind, event!.second, [...event!.bodies]], [0, "impact", 1, [0, 1]]);
    near(event!.speed!, 3, EXACT, "closing speed");
    near(event!.normal!.y, 1, EXACT, "from the hand to the block");
    near(event!.impulse!.y, 6, EXACT, "push on the block");
    assert.deepEqual(eventsUntil(0.5), []);
  });
});
