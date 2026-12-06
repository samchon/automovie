import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { XpbdWorldRuntime } from "../xpbd-world/XpbdWorldRuntime";
import { prepareXpbdSupportObjectiveRow } from "./prepareXpbdSupportObjectiveRow";
import { prepareXpbdSupportRoom } from "./prepareXpbdSupportRoom";
import { readXpbdSpatialImpulse } from "./readXpbdSpatialImpulse";
import { readXpbdSupportObjectiveRow } from "./readXpbdSupportObjectiveRow";

describe("readXpbdSupportObjectiveRow", () => {
  it("reads force and lever arms with pressure only for the named body", () => {
    const counted: AutoMovieEngineXpbdBody = body(0);
    const other: AutoMovieEngineXpbdBody = body(1);
    const point: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0.2 };
    const objective: AutoMovieEngineXpbdWorld.IObjective = {
      force: { x: 0.5, y: 0.02, z: 0.5 },
      yaw: { center: UP, weight: 0.1 },
      pressure: { point: ORIGIN, weight: 15, bodies: [counted] },
    };
    const normal = { direction: UP };
    const tangent = { direction: { x: 1, y: 0, z: 0 } };

    assert.deepEqual(readXpbdSupportObjectiveRow(normal, point, counted, objective), [
      0, 1, 0, 0, -0.2, 0.1,
    ]);
    assert.deepEqual(readXpbdSupportObjectiveRow(tangent, point, counted, objective), [
      1, 0, 0, 0.2, 0, 0,
    ]);
    assert.deepEqual(readXpbdSupportObjectiveRow(normal, point, other, objective), [
      0, 1, 0, 0, 0, 0,
    ]);
  });

  it("projects a torsional row without adding force", () => {
    const objective: AutoMovieEngineXpbdWorld.IObjective = {
      force: UP,
      yaw: { center: { x: 1, y: 0, z: 0 }, weight: 1 },
      pressure: { point: ORIGIN, weight: 2 },
    };
    const read: ReturnType<typeof prepareXpbdSupportObjectiveRow> =
      prepareXpbdSupportObjectiveRow(objective);
    assert.deepEqual(read({ direction: UP, moment: true }, ORIGIN, true), [
      0, 0, 0, 1, 0, 0,
    ]);
  });
});

describe("prepareXpbdSupportRoom", () => {
  it("subtracts the earlier impulse and stops at zero", () => {
    const room: ReturnType<typeof prepareXpbdSupportRoom> =
      prepareXpbdSupportRoom(0.25);

    assert.equal(room({ force: 16, given: 1 }), 3);
    assert.equal(room({ force: 16, given: 5 }), 0);
  });
});

describe("readXpbdSpatialImpulse", () => {
  it("keeps force and puts the lever arm's moment first", () => {
    assert.deepEqual(
      readXpbdSpatialImpulse({ x: 0, y: 2, z: 0 }, { x: 3, y: 0, z: 0 }),
      [0, 0, -6, 3, 0, 0],
    );
  });
});

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A dynamic body with the given handle, built by an empty world runtime. */
function body(handle: number): AutoMovieEngineXpbdBody {
  const world: XpbdWorldRuntime = new XpbdWorldRuntime(
    {
      gravity: ORIGIN,
      bodies: [],
      colliders: [],
      joints: [],
      timestep: 1 / 60,
      allowedError: 0.001,
      contactFrequency: 30,
      adoptJoint: () => {
        throw new Error("A lone body has no joints");
      },
    },
    ORIGIN,
  );
  world.resume(handle);
  return world.createBody(true, { position: ORIGIN, rotation: ROTATION });
}
