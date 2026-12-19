import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IModelContext } from "../IModelContext";
import { ModelFormCache } from "../ModelFormCache";
import { createModelContext } from "../createModelContext";
import { placeModelMembers } from "../placeModelMembers";
import { readModelPart } from "../readModelPart";
import { centreModelPart } from "./centreModelPart";
import { queryModelAnchor } from "./queryModelAnchor";

const at = (x: number, y: number, z: number): IAutoMovieModelAnchor => ({
  part: null,
  offset: { x, y, z },
});

/** A trunk along Z, a bar standing on the floor and an open pipe's two walls. */
const PARTS: readonly IAutoMovieModelElement[] = [
  {
    id: "trunk",
    shape: {
      type: "strut",
      section: { width: 0.4, depth: 0.6 },
      from: at(0, 1, -1),
      to: at(0, 1, 1),
    },
  },
  {
    id: "post",
    shape: { type: "strut", radius: 0.1, from: at(3, 0, 0), to: at(3, 2, 0) },
  },
  {
    id: "walls",
    shape: {
      type: "loft",
      closed: true,
      outer: [
        { y: 0, radius: 0.5, segments: 8 },
        { y: 1, radius: 0.5, segments: 8 },
      ],
      inner: [
        { y: 0, radius: 0.4, segments: 8 },
        { y: 1, radius: 0.4, segments: 8 },
      ],
    },
  },
];

