import { vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieQuaternion,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingCycle,
  IAutoMovieStaging,
  IAutoMovieStagingRotation,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { carryMotion } from "../test/carryMotion";
import { readStaged } from "../test/readStaged";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const X: IAutoMovieVector3 = { ...ORIGIN, x: 1 };
const Y: IAutoMovieVector3 = { ...ORIGIN, y: 1 };
const Z: IAutoMovieVector3 = { ...ORIGIN, z: 1 };
const LEVEL: IAutoMovieQuaternion = { ...ORIGIN, w: 1 };
const TURN: IAutoMovieStagingRotation = {
  ...LEVEL,
  turns: [
    { axis: "y", degrees: { type: "sum", terms: [{ value: 180, factor: 0.5 }] } },
    { axis: "x", degrees: 90 },
  ],
};

function offset(
  rotation: IAutoMovieStagingRotation,
  from: IAutoMovieFrameReference = { type: "world" },
): IAutoMovieFrameReference {
  return { type: "offset", from, by: { position: ORIGIN, rotation } };
}

function points(rotation: IAutoMovieQuaternion, from: IAutoMovieVector3, to: IAutoMovieVector3): void {
  const seen: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, from);
  assert.ok(vclose(seen, to, 64 * Number.EPSILON), JSON.stringify({ seen, to }));
}

function at(offset: number): IAutoMovieInstantReference {
  return { type: "instant", id: "start", offset };
}

function swung(reflections: number): IAutoMovieStaging {
  return {
    ...PERSON_LIFTS_STAGING,
    end: at(1),
    statements: [
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      {
        type: "cycle", id: "once", from: at(0),
        until: { type: "passes", count: 1 }, period: { prefers: 1 },
        members: [{
          phase: 0,
          symmetries: Array.from({ length: reflections }, (): IAutoMovieStagingCycle.ISymmetry => ({ body: "person", symmetry: "other-side" })),
          statements: [{
            type: "path", id: "swings",
            during: { type: "interval", from: at(0), to: at(1) },
            pace: { type: "even", ramp: 0 },
            course: {
              type: "route",
              frame: { type: "body", body: "person", frame: "left-sole" },
              in: offset({ ...LEVEL, align: { ahead: X, up: Y } }, { type: "body", body: "person", frame: "pelvis" }),
              pieces: [{ kind: "turn", radius: 1, angle: 40, rise: 0.1 }],
              attitude: { type: "keyed", keys: [{ at: at(0), rotation: LEVEL }, { at: at(1), rotation: TURN }] },
            },
          }],
        }],
      },
    ],
  };
}

describe("Preparing local frame orientations", (): void => {
  test("declared order, reflected directions and a final quaternion all reach the reader", (): void => {
    const frames: readonly IAutoMovieFrameReference[] = [
      offset(TURN),
      offset({ ...LEVEL, align: { ahead: { ...X, x: 3 }, up: { x: 1, y: 4, z: 0 }, reflect: "x" } }),
      offset({ ...X, w: 0, align: { ahead: X, up: Y } }),
      offset({ ...LEVEL, align: { ahead: { ...Z, z: -1 } } }),
      offset({ ...X, w: 0 }),
    ];
    const reader: Reader = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({
      motion: carryMotion(), tolerance: PERSON_LIFTS_STAGING.tolerance.distance, frames,
    }));
    for (const second of [2, 0, 2]) {
      const [turned, reflected, composed, opposite, plain] = reader.read({ second });
      assert.ok(turned && reflected && composed && opposite && plain);
      points(turned.at.rotation, Y, X);
      points(turned.at.rotation, Z, { ...Y, y: -1 });
      points(reflected.at.rotation, Z, { ...X, x: -1 });
      points(reflected.at.rotation, Y, Y);
      points(composed.at.rotation, Z, { ...X, x: -1 });
      points(composed.at.rotation, Y, { ...Y, y: -1 });
      points(opposite.at.rotation, Z, { ...Z, z: -1 });
      assert.deepEqual(plain.at.rotation, { ...X, w: 0 });
    }
  });

  test("an absent direction or a parallel up leaves a usable answer with ordered findings", (): void => {
    const answer: Answer = AutoMovieKinematicsFramePlaying.prepare({
      motion: carryMotion(), tolerance: PERSON_LIFTS_STAGING.tolerance.distance,
      frames: [
        offset({ ...TURN, align: { ahead: ORIGIN } }),
        offset({ ...LEVEL, align: { ahead: X, up: X } }),
      ],
    });
    assert.ok(!answer.success);
    assert.equal(answer.errors.length, 2);
    assert.deepEqual(answer.errors[0]!.segments, ["frames", 0, "by", "rotation", "align", "ahead"]);
    assert.deepEqual(answer.errors[1]!.segments, ["frames", 1, "by", "rotation", "align", "up"]);
    const [turned, aligned] = answer.value.read({ second: 0 });
    assert.ok(turned && aligned);
    points(turned.at.rotation, Y, X);
    points(aligned.at.rotation, Z, X);
  });

  test("a symmetry acts on the prepared offset and attitude key in the same axes", (): void => {
    for (const count of [0, 1, 2]) {
      const staged: IAutoMovieResolvedStaging = acceptStaged(readStaged(swung(count)));
      const path: IAutoMovieResolvedStatement["statement"] = staged.statements.find(
        (one: IAutoMovieResolvedStatement): boolean => one.statement.type === "path",
      )!.statement;
      assert.ok(path.type === "path" && path.course.type === "route");
      const { attitude, in: frame } = path.course;
      assert.ok(attitude?.type === "keyed" && frame.type === "offset");
      const expected: IAutoMovieVector3 = count === 1 ? { ...X, x: -1 } : X;
      points(frame.by.rotation, Z, expected);
      points(attitude.keys[1]!.rotation, Y, expected);
      assert.ok(!("turns" in attitude.keys[1]!.rotation));
      assert.ok(!("align" in frame.by.rotation));
    }
  });
});

type Answer = ReturnType<typeof AutoMovieKinematicsFramePlaying.prepare>;
type Reader = Answer["value"];
