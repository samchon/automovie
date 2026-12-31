import type {
  IAutoMovieFrameReference,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingGoal,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readFrameCurves } from "../curve-writing/readFrameCurves";
import type { IMoving } from "../frame-moving/IMoving";
import { frameMotion } from "../frame-moving/frameMotion";
import { lifeOfFrames } from "../frame-moving/lifeOfFrames";
import { readPose } from "../frame-moving/readPose";
import { statedUntil } from "../joint-keeping/statedUntil";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { solveSecond } from "../target-solving/solveSecond";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { followDelays } from "./followDelays";
import { lateBends } from "./lateBends";

const { distance } = TRIAL_SETTING.tolerance;
/** The first statement of a case, and the bodies of the drive. */
const FIRST: number = 4;
const [CART, BOX] = [0, 2] as const;

const late = (body: string, seconds: number): IAutoMovieFrameReference => ({ type: "delayed", frame: onBody(body), seconds });

/** A body goes at the half to a frame. */
const goes = (id: string, body: string, within: IAutoMovieFrameReference): IAutoMovieStagingGoal => {
  const goal: IAutoMovieStagingGoal = goalOnPlace(id, atMoment("half"), onBody(body), { x: 0, y: 0, z: 0 });
  assert.ok(goal.aim.type === "frame");
  return { ...goal, aim: { ...goal.aim, in: within } };
};

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}

/** Work on the drive with some statements after everything stated in it is laid. */
const drive = <Value>(added: readonly IAutoMovieStagingStatement[], work: (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[]) => Value): Value =>
  withTimed(createDrive(added), (timed) => work(timed, valueOf(layBase(timed)).pieces));

describe("A frame as it was some seconds ago", (): void => {
  test.each([16, 32])("a whole delayed hold reads its cart once per sample at %i shuffled times", (count) => {
    const delay = 0.4;
    const drive = createDrive([{
      type: "relation", id: "follow", meet: "frames",
      during: spanOf(atMoment("begin"), atMoment("end")),
      a: offsetFrom(late("cart", delay), { x: 1, y: 0, z: 0 }),
      b: onBody("box"),
    }]);
    // Declare the follower first so declaration order cannot supply the dependency.
    const bodies = [...drive.bodies].reverse().map((body) =>
      body.id === "box" ? { ...body, fixed: false } : body);
    withTimed({ ...drive, bodies }, (timed) => {
      const pieces = valueOf(layBase(timed)).pieces;
      const follower = pieces.filter(({ body }) => body === 0);
      assert.ok(follower.length > 0 && follower.every(({ holder }) => holder === -1));
      const frames = timed.staging.statements[FIRST]!.frames.slice(0, 2);
      let reads = 0;
      const cart = bodies.findIndex(({ id }) => id === "cart");
      const counted = pieces.map((piece) => piece.body !== cart ? piece : {
        ...piece,
        get place() { ++reads; return piece.place; },
      });
      for (let step = 0; step < count; ++step) {
        const second = 4 * ((step * 7) % count) / count;
        const [leader, follows] = valueOf(frameMotion(timed, counted, frames, second, "right"));
        near(follows!.at.position.x, 1, distance, "lateral offset");
        near(follows!.at.position.z, leader!.at.position.z, distance, "delayed advance");
        near(follows!.velocity.linear.z, leader!.velocity.linear.z, distance, "delayed velocity");
        if (second <= delay) near(follows!.velocity.linear.z, 0, distance, "before the cart starts");
      }
      assert.ok(reads >= count && reads <= 3 * count, `${reads} cart curve reads`);
    });
  });

  test("it is where its body was then, as fast as that was, and waits where the body began", (): void => {
    drive([goes("follows", "box", late("cart", 1))], (timed, pieces) => {
      const frame = timed.staging.statements[FIRST]!.frames[0]!;
      const cart = { type: "fixed", body: CART, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
      const at = (one: typeof frame, second: number): IMoving => valueOf(frameMotion(timed, pieces, [one], second, "right"))[0]!;
      for (const second of [1.5, 2, 3, 3.5]) {
        const [now, then] = [at(frame, second), at(cart, second - 1)];
        near(now.at.position.z, then.at.position.z, distance / 1000, `the place at ${second} s`);
        near(now.velocity.linear.z, then.velocity.linear.z, distance / 1000, `the speed at ${second} s`);
      }
      const waits: IMoving = at(frame, 0.5);
      assert.deepEqual([waits.at.position.z, waits.velocity.linear.z], [0, 0]);
    });
  });

  test("who has a way in it goes the way of the leader that much later", (): void => {
    const way: IAutoMovieStagingStatement = {
      type: "path", id: "trails", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
      course: {
        type: "points", frame: onBody("box"), in: late("cart", 1), attitude: { type: "free" },
        points: [{ place: { x: 1, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: -1 } }],
      },
    };
    drive([way], (timed, pieces) => {
      const alongOf = (body: number, second: number): number => {
        const { bodies } = valueOf(readPose({ passes: timed.passes, staging: timed.staging, pieces, bodies: [body], second, side: "left" }));
        return bodies[0]!.root.position.z;
      };
      near(alongOf(BOX, 2), alongOf(CART, 1) - 0.5, distance, "half of its own way behind the leader");
      near(alongOf(BOX, 4), alongOf(CART, 3) - 1, distance, "all of its own way behind the leader");
    });
  });

  test("a pose is given its place as something known, and reaches it", (): void => {
    drive([goes("follows", "box", late("cart", 1))], (timed, pieces) => {
      const followed: ITimed = followDelays(timed, pieces, [FIRST], [2, 2], "left");
      assert.equal(followed.tracks.length, 1);
      const { frame, place, attitude } = followed.tracks[0]!;
      assert.equal(followed.staging.statements[FIRST]!.frames[0], frame);
      const wanted: number = readFrameCurves(place, attitude, 2, "right").at.position.z;
      assert.ok(wanted > 0 && wanted < 2, "The cart has set off and is not yet at its half.");

      const { pose } = valueOf(solveSecond(timed, {
        unit: "late", second: 2, pieces, open: timed.reads.statements[FIRST]!.may, stated: statedUntil(timed, 2), solved: [],
      }));
      near(pose.bodies.find(({ body }) => body === BOX)!.root.position.z, wanted, distance, "the box at the half");
    });
  });

  test("statements without such a frame are the same objects", (): void => {
    drive([goes("follows", "box", onBody("cart"))], (timed, pieces) => {
      assert.equal(followDelays(timed, pieces, [FIRST], [2], "left"), timed);
    });
  });

  test("it bends as its body did, and lasts that much longer", (): void => {
    drive([goes("follows", "box", late("cart", 1))], ({ staging, schedule }) => {
      const { frames } = staging.statements[FIRST]!;
      assert.deepEqual(lateBends([0, 2], frames.slice(0, 1)), [0, 2, 1, 3]);
      assert.deepEqual(lifeOfFrames(staging, schedule.seconds, frames.slice(0, 1), { start: -1, end: 9 }), { start: 0, end: 5 });
    });
  });
});

describe("Two that follow each other with a delay", (): void => {
  const told = (added: readonly IAutoMovieStagingStatement[]): readonly string[] =>
    withTimed(createDrive(added), (timed) => timed.told.map(({ kind }) => kind));

  test("they are told once, because neither is finished before the other", (): void => {
    assert.deepEqual(told([goes("follows", "box", late("crate", 1)), goes("leads", "crate", late("box", 1))]), ["uncalculated"]);
  });

  test("one that follows a finished leader is not told", (): void => {
    assert.deepEqual(told([goes("follows", "box", late("cart", 1))]), []);
  });
});
