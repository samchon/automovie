import type {
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingReportRound,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import type { IAskedDuration } from "./IAskedDuration";
import type { IPassState } from "./IPassState";
import type { IRetimed } from "./IRetimed";
import type { ITimed } from "./ITimed";
import { boundApproaches } from "./boundApproaches";
import { layBase } from "./layBase";
import { layWays } from "./layWays";
import { leadTargets } from "./leadTargets";
import { readDeclaration } from "./readDeclaration";
import { registerPasses } from "./registerPasses";
import { setTimes } from "./setTimes";
import { settleSeconds } from "./settleSeconds";

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** A box, a cart some metres before it, and a moment that comes as late as the way between them is long. */
const follow = (props: {
  readonly apart: number;
  readonly reach: { readonly distance: number; readonly seconds: number; readonly power: number };
  readonly drives?: boolean;
}): IAutoMovieStaging => {
  const block = (id: string) => createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const drive: IAutoMovieStagingStatement = {
    type: "path", id: "drives", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
    course: {
      type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
      points: [{ place: { x: 0, y: 0, z: props.apart } }, { place: { x: 0, y: 0, z: props.apart + 4 } }],
    },
  };
  return {
    ...TRIAL_SETTING, id: "follows", end: atMoment("end"),
    bodies: [
      placeBody("box", block("box"), {}, true),
      placeBody("cart", block("cart"), { place: { position: { x: 0, y: 0, z: props.apart }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      {
        type: "instant", id: "met", location: TRIAL_LOCATION,
        bounds: [{ after: atMoment("begin"), least: 0, prefers: { type: "reach", frame: onBody("box"), to: onBody("cart"), ...props.reach } }],
      },
      ...(props.drives ? [drive] : []),
    ],
  };
};

/** A drawer that slides out by some metres up to a moment without a second of its own, or at a stated one. */
const pull = (props: {
  readonly way: number;
  readonly limits: { readonly speed?: number; readonly acceleration?: number };
  readonly second?: number;
}): IAutoMovieStaging => {
  const bar = (id: string) =>
    createBarLink({
      id, from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 0.3 }, radius: 0.05, material: "surface", mass: 1, centre: 0.5, gyration: 0.3,
    });
  const rig: IAutoMovieRig = {
    type: "rig", id: "chest", location: TRIAL_LOCATION,
    materials: [{ id: "surface", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [bar("case"), bar("drawer")],
    joints: [{
      id: "rail", parent: "case", child: "drawer", frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{ id: "out", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 5 }, rest: 0, ...props.limits }],
      },
    }],
  };
  return {
    ...TRIAL_SETTING, id: "pulls", end: atMoment("end"),
    bodies: [placeBody("chest", rig, {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 60),
      props.second === undefined
        ? { type: "instant", id: "met", location: TRIAL_LOCATION, bounds: [{ after: atMoment("begin"), least: 0 }] }
        : momentAt("met", props.second),
      {
        ...goalOnValue({ id: "opens", at: atMoment("met"), body: "chest", of: "rail", axis: "out", value: props.way, spread: 0 }),
        approach: { from: atMoment("begin") },
      },
    ],
  };
};

/** Ask every step until none gives new times, with some bounds beside those of the joints. */
const settle = (staging: IAutoMovieStaging, more: (timed: ITimed) => readonly IAskedDuration[] = () => []): { readonly met: number; readonly asked: number; readonly rounds: readonly IAutoMovieStagingReportRound[] } => {
  const db = createDatabase();
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  const answer = read(db, (context) => {
    const passes = register(context);
    const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("Every body states its rig in place."); } }));
    const ways = valueOf(layWays({ passes, ...declared }));
    const solve = (state: IPassState): IAutoMovieStagingResult<ITimed> => setTimes({ passes, ...declared, ways, state });
    let state: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
    let timed: ITimed = valueOf(solve(state));
    for (let asked: number = 0; ; ++asked) {
      const base = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      const all = [...timed.steps.keys()].map((step) => {
        const { movement, targets, plans } = valueOf(leadTargets(timed, base, step));
        return valueOf(settleSeconds(timed, state, step, movement.pieces, [...valueOf(boundApproaches(timed, movement, targets, plans)), ...more(timed)], solve));
      });
      const next: IRetimed | undefined = all.flatMap((one) => one.next ?? [])[0];
      if (next === undefined) {
        const { statements, durations } = declared.staging;
        const met: number =
          statements.find(({ statement }) => statement.type === "goal")?.to ??
          durations.find(({ prefers }) => prefers !== null && typeof prefers === "object")!.to;
        return { met: timed.schedule.seconds[met]!, asked, rounds: all.flatMap(({ rounds }) => rounds) };
      }
      ({ timed, state } = next);
    }
  });
  db.close();
  return answer;
};

