import type {
  IAutoMovieStaging,
  IAutoMovieStagingAttitudeAlong,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ITimed } from "../leg-solving/ITimed";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { withTimed } from "../test/trial/withTimed";
import { bindPasses } from "../test/bindPasses";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { layWays } from "../way-playing/layWays";
import { playWay } from "../way-playing/playWay";
import type { IAskedDuration } from "./IAskedDuration";
import { boundBanks } from "./boundBanks";
import { setTimes } from "./setTimes";

/** The cart goes 4 m along Z over a bend to one side, and leans as it is told. */
const createBend = (bank: IAutoMovieStagingAttitudeAlong["bank"]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive([]);
  return {
    ...drive,
    statements: drive.statements.map((one) =>
      one.type !== "path" || one.course.type !== "points" ? one : {
        ...one,
        course: {
          ...one.course,
          attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 }, bank },
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 2 } }, { place: { x: 0, y: 0, z: 4 } }],
        },
      },
    ),
  };
};

/** The same with a rig whose root may turn about its way by so many degrees a second. */
const withRoll = ({ staging }: ITimed, roll: number | null): ITimed["staging"] => ({
  ...staging,
  bodies: staging.bodies.map((body) =>
    body.id !== "cart" ? body : {
      ...body,
      rig: {
        ...body.rig,
        carriers: [{ link: 0, ends: new Int32Array(0) }],
        rig: { ...body.rig.rig, carriers: [{ link: "cartBody", ends: [], ...(roll === null ? {} : { roll }) }] },
      },
    },
  ),
});
const bound = (timed: ITimed, roll: number | null): readonly IAskedDuration[] =>
  boundBanks({ passes: timed.passes, staging: withRoll(timed, roll), seconds: timed.schedule.seconds, ways: timed.ways.map(({ way }) => way) });

/** How fast the bank changes at most when the whole staging takes so many times as long. */
const rollIn = (timed: ITimed, scale: number): number => {
  const heard: (number | null)[] = [];
  const played = playWay({
    passes: {
      ...timed.passes,
      playWay: (unit, asked) => {
        const answer = timed.passes.playWay(`${unit}/test/${scale}`, asked);
        heard.push(answer.value.roll);
        return answer;
      },
    },
    staging: timed.staging, way: timed.ways[0]!.way, seconds: timed.schedule.seconds.map((second) => scale * second),
  });
  const roll: number | null | undefined = heard.at(-1);
  assert.ok(played.success && typeof roll === "number");
  return roll;
};

