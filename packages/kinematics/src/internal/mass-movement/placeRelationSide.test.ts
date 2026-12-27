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
  link: 0,
  site: -1,
  transform: HERE,
});

const still = (kind: "place" | "attitude", values: readonly number[]): IAutoMovieStagedCurve => ({
  kind,
  width: kind === "place" ? 3 : 4,
  times: Float64Array.of(SPAN.start, SPAN.end),
  coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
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
});
