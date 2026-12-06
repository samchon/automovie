import type {
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFiniteFaceDistance } from "./prepareFiniteFaceDistance";
import { preparePhysicalShapeDistanceFromFrame } from "./preparePhysicalShapeDistanceFromFrame";
import { preparePhysicalShapeDistanceRead } from "./preparePhysicalShapeDistanceRead";
import { preparePhysicalShapeNearestQuery } from "./preparePhysicalShapeNearestQuery";
import { preparePhysicalShapePlacedQuery } from "./preparePhysicalShapePlacedQuery";

describe("physical shape proximity", () => {
  it("shares the signed result and prepared round axis at a translated sphere", () => {
    const sphere: IAutoMoviePhysicalShapeSphere = {
      id: "sphere",
      kind: "sphere",
      material: "solid",
      radius: 0.5,
      transform: { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY },
    };
    const parent: IAutoMovieRigidTransform = {
      position: { x: 10, y: 0, z: 0 },
      rotation: IDENTITY,
    };
    const centre: IAutoMovieVector3 = { x: 11, y: 0, z: 0 };
    const p: IAutoMovieVector3 = { x: 13, y: 0, z: 0 };
    const query = preparePhysicalShapePlacedQuery(sphere)(parent);
    assert.deepEqual(query.roundEnds, [centre, centre]);
    assert.equal(query.distance(centre, centre), -0.5);
    assert.equal(query.distance(p, p, [0.25, 0.25]), 1.25);
    assert.equal(preparePhysicalShapeDistanceRead(sphere)(parent)(p, p), 1.5);
    assert.equal(
      preparePhysicalShapeDistanceFromFrame(sphere)({ centre, rotation: IDENTITY })(p, p),
      1.5,
    );
    const nearest = preparePhysicalShapeNearestQuery(sphere)(parent)(p, p);
    assert.equal(nearest.distance, 1.5);
    assert.deepEqual(nearest.point, { x: 11.5, y: 0, z: 0 });
    assert.deepEqual(nearest.normal, { x: 1, y: 0, z: 0 });
  });

  it("measures distance to the finite face across an open edge", () => {
    const distance = prepareFiniteFaceDistance(1, 2);
    assert.equal(distance({ x: 4, y: -4, z: 2 }), 5);
    assert.equal(distance({ x: 1, y: 0, z: 2 }), 0);
  });
});

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