describe("Seconds that follow from the poses", (): void => {
  test("the time of a distance is that of the measured case times its power", (): void => {
    const longer = settle(follow({ apart: 2.25, reach: { distance: 1, seconds: 1, power: 0.5 } }));
    near(longer.met, 1.5, 1e-9, "The second of the longer way");
    assert.deepEqual([longer.asked, longer.rounds], [1, []]);
    const cubic = settle(follow({ apart: 1, reach: { distance: 2, seconds: 3.2, power: 3 } }));
    near(cubic.met, 0.4, 1e-9, "The second of the shorter way");
  });

  test("the measured distance and one that does not count ask for nothing", (): void => {
    assert.equal(settle(follow({ apart: 1, reach: { distance: 1, seconds: 1, power: 0.5 } })).asked, 0);
    assert.equal(settle(follow({ apart: 3, reach: { distance: 1, seconds: 1, power: 0 } })).asked, 0);
  });

  test("a goal that drives on is measured twice, and what then still changes is told", (): void => {
    const { asked, rounds } = settle(follow({ apart: 1, reach: { distance: 4, seconds: 2, power: 1 }, drives: true }));
    assert.equal(asked, 2);
    assert.deepEqual(rounds.map(({ work, rounds: done, remains: { unit } }) => [work, done, unit]), [["seconds", 2, "s"]]);
  });

  test("a movement without a stated time takes the least one that its joint allows", (): void => {
    // The symmetric step bends at (3.5 - √4.25) / 8 of its time. Over 1 m in 1 s it reaches
    // 1.5 / (1 - bend) m/s and 6 / (1 - bend) m/s².
    const rest: number = 1 - (3.5 - Math.sqrt(4.25)) / 8;
    for (const way of [0.05, 1, 4]) {
      const fast = (1.5 * way) / rest;
      const steep = Math.sqrt((6 * way) / rest);
      near(settle(pull({ way, limits: { speed: 0.5 } })).met, fast / 0.5, 1e-3, `The time of ${way} m by its speed`);
      near(settle(pull({ way, limits: { acceleration: 4 } })).met, steep / 2, 1e-3, `The time of ${way} m by its acceleration`);
      near(settle(pull({ way, limits: { speed: 1, acceleration: 1 } })).met, Math.max(fast, steep), 1e-3, `The time of ${way} m by both`);
    }
  });

  /** The time that something wants up to the moment at which the drawer is open. */
  const wished = (prefers: (length: number) => number) => ({ staging, schedule: { seconds } }: ITimed): readonly IAskedDuration[] => {
    const { to } = staging.statements.find(({ statement }) => statement.type === "goal")!;
    return [{ statement: -1, bound: { from: 0, to, least: 0, most: Infinity, prefers: prefers(seconds[to]!), statement: null, limit: null } }];
  };

  test("a wished time is given once, and a limit that needs more comes before it", (): void => {
    const free = settle(pull({ way: 1, limits: {} }), wished(() => 0.7));
    near(free.met, 0.7, TRIAL_SETTING.tolerance.time, "The wished second");
    assert.deepEqual([free.asked, free.rounds], [1, []]);
    const { met } = settle(pull({ way: 1, limits: { speed: 0.5 } }));
    near(settle(pull({ way: 1, limits: { speed: 0.5 } }), wished(() => 0.7)).met, met, TRIAL_SETTING.tolerance.time, "The second of the slow drawer");
  });

  test("a wished time that hangs on itself is asked for twice, and what is left is told", (): void => {
    const { asked, rounds } = settle(pull({ way: 1, limits: {} }), wished((length) => 1 + length / 2));
    assert.equal(asked, 2);
    assert.deepEqual(rounds.map(({ work, bodies, rounds: done }) => [work, bodies, done]), [["seconds", ["chest"], 2]]);
  });

  test("a stated second stays, whether the joint can keep it or not", (): void => {
    for (const second of [1, 30]) {
      const { met, asked, rounds } = settle(pull({ way: 1, limits: { speed: 0.5 }, second }));
      assert.deepEqual([met, asked, rounds], [second, 0, []]);
    }
  });
});
