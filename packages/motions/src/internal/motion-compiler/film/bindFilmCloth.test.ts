import type {
  IAutoMovieGarmentLayer,
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieSoftAnchor,
} from "@automovie/interface";
import { AutoMovieRenderGarment } from "@automovie/render";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionGarmentPose } from "../../../garment/AutoMovieMotionGarmentPose";
import type { PrepareMovement } from "../movement/PrepareMovement";
import { prepareMovements } from "../movement/prepareMovements";
import { bindFilmProp } from "./bindFilmProp";

const REST: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** A cape of one triangle hung from the wearer's neck at its first particle. */
function cape(anchors: IAutoMovieSoftAnchor[]): IAutoMovieIndexedSoftCloth {
  return {
    version: 1,
    id: "cape",
    units: "meter",
    type: "indexed-cloth",
    rest: [0, 1.5, 0, 0.3, 1.5, 0, 0, 1.2, 0],
    mass: [0.01, 0.01, 0.01],
    indices: [0, 1, 2],
    solver: {
      fixedStepDuration: 1 / 120,
      gravity: { x: 0, y: -9.81, z: 0 },
      drag: 0,
      iterations: 4,
      referenceSpeed: 1,
      maxSteps: 1200,
      stretchCompliance: 0,
    },
    anchors,
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

function neck(actor: string): IAutoMovieSoftAnchor {
  return {
    id: "neck",
    particle: 0,
    position: null,
    binding: { kind: "actor-bone", actor, bone: "neck", offset: { x: 0, y: 0, z: 0 } },
  };
}

function staged(cloth: IAutoMovieIndexedSoftCloth, wearer: string): IAutoMovieMotionHumanProp {
  return {
    subject: "cape",
    frame: REST,
    points: {},
    movement: AutoMovieMotionGarmentPose.follow({ cloth, wearer }),
  };
}

function unmoved(): ReturnType<PrepareMovement> {
  throw new Error("a followed cloth reaches no movement service");
}

describe("bindFilmCloth", () => {
  test("makes followed cloth the prop's soft body, solved by the performance", () => {
    const cloth: IAutoMovieIndexedSoftCloth = cape([neck("ann")]);
    const bound = bindFilmProp(staged(cloth, "ann"), unmoved, "props[0]", ["ann"]);
    assert.ok(bound.success);
    assert.equal(bound.value.soft, cloth);
  });

  test("refuses an uncast wearer, a foreign anchor and a cloth with no attachment", () => {
    const uncast = bindFilmProp(staged(cape([neck("ann")]), "ann"), unmoved, "props[0]", ["bob"]);
    assert.ok(!uncast.success);
    assert.equal(uncast.errors[0]!.axis, "props[0].movement.wearer");
    assert.equal(uncast.value.soft, undefined);
    const foreign = bindFilmProp(staged(cape([neck("ann"), { ...neck("bob"), id: "hem", particle: 2 }]), "ann"), unmoved, "props[0]", ["ann", "bob"]);
    assert.ok(!foreign.success);
    assert.equal(foreign.errors[0]!.axis, "props[0].movement.cloth.anchors[1].binding");
    const loose = bindFilmProp(staged(cape([]), "ann"), unmoved, "props[0]", ["ann"]);
    assert.ok(!loose.success);
    assert.equal(loose.errors[0]!.axis, "props[0].movement.cloth.anchors");
  });

  test("names the film prop as the route for followed cloth outside a film", () => {
    const moved = prepareMovements()(
      AutoMovieMotionGarmentPose.follow({ cloth: cape([neck("ann")]), wearer: "ann" }),
      "movement",
    );
    assert.ok(!moved.success);
    assert.match(moved.errors[0]!.fix, /AutoMovieMotionGarmentPose\.record/);
  });

  test("records the performance's solve as a garment history without another solve", () => {
    const cloth: IAutoMovieIndexedSoftCloth = cape([neck("ann")]);
    let reads: number = 0;
    const recorded = AutoMovieMotionGarmentPose.record(
      {
        end: 2,
        soft: (subject: string) => {
          assert.equal(subject, "cape");
          return {
            success: true,
            value: (t: number): number[] => {
              ++reads;
              return cloth.rest.map((x: number, i: number): number => i % 3 === 2 ? x + t : x);
            },
          };
        },
      },
      { subject: "cape", item: "cape", cut: "cape-1", material: "wool", movement: { type: "clothFollow", cloth, wearer: "ann" } },
    );
    assert.ok(recorded.success);
    assert.equal(recorded.value.end, 2);
    assert.equal(reads, 0);
    const frame = recorded.value.sample(1.5)!;
    assert.equal(frame.support, "ann");
    assert.equal(frame.surface.mesh.positions[2], 1.5);
    assert.equal(reads, 1);
    assert.equal(recorded.value.sample(2.5), null);
    assert.equal(recorded.value.sample(NaN), null);
    const layer: IAutoMovieGarmentLayer = {
      history: recorded.value,
      finish: { id: "wool", baseColor: { r: 0.2, g: 0.3, b: 0.4, a: 1, hex: null }, roughness: 0.8, metallic: 0 },
    };
    const draw = AutoMovieRenderGarment.prepare([layer]);
    for (const t of [0, 1, 0.5, 2]) {
      const mesh = draw(t)[0]!.surface.mesh;
      assert.equal(mesh.positions[2], t);
      assert.deepEqual(mesh.indices, cloth.indices);
    }
  });

  test("passes the performance's soft findings with whatever still plays", () => {
    const failed = AutoMovieMotionGarmentPose.record(
      { end: 1, soft: () => ({ success: false, value: null, errors: [] }) },
      { subject: "cape", item: "cape", cut: "c", material: "wool", movement: { type: "clothFollow", cloth: cape([neck("ann")]), wearer: "ann" } },
    );
    assert.ok(!failed.success);
    assert.equal(failed.value, null);
  });
});
