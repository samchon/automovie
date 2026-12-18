import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModelCavity,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeLiddedCase } from "./AutoMovieArchetypeLiddedCase";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function create(params?: AutoMovieArchetypeLiddedCase.IParams) {
  const result = AutoMovieArchetypeLiddedCase.create(params);
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

function room(
  model: ReturnType<typeof create>,
): IAutoMovieCompiledModelCavity {
  const result = model.cavity("inside");
  assert.ok(result.success);
  return result.value;
}

/** A block standing on the floor of the room, or at a point. */
function block(
  size: IAutoMovieVector3,
  position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieCompiledModelCavity.ILoad {
  return {
    id: "book",
    pose: { position, rotation: IDENTITY },
    shapes: [
      {
        id: "book",
        material: "paper",
        kind: "box",
        halfExtents: { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
        transform: {
          position: { x: 0, y: size.y / 2, z: 0 },
          rotation: IDENTITY,
        },
      },
    ],
  };
}

describe("AutoMovieArchetypeLiddedCase", () => {
  it("leaves the room its maker states between its boards", () => {
    const outside = { width: 0.614, height: 0.414, depth: 0.414 };
    const model = create({ ...outside, wall: 0.007, mass: 10.5 });
    const { width, depth, height, frame } = model.affordance("inside");
    assert.ok(nclose(width!, 0.6, 1e-12));
    assert.ok(nclose(depth!, 0.4, 1e-12));
    assert.ok(nclose(height!, 0.4, 1e-12));
    assert.ok(vclose(frame.translation, { x: 0, y: 0.007, z: 0 }, 1e-12));

    // Thicker boards at the same outside size shut out what fitted.
    const wide = block({ x: 0.598, y: 0.1, z: 0.2 });
    assert.ok(room(model).admit(wide).success);
    const less = room(create({ ...outside, wall: 0.01 })).admit(wide);
    assert.ok(!less.success);
    assert.deepEqual(less.errors.map(({ axis }) => axis), ["width"]);
  });

  it("opens about its back edge with everything the lid bears", () => {
    const model = create();
    const opened = model.articulate({ hinge: 90 });
    assert.ok(opened.success);
    const edge: IAutoMovieVector3 = model.affordance("hinge").frame.translation;
    for (const id of ["lid", "top", "label"] as const) {
      const { x, y, z } = model.affordance(id).frame.translation;
      assert.ok(
        vclose(
          opened.value.affordance(id).frame.translation,
          { x, y: edge.y + (z - edge.z), z: edge.z - (y - edge.y) },
          1e-12,
        ),
        id,
      );
    }
    for (const id of ["inside", "left", "right"] as const)
      assert.deepEqual(
        opened.value.affordance(id).frame,
        model.affordance(id).frame,
      );
    assert.ok(!model.articulate({ hinge: 120 }).success);
  });

  it("gives up its load only with the lid up, and shuts over what fits", () => {
    const model = create();
    const book: IAutoMovieVector3 = { x: 0.2, y: 0.05, z: 0.15 };
    const up: IAutoMovieVector3 = { x: 0, y: 0.6, z: 0 };
    assert.ok(!room(model).transfer(block(book), up, {}).success);
    assert.ok(room(model).transfer(block(book), up, { hinge: 95 }).success);

    const sweep = model.sweep("hinge");
    assert.ok(sweep.success);
    const floor = model.affordance("inside").frame.translation;
    const shut = (size: IAutoMovieVector3) => {
      const met = sweep.value({
        from: 95,
        to: 0,
        obstacles: [block(size, floor)],
      });
      assert.ok(met.success);
      return met.value;
    };
    assert.equal(shut(book), null);
    const tall = shut({ x: 0.2, y: 0.5, z: 0.15 });
    assert.ok(tall !== null && tall.part === "lid" && tall.travel > 0);
  });

  it("refuses a size outside its maker's", () => {
    const result = AutoMovieArchetypeLiddedCase.create({ wall: 0.05 });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ axis }) => axis), ["wall"]);
  });
});
