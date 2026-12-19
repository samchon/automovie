import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { axisAngle } from "../rotation/quaternion/axisAngle";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelContext } from "./IModelContext";
import { ModelFormCache } from "./ModelFormCache";
import { createModelContext } from "./createModelContext";
import { placeModelAnchor } from "./placeModelAnchor";
import { placeModelMembers } from "./placeModelMembers";
import { readModelAnchor } from "./readModelAnchor";

/** A block behind a post, its underside 0.4 above the floor. */
const BLOCK: IAutoMovieModelElement = {
  id: "block",
  shape: {
    type: "convex",
    points: [-0.1, 0.1].flatMap((x) =>
      [0.4, 0.6].flatMap((y) => [-1, -0.8].map((z) => ({ x, y, z }))),
    ),
  },
};
const POST: IAutoMovieModelElement = {
  id: "post",
  shape: {
    type: "strut",
    radius: 0.02,
    round: true,
    from: { part: null, offset: { x: 0.3 } },
    to: { part: null, offset: { x: 0.3, y: 0.9, z: 1.2 } },
  },
};
const BALL: IAutoMovieModelElement = {
  id: "ball",
  shape: { type: "sphere", radius: 0.1 },
};
const BLADE: IAutoMovieModelElement = {
  id: "blade",
  shape: { type: "bar", length: 0.4, width: 0.04, depth: 0.01, segments: 2 },
};

/** The frame of an anchor that a joint or site takes. */
function find(anchor: IAutoMovieModelAnchor): IAutoMovieRigidTransform {
  const context: IModelContext = createModelContext(
    {
      name: "rest",
      dimensions: {
        family: "rest",
        values: {},
        choices: {},
        bands: {},
        figures: {},
        units: {},
      },
      parts: [BLOCK, POST, BALL, BLADE],
      physics: null,
    },
    new ModelFormCache(),
  );
  placeModelMembers(context);
  assert.deepEqual(context.errors, []);
  readModelAnchor(context, anchor, new Set());
  return placeModelAnchor(context, anchor);
}

function axis(
  { rotation }: IAutoMovieRigidTransform,
  name: "x" | "y" | "z",
): IAutoMovieVector3 {
  return rotateVector(rotation, { x: 0, y: 0, z: 0, [name]: 1 });
}

