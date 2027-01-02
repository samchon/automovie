import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { relateBodies } from "../test/relateBodies";
import { placeRelationSide } from "./placeRelationSide";
import { prepareBodyPlacing } from "./prepareBodyPlacing";

const HERE: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const SPAN = { start: 0, end: 1 };

const block = (id: string, mass: number): IAutoMovieRig => ({
  type: "rig",
  id,
  links: [{
    id: "block",
    mass: { mass, centre: HERE.position, moments: { x: 1, y: 1, z: 1 }, products: HERE.position },
    solids: [],
  }],
});

const on = (body: number): IAutoMovieResolvedFrame => ({
  type: "fixed",
  body,
  link: body < 0 ? -1 : 0,
  site: -1,
  transform: HERE,
});

const still = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve => ({
  kind,
  width: kind === "place" ? 3 : 4,
  times: Float64Array.of(SPAN.start, SPAN.end),
  coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
});

test.each([-Number.EPSILON, 1 + Number.EPSILON, -0.01, 1.01, Infinity])(
  "a held contact uses the same endpoint cut as the schedule at %s",
  (second) => {
    const { staging, schedule } = relateBodies({
      bodies: [{ rig: block("carrier", 3) }], relations: [], end: 1, instants: { held: second },
    });
    const place = still("place", [1, 0, 0]);
    place.coefficients[1] = 1;
    const pieces = [{
      body: 0, interval: SPAN, holder: -1, coordinates: [], still: new Float64Array(),
      place, attitude: still("attitude", [0, 0, 0, 1]),
    }];
    const placed = placeRelationSide(
      "test", { staging, schedule: { ...schedule, phases: [] }, pieces, phase: 0 },
      {
        type: "derived", moment: 2, bodies: Int32Array.of(0), statements: new Int32Array(),
        rule: { type: "held", frame: { type: "world" }, at: { type: "instant", id: "held" } },
        of: [on(0)],
      },
      prepareBodyPlacing("test", staging, pieces, SPAN, 0.5).now, 0.5,
    );
    if (second < -0.001 || second > 1.001) {
      assert.equal(placed.success, false);
      assert.equal(placed.errors[0]!.kind, "missing");
    } else {
      assert.equal(placed.success, true);
      assert.equal(placed.value.at.position.x, second < 0 ? 1 : 2);
    }
  },
);

test("a fixed contact reads only its own sweep and a world frame reads none", () => {
  const { staging, schedule } = relateBodies({
    bodies: [block("first", 1), block("second", 2)].map((rig) => ({ rig })), relations: [], end: 1,
  });
  const pieces = [{
    body: 1, interval: SPAN, holder: -1, coordinates: [], still: new Float64Array(),
    place: still("place", [2, 0, 0]), attitude: still("attitude", [0, 0, 0, 1]),
  }];
  const placing = prepareBodyPlacing("test", staging, pieces, SPAN, 0.5, true);
  const asked: number[] = [];
  for (const body of [-1, 1]) {
    const placed = placeRelationSide("test", {
      staging, schedule, pieces, phase: 0, carriers: () => assert.fail("unexpected mass lookup"),
    }, on(body), (index) => {
      asked.push(index);
      return placing.now(index);
    }, 0.5);
    assert.ok(placed.success);
    assert.equal(placed.value.at.position.x, body < 0 ? 0 : 2);
    assert.deepEqual(asked, body < 0 ? [] : [1]);
  }
});

test("a frame on a common mass places the named body and what it carries, and no other", () => {
  const { staging, schedule } = relateBodies({
    bodies: [block("carrier", 3), block("burden", 1), block("stranger", 5)].map((rig) => ({ rig })),
    relations: [],
    end: SPAN.end,
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = [0, 4, 100].map((x, body) => ({
    body,
    interval: SPAN,
    holder: -1,
    coordinates: [],
    still: new Float64Array(),
    place: still("place", [x, 0, 0]),
    attitude: still("attitude", [0, 0, 0, 1]),
  }));
  const placing = prepareBodyPlacing("test", staging, pieces, SPAN, 0);
  const asked: number[] = [];

  const placed = placeRelationSide(
    "test",
    { staging, schedule, pieces, phase: 0, carriers: () => [{ a: on(0), b: on(1), lead: 1 }] },
    { type: "derived", rule: { type: "mass", bodies: ["carrier"] }, of: [], bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1 },
    (body) => {
      asked.push(body);
      return placing.now(body);
    },
    0,
  );

  assert.ok(placed.success);
  assert.deepEqual(asked, [0, 1]);
  assert.ok(Math.abs(placed.value.at.position.x - 1) <= Number.EPSILON);
  assert.equal(placed.value.velocity, null);

  // At t = 0 the centres are unchanged, but their independent rates
  // contribute (3 * 2 + 1 * -2) / 4 to the velocity of the mass.
  const moving = pieces.map((one, index) => {
    const place = structuredClone(one.place!);
    place.coefficients[1] = [2, -2, 100][index]!;
    return { ...one, place };
  });
  const rated = prepareBodyPlacing("test", staging, moving, SPAN, 0, true);
  const answer = placeRelationSide(
    "test",
    { staging, schedule, pieces: moving, phase: 0, carriers: () => [{ a: on(0), b: on(1), lead: 1 }] },
    { type: "derived", rule: { type: "mass", bodies: ["carrier"] }, of: [], bodies: Int32Array.of(0), statements: new Int32Array(), moment: -1 },
    rated.now, 0,
  );
  assert.ok(answer.success);
  assert.deepEqual(answer.value.at, placed.value.at);
  assert.deepEqual(answer.value.velocity?.linear, { x: 1, y: 0, z: 0 });
});
