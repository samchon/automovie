import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  it,
} from "../../../../../test/src/support/unit";
import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockObservedSolid } from "./ISockObservedSolid";
import type { SockFaceClearance } from "./SockFaceClearance";
import { prepareSockFaceClearance } from "./prepareSockFaceClearance";

const refinement: number = AutoMovieEngineFilmTolerance.REFINEMENT;
const rigid: number = AutoMovieEngineFilmTolerance.RIGID;
const certify: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk> =
  AutoMovieEnginePhysics.preparePhysicalShapeGjk(refinement);
const identity: IAutoMovieRigidTransform = {
  position: point(0, 0, 0),
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const triangle: readonly IAutoMovieVector3[] = [
  point(0, 0, 0),
  point(0.08, 0, 0),
  point(0, 0.08, 0),
];
const sweep: IAutoMoviePropBox = {
  min: point(0, 0, 0),
  max: point(0.08, 0.08, 0),
};
const radius: number = 0.005;

describe("prepareSockFaceClearance", () => {
  it("skips solid placement when the padded observation boxes separate", () => {
    const sock: SockFaceClearance = prepareSockFaceClearance(
      stationary(triangle),
      sweep,
      certify,
    );
    const sphere: ITestProbe = ball();
    const probe: ISockFaceProbe = {
      ...sphere.probe,
      placeSolid: () => assert.fail("The box check already certifies clearance"),
    };

    assert.equal(sock(probe, sphere.at(point(0.015, 0.015, 0.02))), undefined);
  });

  it("certifies a separating plane when the boxes overlap", () => {
    const sock: SockFaceClearance = prepareSockFaceClearance(
      stationary(triangle),
      sweep,
      certify,
    );
    const sphere: ITestProbe = ball();
    // Its center is inside the XY box, on the exterior side of x + y = 0.08.
    assert.equal(sock(sphere.probe, sphere.at(point(0.069, 0.068, 0))), undefined);
  });

  it("reads tangency and the inclusive depth boundary on the exact hull", () => {
    const sock: SockFaceClearance = prepareSockFaceClearance(
      stationary(triangle),
      sweep,
      certify,
    );
    const sphere: ITestProbe = ball();
    // The padded upper face here is the plane z = refinement / 2.
    const tangent: number = refinement / 2 + radius;
    const depth: number | undefined = sock(
      sphere.probe,
      sphere.at(point(0.02, 0.02, tangent)),
    );
    assert.ok(depth !== undefined && Math.abs(depth) <= 1e-12);

    assert.equal(
      sock(sphere.probe, sphere.at(point(0.02, 0.02, 0.0035))),
      -rigid,
    );
    const above: number | undefined = sock(
      sphere.probe,
      sphere.at(point(0.02, 0.02, 0.0036)),
    );
    const below: number | undefined = sock(
      sphere.probe,
      sphere.at(point(0.02, 0.02, 0.0034)),
    );
    assert.ok(above !== undefined && above > -rigid);
    assert.ok(below !== undefined && below < -rigid);
  });

  it("reads a rotating midpoint even when both endpoint poses are clear", () => {
    const side: readonly IAutoMovieVector3[] = [
      point(0, -0.08, -0.08),
      point(0, 0.08, -0.08),
      point(0, -0.08, 0.08),
    ];
    const sock: SockFaceClearance = prepareSockFaceClearance(
      stationary(side),
      { min: point(0, -0.08, -0.08), max: point(0, 0.08, 0.08) },
      certify,
    );
    const box: ITestProbe = bind({
      kind: "box",
      id: "box",
      material: "hard",
      transform: identity,
      halfExtents: point(0.004, 0.06, 0.004),
    });
    const centre: IAutoMovieVector3 = point(0.035, -0.025, -0.022);
    const before: ISockObservedSolid = box.at(centre);
    const during: ISockObservedSolid = box.at(centre, rotationZ(Math.PI / 2));
    const after: ISockObservedSolid = box.at(centre, rotationZ(Math.PI));
    assert.equal(sock(box.probe, before), undefined);
    const overlap: number | undefined = sock(box.probe, during);
    assert.ok(overlap !== undefined && overlap < -rigid);
    assert.equal(sock(box.probe, after), undefined);
    assert.equal(sock(box.probe, during), overlap);
  });
});

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function stationary(points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] {
  return points.flatMap((p): IAutoMovieVector3[] => [p, p]);
}

function rotationZ(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) };
}

function ball(): ITestProbe {
  return bind({
    kind: "sphere",
    id: "ball",
    material: "hard",
    transform: identity,
    radius,
  });
}

function bind(shape: IAutoMoviePhysicalShape): ITestProbe {
  const geometry: ISockFaceProbe["geometry"] =
    AutoMovieEnginePhysics.prepareShapeContact(shape);
  return {
    probe: {
      geometry,
      placeSolid: AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape),
    },
    at(position, rotation = identity.rotation): ISockObservedSolid {
      const pose: IAutoMovieRigidTransform = { position, rotation };
      return { pose, bounds: geometry.bounds(pose) };
    },
  };
}

interface ITestProbe {
  probe: ISockFaceProbe;
  at(position: IAutoMovieVector3, rotation?: IAutoMovieQuaternion): ISockObservedSolid;
}
