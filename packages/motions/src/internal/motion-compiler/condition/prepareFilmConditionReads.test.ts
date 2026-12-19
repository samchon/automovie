import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionCondition,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { judgeMotionCondition } from "./judgeMotionCondition";
import type { IFilmConditionSources } from "./prepareFilmConditionReads";
import { prepareFilmConditionReads } from "./prepareFilmConditionReads";

describe("prepareFilmConditionReads", () => {
  // A performer turning once a second, and a cart planned 1 m along +X.
  const film: IFilmConditionSources = {
    end: 2,
    time: (): never => {
      throw new Error("No instant is named");
    },
    bones: (): never => {
      throw new Error("No extent is read");
    },
    prop: (): never => {
      throw new Error("No prop is read");
    },
    propAttachments: () => [],
    props: [],
    people: [
      {
        body: {} as IAutoMovieMotionHumanBody,
        reader: reader("rider", (t) => frame(0, 360 * t)),
      },
    ],
    entities: [
      {
        entity: { id: "cart" } as IAutoMovieMotionHumanPerformance.IEntity,
        reader: reader("cart", () => frame(1, 0)),
        plan: undefined,
      },
      {
        entity: { id: "wagon" } as IAutoMovieMotionHumanPerformance.IEntity,
        reader: undefined,
        plan: undefined,
      },
    ],
  };
  const facing = (
    body: IAutoMovieMotionFrameTarget,
    toward: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionCondition => ({
    type: "facing",
    body,
    toward,
    aim: 30,
    half: 30,
    from: 0,
    to: 2,
  });
  const judge = (condition: IAutoMovieMotionCondition) =>
    judgeMotionCondition(
      condition,
      prepareFilmConditionReads(film, 1 / 64),
      "$input",
    );

  test("reads a performer and a planned entity through their readers", () => {
    const verdict = judge(
      facing({ type: "root", entity: "rider" }, { type: "root", entity: "cart" }),
    );
    assert.ok(verdict.success, JSON.stringify(verdict));
    assert.equal(verdict.value.holds.length, 2);
    for (const [turn, window] of verdict.value.holds.entries()) {
      close(window.from, turn + 1 / 12);
      close(window.to, turn + 1 / 4);
    }
  });

  test("refuses what a finished film cannot resolve, at its path", () => {
    const refused = (condition: IAutoMovieMotionCondition): string[] => {
      const verdict = judge(condition);
      assert.ok(!verdict.success);
      assert.equal(verdict.value, null);
      return verdict.errors.map(({ path }) => path);
    };
    const rider: IAutoMovieMotionFrameTarget = { type: "root", entity: "rider" };
    // No acting entity fills a leaf in.
    assert.deepEqual(refused(facing({ type: "root" }, rider)), [
      "$input.body.entity",
    ]);
    // Neither an unknown entity nor one not yet planned is read.
    assert.deepEqual(
      refused(facing(rider, { type: "root", entity: "horse" })),
      ["$input.toward.entity"],
    );
    assert.deepEqual(
      refused(facing(rider, { type: "root", entity: "wagon" })),
      ["$input.toward.entity"],
    );
    // A lower face depends on the pose an operation is entered in.
    assert.deepEqual(
      refused(
        facing(
          { type: "segment", entity: "rider", link: "hips", share: 0, face: "down" },
          rider,
        ),
      ),
      ["$input.body.face"],
    );
  });
});

function frame(x: number, heading: number): IAutoMovieRigidTransform {
  return {
    position: { x, y: 0, z: 0 },
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      heading,
    ),
  };
}

function reader(
  entity: string,
  root: (t: number) => IAutoMovieRigidTransform,
): IAutoMovieMotionEntityReader {
  const unread = (): never => {
    throw new Error(`${entity} is read only at its root`);
  };
  return {
    entity,
    root,
    link: unread,
    site: unread,
    segment: unread,
    rate: () => () => null,
    cycle: () => undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
}

function close(value: number, expected: number, within: number = 1e-9): void {
  assert.ok(Math.abs(value - expected) <= within, `${value} is not ${expected}`);
}