function place(parts: readonly IAutoMovieModelElement[]): IModelContext {
  const context: IModelContext = createModelContext(
    {
      name: "queried",
      dimensions: {
        family: "queried",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts: [...parts],
      physics: null,
    },
    new ModelFormCache(),
  );
  placeModelMembers(context);
  assert.deepEqual(context.errors, []);
  return context;
}

const CONTEXT: IModelContext = place(PARTS);

const query = (
  anchor: Parameters<typeof queryModelAnchor>[1],
): IAutoMovieRigidTransform => queryModelAnchor(CONTEXT, anchor);

const axis = (
  { rotation }: IAutoMovieRigidTransform,
  name: "x" | "y" | "z",
): IAutoMovieVector3 =>
  rotateVector(rotation, { x: 0, y: 0, z: 0, [name]: 1 });

describe("queryModelAnchor", () => {
  it("ends a line where it meets a part, with +Y out of the surface", () => {
    const top: IAutoMovieRigidTransform = query({
      part: "trunk",
      cast: { from: at(0.1, 5, 0.5), toward: { x: 0, y: -2, z: 0 } },
    });
    assert.ok(vclose(top.position, { x: 0.1, y: 1.3, z: 0.5 }, 1e-9));
    assert.ok(vclose(axis(top, "y"), { x: 0, y: 1, z: 0 }, 1e-9));
    // Along the trunk, so +Z points to the right of a trunk that faces +Z.
    assert.ok(vclose(axis(top, "x"), { x: 0, y: 0, z: 1 }, 1e-9));
    assert.ok(vclose(axis(top, "z"), { x: -1, y: 0, z: 0 }, 1e-9));
  });

  it("follows the start's own +Y when no direction is stated", () => {
    const { position } = query({
      part: "post",
      cast: { from: { ...at(0, 1, 0), turn: { z: -90 } } },
    });
    assert.ok(vclose(position, { x: 2.9, y: 1, z: 0 }, 1e-9));
  });

  it("leaves a hollow part on its outside", () => {
    const outside: IAutoMovieRigidTransform = query({
      part: "walls",
      cast: {
        from: { part: "walls" },
        toward: { x: 0, y: 0, z: -1 },
        stop: "exit",
      },
    });
    const inside: IAutoMovieRigidTransform = query({
      part: "walls",
      cast: { from: { part: "walls" }, toward: { x: 0, y: 0, z: -1 } },
    });
    const reach = ({ position }: IAutoMovieRigidTransform): number =>
      Math.hypot(position.x, position.z);
    assert.ok(reach(outside) > reach(inside));
    assert.ok(nclose(reach(outside) / reach(inside), 1.25, 1e-9));
    assert.ok(axis(outside, "y").z < 0 && axis(inside, "y").z > 0);
  });

  it("refuses a line that meets nothing or starts inside", () => {
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    for (const from of [at(1, 0, 0), at(0, 5, 0), at(0, 1, 0)])
      assert.throws(() => query({ part: "trunk", cast: { from, toward: up } }));
    assert.throws(() =>
      query({ part: null, cast: { from: at(0, 0, 0), toward: up } }),
    );
    assert.throws(() =>
      query({
        part: "trunk",
        cast: { from: at(0, 0, 0), toward: { x: 0, y: 0, z: 0 } },
      }),
    );
  });

  it("ends a line at a distance from a point", () => {
    // A 3-4-5 triangle: from 3 m beside the point, up until 5 m from it.
    const cast = (
      from: IAutoMovieModelAnchor,
      distance: number,
    ): IAutoMovieVector3 =>
      query({
        part: null,
        cast: {
          from,
          toward: { x: 0, y: 1, z: 0 },
          stop: { distance, from: at(0, 0, 0) },
        },
      }).position;
    assert.ok(vclose(cast(at(3, 0, 0), 5), { x: 3, y: 4, z: 0 }, 1e-12));
    assert.ok(vclose(cast(at(0, 0, 0), 5), { x: 0, y: 5, z: 0 }, 1e-12));
    // From outside it ends where it first comes that near.
    assert.ok(vclose(cast(at(3, -9, 0), 5), { x: 3, y: -4, z: 0 }, 1e-12));
    assert.throws(() => cast(at(6, 0, 0), 5));
    assert.throws(() => cast(at(3, 9, 0), 5));
    assert.throws(() => cast(at(3, 0, 0), 0));
  });

  it("ends a line at a plane and takes over its frame", () => {
    const plane: IAutoMovieModelAnchor = {
      ...at(0, 1, 0),
      turn: { z: 45 },
    };
    const end: IAutoMovieRigidTransform = query({
      part: null,
      cast: {
        from: at(2, 0, 7),
        toward: { x: 0, y: 1, z: 0 },
        stop: { plane },
      },
    });
    // The plane rises one for one along +X.
    assert.ok(vclose(end.position, { x: 2, y: 3, z: 7 }, 1e-12));
    assert.ok(
      vclose(
        axis(end, "y"),
        { x: -Math.SQRT1_2, y: Math.SQRT1_2, z: 0 },
        1e-12,
      ),
    );
    for (const toward of [
      { x: 1, y: 1, z: 0 },
      { x: 0, y: -1, z: 0 },
    ])
      assert.throws(() =>
        query({ part: null, cast: { from: at(2, 0, 7), toward, stop: { plane } } }),
      );
  });

  it("runs a line through a second place, backward to a plane behind it", () => {
    const cast = (behind?: true): IAutoMovieVector3 =>
      query({
        part: null,
        cast: {
          from: at(1, 2, 0),
          toward: { to: at(2, 4, 0) },
          stop: { plane: { part: null }, ...(behind ? { behind } : {}) },
        },
      }).position;
    // The line rises two for one, and meets the floor at the origin.
    assert.ok(vclose(cast(true), { x: 0, y: 0, z: 0 }, 1e-12));
    assert.throws(() => cast());
  });

  it("ends a line at the first of several stops it reaches", () => {
    // A rope hung from a height ends at its length or on the floor.
    const hang = (
      height: number,
      length: number,
      stop?: IAutoMovieModelAnchor.ICast["stop"],
    ): IAutoMovieRigidTransform =>
      query({
        part: null,
        cast: {
          from: at(1, height, 2),
          toward: { x: 0, y: -1, z: 0 },
          stop: stop ?? [
            { distance: length, from: at(1, height, 2) },
            { plane: { part: null } },
          ],
        },
      });
    for (const [height, length] of [[12, 4], [4, 12], [6, 6], [9.5, 4.25]] as const)
      assert.ok(
        vclose(hang(height, length).position, { x: 1, y: Math.max(0, height - length), z: 2 }, 1e-12),
      );
    // The floor's frame where it ends there.
    assert.ok(vclose(axis(hang(4, 12), "y"), { x: 0, y: 1, z: 0 }, 1e-12));
    // No stop, a plane behind among them, or none reached ahead is refused.
    assert.throws(() => hang(4, 12, []), /no stop/);
    assert.throws(
      () => hang(4, 12, [{ plane: { part: null }, behind: true }]),
      /no `behind`/,
    );
    assert.throws(() => hang(4, 12, [{ plane: at(0, 5, 0) }]), /none of its stops/);
  });

  it("finds the nearest point of a part's surface", () => {
    const side: IAutoMovieRigidTransform = query({
      part: "trunk",
      nearest: at(1, 1.1, 0.2),
    });
    assert.ok(vclose(side.position, { x: 0.2, y: 1.1, z: 0.2 }, 1e-9));
    assert.ok(vclose(axis(side, "y"), { x: 1, y: 0, z: 0 }, 1e-9));
    const round: IAutoMovieRigidTransform = query({
      part: "post",
      nearest: at(6, 1, 4),
    });
    assert.ok(vclose(round.position, { x: 3.06, y: 1, z: 0.08 }, 1e-9));
    assert.ok(vclose(axis(round, "x"), { x: 0, y: 1, z: 0 }, 1e-9));
    // On the end the part's own +Y leaves the surface.
    const end: IAutoMovieRigidTransform = query({
      part: "post",
      nearest: at(3.02, 5, 0),
    });
    assert.ok(vclose(end.position, { x: 3.02, y: 2, z: 0 }, 1e-9));
    assert.ok(vclose(axis(end, "y"), { x: 0, y: 1, z: 0 }, 1e-9));
  });

  it("finds the farthest point, and refuses a part without a solid", () => {
    const { position } = query({
      part: "trunk",
      farthest: { x: 1, y: 2, z: 3 },
    });
    assert.ok(vclose(position, { x: 0.2, y: 1.3, z: 1 }, 1e-9));
    assert.throws(() => query({ part: null, farthest: { x: 1, y: 0, z: 0 } }));
    assert.throws(() => query({ part: "gone", nearest: at(0, 0, 0) }));
  });
});

describe("centreModelPart", () => {
  it("weighs a part's solids by volume", () => {
    // A wedge's centre lies a third from its heel, not half way.
    const context: IModelContext = place([
      {
        id: "wedge",
        shape: {
          type: "convex",
          points: [-1, 1].flatMap((z) => [
            { x: 0, y: 0, z },
            { x: 3, y: 0, z },
            { x: 0, y: 3, z },
          ]),
        },
      },
    ]);
    assert.ok(
      vclose(
        centreModelPart(readModelPart(context, "wedge"))!,
        { x: 1, y: 1, z: 0 },
        1e-12,
      ),
    );
  });
});
