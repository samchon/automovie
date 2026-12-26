import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { frameMotion } from "../frame-moving/frameMotion";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { beginChanged } from "./beginChanged";
import { playSteps } from "./playSteps";

const { distance } = TRIAL_SETTING.tolerance;
const [CART, CRATE, WRECK]: readonly number[] = [0, 1, 3];

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The cart drives until the half, and from then on a wreck is there where its top was. */
const breaks = (added: readonly IAutoMovieStagingStatement[] = []): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive([
    { type: "replace", id: "breaks", at: atMoment("half"), ends: ["cart"], begins: [{ body: "wreck", at: onBody("cart", "top") }] },
    ...added,
  ]);
  const patch = { x: 0.1, z: 0.1 };
  return {
    ...drive,
    bodies: [
      ...drive.bodies,
      {
        id: "wreck", fixed: true,
        rig: createBlockRig({ id: "wreck", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [
          { id: "top", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation }, patch },
          { id: "under", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: turnBy("z", 180) }, patch },
        ] }),
      },
    ],
    statements: drive.statements.map((one) => (one.type === "path" ? { ...one, during: spanOf(atMoment("begin"), atMoment("half")) } : one)),
  };
};

const placeOf = (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[], body: number, second: number): readonly number[] => {
  const { at: { position } } = valueOf(frameMotion(timed, pieces, [{
    type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN,
  }], second, second === 2 && body !== CART ? "right" : "left"))[0]!;
  return [position.x, position.y, position.z];
};

const play = (staging: IAutoMovieStaging, work: (timed: ITimed, movement: IMovement) => void): void =>
  withTimed(staging, (declared) => {
    const played = playSteps(declared, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.ok(played.type === "played", "the seconds stand");
    work(played.timed, played.movement);
  });

describe("The begin of bodies that take the place of another one, within the movement", (): void => {
  test("the new body is where the frame of the old one was, and stays there", (): void => {
    play(breaks(), (timed, { pieces }) => {
      const [x, y, z] = placeOf(timed, pieces, CART!, 2);
      near(z!, 4, distance, "the end of the way");
      for (const second of [2, 3, 4])
        placeOf(timed, pieces, WRECK!, second).forEach((value, axis) => near(value, [x!, y! + 0.1, z!][axis]!, distance, `${second} s, axis ${axis}`));
      // What is written and judged starts there too, and hangs on no body that is gone.
      const { start } = timed.staging.bodies[WRECK!]!;
      assert.ok(start?.in.type === "fixed" && start.in.body === -1);
      near(start.place.position.z, 4, distance, "the start");
    });
  });

  test("a thing that lies on the new body lies where that has begun", (): void => {
    const during = spanOf(atMoment("half"), atMoment("end"));
    const lies: IAutoMovieStagingStatement = meetAt("lies", during, onBody("wreck", "top"), onBody("crate", "under"));
    const staging: IAutoMovieStaging = breaks([lies]);
    // The crate begins on the wreck. A crate left unsupported before the change would already have fallen.
    play({ ...staging, bodies: staging.bodies.map((body) => body.id === "crate" ? { ...body, exists: during } : body) }, (timed, { pieces }) => {
      const [x, y, z] = placeOf(timed, pieces, WRECK!, 3);
      const [ownX, ownY, ownZ] = placeOf(timed, pieces, CRATE!, 3);
      near(ownY!, y! + 0.2, 2 * distance, "one half height on the other");
      assert.ok(Math.abs(ownX! - x!) <= 0.1 + distance && Math.abs(ownZ! - z!) <= 0.1 + distance, "over the patch");
    });
  });

  test("a step in which no change begins a body keeps everything as it is", (): void => {
    withTimed(createDrive([]), (timed) => {
      const movement: IMovement = { ...valueOf(layBase(timed)), led: [], corrections: [], masses: [] };
      for (const step of timed.steps.keys()) {
        const begun = valueOf(beginChanged(timed, movement, step));
        assert.equal(begun.timed, timed);
        assert.equal(begun.movement, movement);
      }
    });
  });
});
