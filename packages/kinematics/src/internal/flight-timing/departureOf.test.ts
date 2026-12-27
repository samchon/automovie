import type { IAutoMovieResolvedPieces, IAutoMovieRig, IAutoMovieStagedCurve, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { departureOf } from "./departureOf";

/** Seconds at which a block is let go, at which a goal has it, and at which all ends. */
const [LEAVES, THERE, ENDS] = [0.4, 0.9, 1];

/** Metres from where it is let go to the goal, on the level. */
const WAY = -1;

test.each([0, 0.1, -0.3])("a block leaves toward its goal, whatever place %d m beside that the movement has it at then", (beside): void => {
  const rig: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  const begins: IAutoMovieVector3 = { x: 0.3, y: 1, z: 0 };
  withTimed({
    ...TRIAL_SETTING, id: "leaves", end: atMoment("end"),
    bodies: [placeBody("holder", rig, { place: TRIAL_ORIGIN }, true), placeBody("block", rig, { place: { ...TRIAL_ORIGIN, position: begins } })],
    statements: [
      momentAt("begin", 0), momentAt("leaves", LEAVES), momentAt("there", THERE), momentAt("end", ENDS),
      { type: "relation", id: "held", during: spanOf(atMoment("begin"), atMoment("leaves")), meet: "frames", a: onBody("holder"), b: onBody("block"), hold: {
        x: { type: "held", value: begins.x }, y: { type: "held", value: begins.y },
      } },
      goalOnPlace("reaches", atMoment("there"), onBody("block"), { ...begins, x: begins.x + WAY }),
    ],
  }, (timed): void => {
    const life = { start: 0, end: ENDS };
    const speed: number = (WAY + beside) / (THERE - LEAVES);
    const places: readonly IAutoMovieStagedCurve[] = [
      standCurve("place", [0, 0, 0], life),
      // It stands until it is let go. Then it goes evenly to the goal, or to a place beside it.
      {
        kind: "place", width: 3, times: Float64Array.of(0, LEAVES, ENDS),
        coefficients: Float64Array.of(
          begins.x, 0, 0, 0, begins.y, 0, 0, 0, 0, 0, 0, 0,
          begins.x, speed, 0, 0, begins.y, 0, 0, 0, 0, 0, 0, 0,
        ),
      },
    ];
    const pieces: readonly IAutoMovieResolvedPieces[] = places.map((place, body) => ({
      body, interval: life, holder: -1, place, attitude: standCurve("attitude", [0, 0, 0, 1], life), coordinates: [], still: new Float64Array(0),
    }));
    const held: number = timed.staging.statements.findIndex(({ statement }) => statement.id === "held");
    const { value } = departureOf(timed, pieces, 1, held, LEAVES);
    assert.ok(value);
    const time: number = THERE - LEAVES;
    // A place 0.1 m beside would change it by 0.2 m/s.
    near(value.linear.x, WAY / time, 0.001, "level speed");
    // At equal heights it rises for half of the time.
    near(value.linear.y, (-TRIAL_SETTING.gravity.y * time) / 2, 0.001, "upward speed");
  });
});
