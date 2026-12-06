import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../tooling/test-runner/src/support/unit";
import type { ISockFaceProbe } from "./ISockFaceProbe";
import type { ISockFaceScreen } from "./ISockFaceScreen";
import type { ISockObservedSolid } from "./ISockObservedSolid";
import { readSockFaceClearance } from "./readSockFaceClearance";

const rigid: number = AutoMovieEngineFilmTolerance.RIGID;
const queries: AutoMovieEnginePhysicsGjkTypes.IAdmittedQueries =
  AutoMovieEnginePhysics.preparePhysicalShapeGjkAdmitted(
    AutoMovieEngineFilmTolerance.REFINEMENT,
  );
const identity: IAutoMovieRigidTransform = {
  position: point(0, 0, 0),
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
const triangle: readonly IAutoMovieVector3[] = [
  point(0, 0, 0),
  point(0.08, 0, 0),
  point(0, 0.08, 0),
];
const radius: number = 0.005;

describe("readSockFaceClearance", () => {
  test("clears a pair that a separating plane certifies without exact contact", () => {
    const ball: ICountedProbe = counted(sphere());
    // Its centre lies inside the face's box, beyond the edge x + y = 0.08.
    const result: ReturnType<typeof readSockFaceClearance> = read(
      screen(triangle, [[0, 0]]),
      [ball.probe],
      [[ball.at(point(0.069, 0.068, 0))]],
    );

    assert.deepStrictEqual(result, { success: true });
    assert.equal(ball.reads(), 0);
  });

  test("refuses only below the rigid depth on the exact hull", () => {
    // The padded upper face is the plane z = refinement / 2 = 0.0005 m, so the
    // ball centred at height z lies at signed distance z - 0.0055 m.
    const ball: ITestProbe = sphere();
    for (const z of [0.0035, 0.0036])
      assert.deepStrictEqual(
        read(screen(triangle, [[0, 0]]), [ball.probe], [[ball.at(point(0.02, 0.02, z))]]),
        { success: true },
      );
    const below: ReturnType<typeof readSockFaceClearance> = read(
      screen(triangle, [[0, 0]]),
      [ball.probe],
      [[ball.at(point(0.02, 0.02, 0.0034))]],
    );
    assert.ok(!below.success);
    assert.equal(below.probe, 0);
    assert.ok(Math.abs(below.distance - (0.0034 - 0.0055)) <= 1e-12);
    assert.ok(below.distance < -rigid);
  });

  test("returns the first failing pair in screen order", () => {
    const first: ITestProbe = sphere();
    const second: ITestProbe = sphere();
    // Both centres lie on the face, a depth of radius plus padding inside it.
    const result: ReturnType<typeof readSockFaceClearance> = read(
      screen(triangle, [[1, 0], [0, 0]]),
      [first.probe, second.probe],
      [[first.at(point(0.02, 0.02, 0)), second.at(point(0.03, 0.01, 0))]],
    );

    assert.ok(!result.success);
    assert.equal(result.probe, 1);
    assert.ok(Math.abs(result.distance + 0.0055) <= 1e-12);
  });

  test("reads only the observed placements of a rotating blocker", () => {
    const side: readonly IAutoMovieVector3[] = [
      point(0, -0.08, -0.08),
      point(0, 0.08, -0.08),
      point(0, -0.08, 0.08),
    ];
    const box: ITestProbe = bind({
      kind: "box",
      id: "box",
      material: "hard",
      transform: identity,
      halfExtents: point(0.004, 0.06, 0.004),
    });
    const centre: IAutoMovieVector3 = point(0.035, -0.025, -0.022);
    // Across the face's plane only while turned a quarter about z.
    const observed: ISockObservedSolid[][] = [
      [box.at(centre)],
      [box.at(centre, rotationZ(Math.PI / 2))],
      [box.at(centre, rotationZ(Math.PI))],
    ];

    assert.deepStrictEqual(
      read(screen(side, [[0, 0], [0, 2]]), [box.probe], observed),
      { success: true },
    );
    const turned: ReturnType<typeof readSockFaceClearance> = read(
      screen(side, [[0, 0], [0, 1], [0, 2]]),
      [box.probe],
      observed,
    );
    assert.ok(!turned.success);
    assert.ok(turned.distance < -rigid);
  });
});

function read(
  face: ISockFaceScreen,
  probes: readonly ISockFaceProbe[],
  observed: readonly (readonly ISockObservedSolid[])[],
): ReturnType<typeof readSockFaceClearance> {
  const solids: (AutoMovieEnginePhysicsGjkTypes.IAdmittedSolid | undefined)[][] =
    observed.map((row) =>
      row.map((limb, probe) =>
        queries.admit(probes[probe]!.placeSolid(limb.pose)),
      ),
    );
  return readSockFaceClearance(face, probes, observed, solids, queries);
}

function screen(
  points: readonly IAutoMovieVector3[],
  pairs: readonly (readonly [number, number])[],
): ISockFaceScreen {
  const endpoints: IAutoMovieVector3[] = points.flatMap(
    (p): IAutoMovieVector3[] => [p, p],
  );
  return {
    face: 0,
    endpoints,
    position: AutoMovieEngineVector3.mean(endpoints),
    pairs: pairs.map(([probe, observation]) => ({ probe, observation })),
  };
}

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function rotationZ(angle: number): IAutoMovieQuaternion {
  return { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) };
}

function sphere(): ITestProbe {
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

function counted(test: ITestProbe): ICountedProbe {
  let reads: number = 0;
  return {
    ...test,
    probe: {
      get geometry(): ISockFaceProbe["geometry"] {
        ++reads;
        return test.probe.geometry;
      },
      placeSolid: test.probe.placeSolid,
    },
    reads: (): number => reads,
  };
}

interface ITestProbe {
  probe: ISockFaceProbe;
  at(position: IAutoMovieVector3, rotation?: IAutoMovieQuaternion): ISockObservedSolid;
}

interface ICountedProbe extends ITestProbe {
  reads(): number;
}