describe("The time that a bank asks for", (): void => {
  // A quarter-second shift cannot match another key. A two-second shift
  // can wrongly transfer the bound to the level portion of the bank.
  for (const start of [0, 0.25, 2])
    for (const pace of ["keyed", "eased"] as const)
      test(`a translated ${pace} way keeps its roll bound on the turning interval (start ${start})`, (): void => {
        const marks = ["begin", "half", "end"];
        const drive = createBend({
          keys: marks.map((name, i) => ({ at: atMoment(name), value: i === 0 ? 0 : 20 })),
        });
        withTimed({
          ...drive,
          statements: drive.statements.map((one) => {
            if (one.type === "instant") return momentAt(one.id, start + 2 * marks.indexOf(one.id));
            if (one.type !== "path" || one.course.type !== "points") return one;
            return {
              ...one, pace: { type: pace },
              course: {
                ...one.course,
                points: marks.map((name, i) => ({ at: atMoment(name), place: { x: 0, y: 0, z: 2 * i } })),
              },
            };
          }),
        }, (timed) => {
          const requests = bound(timed, 5);
          assert.equal(requests.length, 1);
          const { from, to, least } = requests[0]!.bound;
          const seconds = timed.schedule.seconds;
          assert.equal(seconds[from], start);
          assert.equal(seconds[to], start + 2);
          // A rest-to-rest cubic peaks at 1.5 times its mean roll speed.
          near(least, 6, timed.staging.staging.tolerance.time, "20 degrees at a peak rate of 5 degrees per second");
          assert.deepEqual(bound(timed, 15), []);
        });
      });

  test("a lean that balances the turning gets the time in which it keeps its limit", (): void => {
    withTimed(createBend("balanced"), (timed) => {
      const free: number = rollIn(timed, 1);
      for (const share of [0.9, 0.5, 0.1]) {
        const [asked, ...others] = bound(timed, share * free);
        assert.ok(asked !== undefined && others.length === 0);
        const scale: number = asked.bound.least / 4;
        const kept: number = rollIn(timed, scale) / (share * free);
        // The third power holds for a small lean. This one is below 0.2 rad, and the rate
        // stays above the limit by less than its square.
        assert.ok(kept > 0.995 && kept < 1.04, `${kept} of the limit after ${scale} times the time`);
        // It falls faster than the time grows, so the ratio of the rates would ask for too much.
        assert.ok(scale > 1 && scale < 1 / share);
      }
    });
  });

  test("the bound names the way, both of its ends and the limit", (): void => {
    withTimed(createBend("balanced"), (timed) => {
      const limit: number = rollIn(timed, 1) / 2;
      const { bound: asked, statement } = bound(timed, limit)[0]!;
      const { from, to } = timed.staging.statements[3]!;
      assert.deepEqual([statement, asked.from, asked.to, asked.most], [3, from, to, Infinity]);
      assert.deepEqual(asked.limit, { type: "limit", body: "cart", part: "cartBody", field: "roll", limit: { value: limit, unit: "deg/s" } });
    });
  });

  test("one within its limit, and one without a limit, asks for nothing", (): void => {
    withTimed(createBend("balanced"), (timed) => {
      assert.deepEqual(bound(timed, 1.001 * rollIn(timed, 1)), []);
      assert.deepEqual(bound(timed, null), []);
    });
  });

  test("one with keys asks between two of them, and a fixed one for nothing", (): void => {
    // 20 degrees in 2 s from rest to rest: 15 degrees a second in the middle.
    const keyed = { keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("half"), value: 20 }, { at: atMoment("end"), value: 20 }] };
    withTimed(createBend(keyed), (timed) => {
      const asked = bound(timed, 5);
      assert.equal(asked.length, 1);
      near(asked[0]!.bound.least, 6, 1e-3, "three times the present seconds");
      assert.deepEqual([asked[0]!.bound.from, asked[0]!.bound.to].map((moment) => timed.schedule.seconds[moment]), [0, 2]);
    });
    withTimed(createBend(20), (timed) => assert.deepEqual(bound(timed, 5), []));
  });

  test("setTimes reuses a banked way played in boundBanks instead of playing it twice", (): void => {
    const drive = createBend("balanced");
    const passes = bindPasses();
    const declared = readDeclaration({ passes, staging: drive, rig: () => { throw new Error("Inline."); } });
    assert.ok(declared.success);
    const ways = layWays({ passes, ...declared.value });
    assert.ok(ways.success);
    const stagingWithRoll = {
      ...declared.value.staging,
      bodies: declared.value.staging.bodies.map((body) =>
        body.id !== "cart" ? body : {
          ...body,
          rig: {
            ...body.rig,
            carriers: [{ link: 0, ends: new Int32Array(0) }],
            rig: { ...body.rig.rig, carriers: [{ link: "cartBody", ends: [], roll: 1000 }] },
          },
        },
      ),
    };
    let playWayCalls: number = 0;
    const counted = setTimes({
      passes: {
        ...passes,
        playWay: (unit, asked) => {
          ++playWayCalls;
          return passes.playWay(unit, asked);
        },
      },
      ...declared.value,
      staging: stagingWithRoll,
      ways: ways.value,
      state: { durations: [], limits: new Map(), wanted: [] },
    });
    assert.ok(counted.success);
    assert.equal(counted.value.ways.length, 1);
    assert.equal(playWayCalls, 1);
  });
});