describe("locateModelAnchor", () => {
  it("aligns to the extent of the whole model", () => {
    const { position } = find({ part: null, align: { y: "min", z: "min" } });
    assert.ok(vclose(position, { x: 0, y: -0.1, z: -1 }));
  });

  it("spreads places over a disc square to the start, then shifts them", () => {
    const { position } = find({
      part: null,
      turn: { z: 90 },
      offset: { y: 0.3 },
      spread: { index: 0, count: 2, radius: 1 },
    });
    assert.ok(vclose(position, { x: 0.5, y: 0.3, z: 0 }));
  });

  it("finds a round bar's end at its anchor, not at the tip of its cap", () => {
    const { position } = find({ part: "post", align: { y: "max" } });
    assert.ok(vclose(position, { x: 0.3, y: 0.9, z: 1.2 }));
  });

  it("starts at the end of a line, then shifts and turns from there", () => {
    const onto: IAutoMovieModelAnchor = {
      part: "block",
      cast: {
        from: { part: null, offset: { x: 0.05, y: 3, z: -0.9 } },
        toward: { x: 0, y: -1, z: 0 },
      },
    };
    assert.ok(vclose(find(onto).position, { x: 0.05, y: 0.6, z: -0.9 }));
    const raised: IAutoMovieRigidTransform = find({
      ...onto,
      axes: "model",
      offset: { y: 0.2 },
      facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
    });
    assert.ok(vclose(raised.position, { x: 0.05, y: 0.8, z: -0.9 }));
    assert.ok(vclose(axis(raised, "y"), { x: 1, y: 0, z: 0 }));
  });

  it("aligns to the middle of a part's volume, which the model has not", () => {
    const { position } = find({
      part: "block",
      align: { x: "max", y: "centroid", z: "centroid" },
    });
    assert.ok(vclose(position, { x: 0.1, y: 0.5, z: -0.9 }));
    assert.throws(() => find({ part: null, align: { y: "centroid" } }));
    for (const start of [
      { nearest: { part: "post" } },
      { farthest: { x: 0, y: 1, z: 0 } },
    ])
      assert.throws(() => find({ part: null, ...start }));
  });

  it("finds a share of a bar's length, facing along the bar", () => {
    const frame: IAutoMovieRigidTransform = find({
      part: "post",
      station: { at: 0.25 },
    });
    assert.ok(vclose(frame.position, { x: 0.3, y: 0.225, z: 0.3 }));
    assert.ok(vclose(axis(frame, "x"), { x: 0, y: 0.6, z: 0.8 }));
    assert.throws(() => find({ part: "post", station: { at: 1.1 } }));
  });

  it("takes a station as its part states it and refuses another way", () => {
    const blade: IAutoMovieRigidTransform = find({
      part: "blade",
      station: { at: 0.75 },
    });
    assert.ok(vclose(blade.position, { x: 0, y: 0.3, z: 0 }));
    for (const part of ["blade", "post"])
      assert.throws(() => find({ part, station: { section: 0 } }));
    assert.throws(() => find({ part: "block", station: { at: 0.5 } }));
  });

  it("finds the corner that reaches the floor first in a turn", () => {
    const height: number = 0.8;
    const about: IAutoMovieModelAnchor = {
      part: null,
      offset: { y: height },
      turn: { y: 180 },
    };
    const frame: IAutoMovieRigidTransform = find({
      part: "block",
      touch: { about },
    });
    // The nearest corner that lies far enough behind the axis to come down.
    assert.ok(nclose(frame.position.y, 0.4));
    assert.ok(nclose(frame.position.z, -1));
    // Turned until that corner is on the floor, no corner is below it.
    const arm: IAutoMovieVector3 = subtract(frame.position, {
      x: 0,
      y: height,
      z: 0,
    });
    const turn: number =
      (Math.atan2(-arm.z, -arm.y) -
        Math.acos(height / Math.hypot(arm.y, arm.z))) *
      (180 / Math.PI);
    const down = (point: IAutoMovieVector3): IAutoMovieVector3 =>
      rotateVector(axisAngle({ x: -1, y: 0, z: 0 }, turn), point);
    assert.ok(nclose(down(arm).y, -height));
    assert.ok(BLOCK.shape.type === "convex");
    for (const point of BLOCK.shape.points as IAutoMovieVector3[])
      assert.ok(
        down(subtract(point, { x: 0, y: height, z: 0 })).y > -height - 1e-9,
      );
    // Then its +Y looks down into the floor and its +X along the axis.
    assert.ok(vclose(down(axis(frame, "y")), { x: 0, y: -1, z: 0 }));
    assert.ok(vclose(axis(frame, "x"), { x: -1, y: 0, z: 0 }));
    // A model that may turn that far and no farther still finds it.
    const turned = (most: number): IAutoMovieRigidTransform =>
      find({ part: "block", touch: { about, most } });
    assert.deepEqual(turned(turn + 0.01), frame);
    assert.throws(() => turned(turn - 0.01));
  });

  it("refuses a touch that never comes, and a round part's", () => {
    assert.throws(() =>
      find({ part: "block", touch: { about: { part: null, offset: { y: 5 } } } }),
    );
    assert.throws(() =>
      find({ part: "ball", touch: { about: { part: null, offset: { y: 1 } } } }),
    );
  });

  it("turns until a point first lies on a plane", () => {
    const pivot = { part: "post", axes: "model", reach: { x: 2 } } as const;
    const { position: centre } = find({ part: "post" });
    const level = (y: number): IAutoMovieModelAnchor => ({
      part: null,
      offset: { y },
    });
    for (const [about, height] of [
      [{ x: 0, y: 0, z: -3 }, centre.y - 0.5],
      [{ x: 0, y: 0, z: 1 }, centre.y + 0.5],
    ] as const) {
      const point: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
      const { position } = find({
        ...pivot,
        until: { about, point, plane: level(height) },
      });
      // The point's height is half its arm, so the arm has turned 30 degrees.
      assert.ok(
        vclose(position, {
          x: centre.x + 2 * Math.sqrt(0.75),
          y: centre.y + 2 * (height - centre.y),
          z: centre.z,
        }),
      );
    }
    const beyond = {
      about: { x: 0, y: 0, z: 1 },
      point: { x: 1, y: 0, z: 0 },
      plane: level(centre.y + 1.1),
    };
    assert.throws(() => find({ ...pivot, until: beyond }), /no turn/);
    // Within limits the arm rises as far as they let it.
    for (const [max, rise] of [
      [30, 1],
      [120, 2],
    ] as const) {
      const { position } = find({
        ...pivot,
        until: { ...beyond, within: { min: 0, max } },
      });
      assert.ok(nclose(position.y, centre.y + rise));
    }
    assert.throws(() =>
      find({ ...pivot, until: { ...beyond, within: { min: 30, max: 0 } } }),
    );
  });

  it("points at another anchor and stays as upright as that allows", () => {
    const held: IAutoMovieModelAnchor = {
      part: "post",
      axes: "model",
      offset: { x: 0.5, y: 0.2 },
    };
    const bit: IAutoMovieModelAnchor = { part: "block", align: { y: "max" } };
    const frame: IAutoMovieRigidTransform = find({
      ...held,
      facing: { out: { x: 0, y: 1, z: 0 }, along: { to: bit } },
    });
    const line: IAutoMovieVector3 = subtract(
      find(bit).position,
      frame.position,
    );
    const along: IAutoMovieVector3 = axis(frame, "x");
    const length: number = Math.hypot(line.x, line.y, line.z);
    assert.ok(
      vclose(along, {
        x: line.x / length,
        y: line.y / length,
        z: line.z / length,
      }),
    );
    // Its +Z is level, so no turn about the line would bring +Y nearer to up.
    assert.ok(nclose(axis(frame, "z").y, 0));
    assert.ok(axis(frame, "y").y > 0);
    assert.throws(() =>
      find({
        ...held,
        facing: { out: { x: 0, y: 1, z: 0 }, along: { to: held } },
      }),
    );
  });

  it("refuses two starting points", () => {
    assert.throws(() =>
      find({ part: "post", station: { at: 0 }, align: { y: "min" } }),
    );
  });
});
