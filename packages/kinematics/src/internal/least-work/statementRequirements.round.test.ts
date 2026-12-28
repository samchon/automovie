import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createCartRig } from "../test/trial/createCartRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { watchHost } from "../test/watchHost";
import { findRequirements } from "./findRequirements";
import { followRound } from "./followRound";
import { keepAnswers } from "./keepAnswers";
import { prepareHeldReads } from "./prepareHeldReads";

test("a wheel is followed once for the time that it rolls and for both edges of it", (): void => {
  const interval = { start: 0, end: 3 };
  const edge = { over: 0, speed: 0, speedTolerance: 0.001 };
  const still = (body: number, y: number): IAutoMovieResolvedPieces => ({
    body, interval, holder: -1, coordinates: body === 0 ? [] : [null], still: new Float64Array(body),
    place: standCurve("place", [0, y, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
  });
  /** The cart drives at 1 m/s, from one height to another within a second. */
  const drives = (start: number, from: number, to: number): IAutoMovieResolvedPieces => ({
    ...still(1, 0), interval: { start, end: start + 1 }, attitude: standCurve("attitude", [0, 0, 0, 1], { start, end: start + 1 }),
    place: lineCurve("place", start, start + 1, [0, from, start], [0, to, start + 1]),
  });
  withTimed({
    ...TRIAL_SETTING, id: "rolls", end: atMoment("end"),
    bodies: [placeGround(), placeBody("cart", createCartRig("cart", [{ id: "rear" }]))],
    statements: [
      momentAt("begin", 0), momentAt("on", 1), momentAt("off", 2), momentAt("end", 3),
      {
        type: "relation", id: "rolls", during: spanOf(atMoment("on"), atMoment("off")), meet: "surfaces",
        a: onBody("ground", "floor"), b: onBody("cart", "rearTread"), begin: edge, end: edge,
        hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
      },
    ],
  }, ({ staging, schedule, reads }) => {
    const props: AutoMovieKinematicsBaseChecking.IProps = {
      staging, schedule, reads, interval, masses: [], clearances: [], wanted: [], last: null,
      // It touches the ground only while it rolls. Beside that time it is 5 m higher, and sinks before and rises behind.
      pieces: [{ ...still(0, -0.5), interval: { start: 0, end: 3.5 } }, drives(0, 5.75, 5.25), drives(1, 0.25, 0.25), drives(2, 5.25, 6)],
    };
    // Whoever follows a wheel compares the end of the relation with that of all pieces once. The ground alone has one that ends at 3.5 s.
    const follows = (act: () => unknown): number =>
      watchHost(Math, "min", act).calls.filter(([to, end, ...more]) => to === 2 && end === 3.5 && more.length === 0).length;
    assert.equal(follows(() => followRound(props, staging.statements.length - 1)), 1);
    let answers: ReturnType<typeof findRequirements> = [];
    assert.equal(follows(() => { answers = findRequirements(props, keepAnswers(props), prepareHeldReads(props)); }), 1);

    const violations = answers.flatMap((one) => one.violations);
    // Both edges are read from outside of the time, where alone the cart sinks and rises.
    const speeds = violations.filter(({ remains }) => remains.unit === "m/s").map(({ worst, remains }) => ({ worst, speed: Math.abs(remains.value) }));
    assert.deepEqual(speeds.map(({ worst }) => worst).sort(), [1, 2]);
    for (const { worst, speed } of speeds) assert.ok(Math.abs(speed - (worst === 1 ? 0.5 : 0.75)) <= 1e-9, `${speed} at ${worst}`);
    // The time itself is read from its inside, where the cart never is 5 m high. The wheel does not turn, so it slides along by 1 m.
    const lengths = violations.filter(({ remains }) => remains.unit === "m").map(({ remains }) => Math.abs(remains.value));
    assert.ok(Math.max(...lengths) > 0.9 && Math.max(...lengths) <= 1 + 1e-9, lengths.join());
  });
});
