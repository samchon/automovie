import assert from "node:assert/strict";

import type { IAutoMovieGeometryError, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import type { HumanSurfaceReader } from "./HumanSurfaceReader";
import { prepareHumanSurfaceReader } from "./prepareHumanSurfaceReader";

test("a neutral reader owns the input and all returned streams across worker messages", (): void => {
  const author: IAutoMovieHumanParameters = createHumanParameterExample();
  const calls: IAutoMovieHumanParameters[] = [];
  const read: HumanSurfaceReader = prepareHumanSurfaceReader((input) => {
    calls.push(input);
    return { success: true, value: {
      positions: [input.body.anatomy.stature!, 0, 0],
      coordinates: [0, 0], indices: [0], owners: ["head"],
    } };
  });
  const first: ReturnType<HumanSurfaceReader> = read(author);
  assert.ok(first.success);
  const expected: typeof first = structuredClone(first);
  const message: IAutoMovieHumanParameters = JSON.parse(JSON.stringify(author));
  author.body.anatomy.stature = 1750;
  for (const stream of Object.values(first.value)) stream.length = 0;
  const second: ReturnType<HumanSurfaceReader> = read({
    ...message, get pose(): never { throw new Error("neutral pose read"); },
  });
  assert.deepEqual(second, expected);
  assert.ok(second.success);
  second.value.positions[0] = NaN;
  assert.deepEqual(read(structuredClone(message)), expected);
  assert.equal(calls.length, 1);
  read(author);
  author.head.length += 1;
  read(author);
  author.extremities = { feet: {
    left: { footLength: 235, footBreadth: 91, ankleHeight: 64 },
    right: { footLength: 257, footBreadth: 95, ankleHeight: 71 },
  } };
  read(author);
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[0], message);
  assert.equal(calls[1]!.head.length, message.head.length);
  assert.equal(calls[2]!.extremities, undefined);
});

test("a refused or interrupted assembly cannot replace the last good surface or hide findings", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  const edited: IAutoMovieHumanParameters = structuredClone(input);
  edited.body.anatomy.inseam = 760;
  const finding: IAutoMovieGeometryError = {
    domain: "geometry", kind: "surface", severity: "error", path: "inseam",
    value: 760, expected: "joined surface", reason: "open boundary", fix: "check the seam",
  };
  let count: number = 0;
  const read: HumanSurfaceReader = prepareHumanSurfaceReader(() => {
    ++count;
    if (count === 2) return { success: false, value: null, errors: [finding] };
    if (count === 3) throw new Error("failed join");
    const value = { positions: [count], coordinates: [], indices: [], owners: [] };
    if (count === 4) return { success: true, value, warnings: [{ ...finding, severity: "warning" }] };
    return { success: true, value };
  });
  const first: ReturnType<HumanSurfaceReader> = read(input);
  assert.deepEqual(read(edited), { success: false, value: null, errors: [finding] });
  assert.throws(() => read(edited), /failed join/);
  assert.deepEqual(read(edited).warnings, [{ ...finding, severity: "warning" }]);
  assert.deepEqual(read(input), first);
  const next: ReturnType<HumanSurfaceReader> = read(edited);
  assert.deepEqual(next.value?.positions, [5]);
  assert.deepEqual(read(edited), next);
  assert.equal(count, 5);
});
