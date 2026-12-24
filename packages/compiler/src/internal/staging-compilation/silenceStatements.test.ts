import type { IAutoMovieFrameReference, IAutoMovieResolvedStaging, IAutoMovieStagingGoal } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { cartWithout } from "../test/trial/cartWithout";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { withTimed } from "../test/trial/withTimed";
import { silenceStatements } from "./silenceStatements";

/** Numbers of the way of the cart, of its evasion and of the first goal of the box. */
const [DRIVES, EVADES, REACHES]: readonly [number, number, number] = [3, 4, 5];

/** The box goes to a frame while the cart steps aside from its way. */
const stage = (...frames: readonly IAutoMovieFrameReference[]): IAutoMovieResolvedStaging =>
  withTimed(
    createDrive([
      goalOnPlace("evades", atMoment("half"), onBody("cart"), { x: 1, y: 0, z: 2 }),
      ...frames.map((within, index): IAutoMovieStagingGoal => {
        const goal = goalOnPlace(`reaches${index}`, atMoment("half"), onBody("box"), { x: 0, y: 0, z: 0 });
        return goal.aim.type === "frame" ? { ...goal, aim: { ...goal.aim, in: within } } : goal;
      }),
    ]),
    ({ staging }) => staging,
  );

/** The body that the frame is read from at once, or `null` where another movement is asked. */
const bodyOf = ({ statements }: IAutoMovieResolvedStaging, number: number): number | null => {
  const [within] = statements[number]!.frames;
  return within?.type === "fixed" ? within.body : null;
};

describe("A staging without some of its statements", (): void => {
  test("they ask for nothing, and every other one keeps its number and its moments", (): void => {
    const staging = stage(cartWithout(["evades"]));
    const silent = silenceStatements(staging, new Set([EVADES]));
    assert.deepEqual(silent.statements.map(({ statement }) => statement.type), ["instant", "instant", "instant", "path", "instant", "goal"]);
    assert.deepEqual([silent.statements[EVADES]!.from, silent.statements[EVADES]!.to], [staging.statements[EVADES]!.from, staging.statements[EVADES]!.to]);
    assert.equal(silent.statements[DRIVES], staging.statements[DRIVES]);
    assert.equal(silent.moments, staging.moments);
  });

  test("what a touch has added to one of them goes with it", (): void => {
    const staging = stage(cartWithout(["evades"]));
    const { address } = staging.statements[EVADES]!;
    const added = { ...staging.statements[DRIVES]!, address: { ...address, path: [...address.path, "touch-0"] } };
    const typesOf = (silent: number): readonly string[] =>
      silenceStatements({ ...staging, statements: [...staging.statements, added] }, new Set([silent])).statements.map(({ statement }) => statement.type);
    assert.equal(typesOf(EVADES).at(-1), "instant");
    assert.equal(typesOf(DRIVES).at(-1), "path");
  });

  test("a frame that leaves out nothing else is an ordinary one", (): void => {
    const staging = stage(cartWithout(["evades"]), cartWithout(["drives", "evades"]), offsetFrom(cartWithout(["evades"]), { x: 0, y: 1, z: 0 }));
    assert.deepEqual([bodyOf(staging, REACHES), bodyOf(staging, REACHES + 1)], [null, null]);
    const less = silenceStatements(staging, new Set([EVADES]));
    assert.deepEqual([bodyOf(less, REACHES), bodyOf(less, REACHES + 1)], [0, null]);
    const [offset] = less.statements[REACHES + 2]!.frames;
    assert.ok(offset?.type === "derived");
    assert.deepEqual([offset.rule.type, offset.of.map(({ type }) => type)], ["offset", ["fixed"]]);
    const least = silenceStatements(staging, new Set([DRIVES, EVADES]));
    assert.deepEqual([bodyOf(least, REACHES), bodyOf(least, REACHES + 1)], [0, 0]);
  });

  test("a frame that asks for the bases alone does so in every such staging", (): void => {
    const silent = silenceStatements(stage(cartWithout()), new Set([DRIVES, EVADES]));
    assert.equal(bodyOf(silent, REACHES), null);
  });

  test("without any of them it is the same staging", (): void => {
    const staging = stage(cartWithout(["evades"]));
    assert.equal(silenceStatements(staging, new Set()), staging);
  });
});
