import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { PrepareMovement } from "../movement/PrepareMovement";
import { refuseMovement } from "../movement/refuseMovement";
import { bindFilmProp } from "./bindFilmProp";

const REST: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A door whose handle goes `swing` metres along Z. */
function door(swing: number): IAutoMovieMotionHumanObject.IModel {
  return {
    hasArticulations: true,
    affordances: [
      {
        id: "handle",
        kind: "handle",
        frame: {
          translation: { x: 0.8, y: 1, z: swing },
          rotation: REST.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
      },
    ],
    articulate: (state): IAutoMovieMotionHumanObject.IModel =>
      door(state.swing ?? 0),
  };
}

function staged(
  extra: Partial<IAutoMovieMotionHumanProp> = {},
): IAutoMovieMotionHumanProp {
  return {
    subject: "door",
    frame: REST,
    points: {},
    affordances: door(0).affordances!,
    model: door(0),
    ...extra,
  };
}

const MOVEMENT: IAutoMovieMotionMovement = { type: "entity" };

function unmoved(): ReturnType<PrepareMovement> {
  throw new Error("no movement is declared");
}

/** A body at `t` metres along X whose door stands open by `t`. */
function body(): IAutoMovieMotionMoved.IBody {
  const root = (t: number): IAutoMovieRigidTransform => ({
    ...REST,
    position: { x: t, y: 0, z: 0 },
  });
  return {
    start: 0,
    end: 10,
    instants: [],
    cycles: [],
    root,
    rate: () => null,
    pose: (t: number) => ({ root: root(t), links: {}, travels: { swing: t } }),
  };
}

function handle(posed: IAutoMovieMotionHumanProp.IPosed): number {
  return posed.affordances[0]!.frame.translation.z;
}

describe("bindFilmProp", () => {
  test("poses a staged model's contact at the travel an act writes", () => {
    const { value }: ReturnType<typeof bindFilmProp> = bindFilmProp(
      staged(),
      unmoved,
      "props[0]",
    );
    const posed = value.articulate!({ swing: 0.4 });
    assert.ok("success" in posed && posed.success);
    assert.equal(handle(posed.value), 0.4);
    assert.equal(value.motion, undefined);
  });

  test("leaves a prop without a model, and a reader the prop states, as they are", () => {
    const plain: IAutoMovieMotionHumanProp = staged({ model: undefined });
    assert.deepEqual(bindFilmProp(plain, unmoved, "props[0]").value, plain);
    const articulate = (): IAutoMovieMotionHumanProp.IPosed => ({
      affordances: [],
    });
    assert.equal(
      bindFilmProp(staged({ articulate }), unmoved, "props[0]").value.articulate,
      articulate,
    );
  });

  test("carries the prop by its movement, whose joint travel an act overrides", () => {
    const { value }: ReturnType<typeof bindFilmProp> = bindFilmProp(
      staged({ movement: MOVEMENT }),
      () => ({ success: true, value: { bodies: [body()] } }),
      "props[0]",
    );
    assert.equal(value.motion!(2).position.x, 2);
    assert.equal(handle(value.poseAt!(2, {})), 2);
    assert.equal(handle(value.poseAt!(2, { swing: 0.1 })), 0.1);
  });

  test("names the prop of a movement it refuses and keeps the prop at rest", () => {
    const bound: ReturnType<typeof bindFilmProp> = bindFilmProp(
      staged({ movement: MOVEMENT }),
      (_, path) =>
        refuseMovement(
          {
            kind: "type",
            path: `${path}.course`,
            value: 0,
            expected: "a course",
            reason: "The course is missing.",
            fix: "Give one.",
          },
          null,
        ),
      "props[3]",
    );
    assert.ok(!bound.success);
    assert.deepEqual(
      bound.errors.map(({ axis }) => axis),
      ["props[3].movement.course"],
    );
    assert.equal(bound.value.motion, undefined);
  });

  test("refuses a movement of several bodies of which none is the prop", () => {
    const bound: ReturnType<typeof bindFilmProp> = bindFilmProp(
      staged({ movement: MOVEMENT }),
      () => ({ success: true, value: { bodies: [body(), body()] } }),
      "props[0]",
    );
    assert.ok(!bound.success);
    assert.deepEqual(
      bound.errors.map(({ kind, value }) => [kind, value]),
      [["participant", "door"]],
    );
  });
});
