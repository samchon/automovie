import type {
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEnginePhysics } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { findSelectiveSetDownPalmContact } from "./findSelectiveSetDownPalmContact";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function at(y: number): IAutoMovieRigidTransform {
  return { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const BOX: IAutoMoviePhysicalShapeBox = {
  kind: "box",
  id: "box",
  material: "wood",
  transform: at(0),
  halfExtents: { x: 0.25, y: 0.25, z: 0.25 },
};

function sphere(id: string, centre: number): IAutoMoviePhysicalShapeSphere {
  return { kind: "sphere", id, material: "skin", transform: at(centre), radius: 0.25 };
}

test("keeps tangency inside and returns the first exterior endpoint", () => {
  const palm: IAutoMovieMotionHumanColliders.IFramed = {
    pose: at(0),
    shapes: [sphere("first", 0), sphere("second", 0)],
  };
  // Contact is at radius + half-width. The exact tangent belongs to the
  // inside, so the exterior is one final interval above it.
  assert.deepEqual(
    findSelectiveSetDownPalmContact(at(0.5), UP, BOX, palm, 1),
    at(0.5 + 2 / 2 ** 24),
  );
});

test("clears both palm shapes in their placed frame", () => {
  const turn: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 1, z: 0, w: 0 };
  const shapes: readonly IAutoMoviePhysicalShapeSphere[] = [
    sphere("lower", 0),
    sphere("upper", 0.125),
  ];
  const palmPose: IAutoMovieRigidTransform = { ...at(3), rotation: turn };
  const contact: number = 3 + 0.125 + 0.25 + 0.25;
  const origin: IAutoMovieRigidTransform = { ...at(contact), rotation: turn };
  const expected: IAutoMovieRigidTransform = { ...at(contact + 2 / 2 ** 24), rotation: turn };
  for (const order of [shapes, [...shapes].reverse()])
    assert.deepEqual(
      findSelectiveSetDownPalmContact(origin, UP, BOX, { pose: palmPose, shapes: order }, 1),
      expected,
    );
});

test("retries the starting pose when the inward endpoint is separated", () => {
  const palm: IAutoMovieMotionHumanColliders.IFramed = {
    pose: at(0),
    shapes: [sphere("palm", 0)],
  };
  // Retrying at the starting pose leaves a one-metre bracket.
  assert.deepEqual(
    findSelectiveSetDownPalmContact(at(0.25), UP, BOX, palm, 1),
    at(0.5 + 1 / 2 ** 24),
  );
});

test("refuses when the search cannot bracket contact", () => {
  const palm: IAutoMovieMotionHumanColliders.IFramed = {
    pose: at(0),
    shapes: [sphere("palm", 0)],
  };
  assert.equal(findSelectiveSetDownPalmContact(at(2), UP, BOX, palm, 1), undefined);
  assert.equal(findSelectiveSetDownPalmContact(at(0), UP, BOX, palm, 0.25), undefined);
  assert.equal(
    findSelectiveSetDownPalmContact(at(0), UP, BOX, { ...palm, shapes: [] }, 1),
    undefined,
  );
});

/** A box whose `transform` getter counts how often a pair binds it. */
function countedBox(): { box: IAutoMoviePhysicalShapeBox; binds: () => number } {
  let binds: number = 0;
  const box: IAutoMoviePhysicalShapeBox = {
    kind: "box",
    id: "box",
    material: "wood",
    get transform(): IAutoMovieRigidTransform {
      ++binds;
      return at(0);
    },
    halfExtents: { x: 0.25, y: 0.25, z: 0.25 },
  };
  return { box, binds: () => binds };
}

/** A palm whose `pose` getter counts the pair distances read against it. */
function countedPalm(
  shapes: readonly IAutoMoviePhysicalShapeSphere[],
): { palm: IAutoMovieMotionHumanColliders.IFramed; reads: () => number } {
  let reads: number = 0;
  return {
    palm: {
      get pose(): IAutoMovieRigidTransform {
        ++reads;
        return at(0);
      },
      shapes,
    },
    reads: () => reads,
  };
}

test("binds each palm-box pair once per search and reads every bracket", () => {
  // One direct binding fixes how many `transform` reads a pair costs.
  const single: ReturnType<typeof countedBox> = countedBox();
  AutoMovieEnginePhysics.preparePhysicalShapePairDistance(sphere("palm", 0), single.box);
  const perPair: number = single.binds();
  assert.ok(perPair > 0);

  const shapes: readonly IAutoMoviePhysicalShapeSphere[] = [
    sphere("first", 0),
    sphere("second", 0),
  ];
  const counted: ReturnType<typeof countedBox> = countedBox();
  const palm: ReturnType<typeof countedPalm> = countedPalm(shapes);
  const found: IAutoMovieRigidTransform | undefined = findSelectiveSetDownPalmContact(
    at(0.5),
    UP,
    counted.box,
    palm.palm,
    1,
  );
  // Three bracket reads and 24 halvings, each against both palm shapes.
  assert.equal(palm.reads(), 2 * 27);
  assert.equal(counted.binds(), 2 * perPair);
  assert.deepEqual(found, at(0.5 + 2 / 2 ** 24));

  // A second search binds its own pairs again, and no more.
  findSelectiveSetDownPalmContact(at(0.5), UP, counted.box, palm.palm, 1);
  assert.equal(counted.binds(), 4 * perPair);
  assert.equal(palm.reads(), 4 * 27);
});

test("binds the pairs of a refused bracket once", () => {
  const counted: ReturnType<typeof countedBox> = countedBox();
  const palm: ReturnType<typeof countedPalm> = countedPalm([sphere("palm", 0)]);
  const single: ReturnType<typeof countedBox> = countedBox();
  AutoMovieEnginePhysics.preparePhysicalShapePairDistance(sphere("palm", 0), single.box);
  assert.equal(
    findSelectiveSetDownPalmContact(at(2), UP, counted.box, palm.palm, 1),
    undefined,
  );
  // The inward endpoint is separated twice, then the search refuses.
  assert.equal(palm.reads(), 2);
  assert.equal(counted.binds(), single.binds());
});
