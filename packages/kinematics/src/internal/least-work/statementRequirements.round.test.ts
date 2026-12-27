import type { IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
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
import { findRequirements } from "./findRequirements";
import { keepAnswers } from "./keepAnswers";
import { prepareHeldReads } from "./prepareHeldReads";

test("a wheel is followed once for the time that it rolls and for both edges of it", (): void => {
  const interval = { start: 0, end: 3 };
  const edge = { over: 0, speed: 0, speedTolerance: 0.001 };
  const still = (body: number, y: number): IAutoMovieResolvedPieces => ({
    body, interval, holder: -1, coordinates: body === 0 ? [] : [null], still: new Float64Array(body),
    place: standCurve("place", [0, y, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval),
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
      pieces: [still(0, -0.5), { ...still(1, 0.25), place: lineCurve("place", 0, 3, [0, 0.25, 0], [0, 0.25, 3]) }],
    };
    const measure = vi.spyOn(AutoMovieKinematicsStatementMeasuring, "measure");
    const answers = findRequirements(props, keepAnswers(props), prepareHeldReads(props));
    const asked = measure.mock.calls.map(([{ second, side, rolled }]) => ({ at: `${second} ${side}`, rolled }));
    measure.mockRestore();
    // Both edges are read from outside of the time and the inside too.
    const seconds: ReadonlySet<string> = new Set(asked.map(({ at }) => at));
    for (const at of ["1 left", "1 right", "2 left", "2 right"]) assert.ok(seconds.has(at), [...seconds].join());
    // What has slipped is kept once each time that the wheel is followed.
    assert.equal(new Set(asked.flatMap(({ rolled }) => (rolled ?? []).map(({ kept }) => kept))).size, 1);
    // The wheel does not turn, so it slides along.
    assert.ok(answers.some(({ violations }) => violations.some(({ remains: { value, unit } }) => unit === "m" && Math.abs(value) > 0.9)));
  });
});
