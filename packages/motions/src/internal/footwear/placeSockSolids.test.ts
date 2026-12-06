import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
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
import { placeSockSolids } from "./placeSockSolids";

const admit: AutoMovieEnginePhysicsGjkTypes.IAdmittedQueries["admit"] =
  AutoMovieEnginePhysics.preparePhysicalShapeGjkAdmitted(
    AutoMovieEngineFilmTolerance.REFINEMENT,
  ).admit;

describe("placeSockSolids", () => {
  test("places each reached solid once however many screens reach it", () => {
    const shin: ICountedProbe = counted(0.03);
    const toe: ICountedProbe = counted(0.01);
    const observed: ISockObservedSolid[][] = [
      [at(point(0, 0, 0)), at(point(0.1, 0, 0))],
      [at(point(0, 0.2, 0)), at(point(0.1, 0.2, 0))],
    ];
    // The toe at the first second is reached by three screens, the shin at
    // the second by one.
    const screens: ISockFaceScreen[] = [
      screen(0, [[1, 0], [0, 1]]),
      screen(1, [[1, 0]]),
      screen(0, [[1, 0]]),
    ];
    const solids: ReturnType<typeof placeSockSolids> = placeSockSolids(
      [shin.probe, toe.probe],
      observed,
      screens,
      admit,
    );

    assert.equal(shin.placements(), 1);
    assert.equal(toe.placements(), 1);
    // A sphere's solid is its centre, widened by its radius.
    assert.deepStrictEqual(solids, [
      [undefined, { points: [point(0.1, 0, 0)], radius: 0.01 }],
      [{ points: [point(0, 0.2, 0)], radius: 0.03 }, undefined],
    ]);
  });

  test("places nothing when no screen reaches a solid", () => {
    const shin: ICountedProbe = counted(0.03);

    assert.deepStrictEqual(
      placeSockSolids([shin.probe], [[at(point(0, 0, 0))]], [], admit),
      [[undefined]],
    );
    assert.equal(shin.placements(), 0);
  });
});

function point(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

function at(position: IAutoMovieVector3): ISockObservedSolid {
  return {
    pose: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    bounds: { min: position, max: position },
  };
}

function screen(
  face: number,
  pairs: readonly (readonly [number, number])[],
): ISockFaceScreen {
  return {
    face,
    endpoints: [],
    position: point(0, 0, 0),
    pairs: pairs.map(([probe, observation]) => ({ probe, observation })),
  };
}

function counted(radius: number): ICountedProbe {
  const shape: IAutoMoviePhysicalShape = {
    kind: "sphere",
    id: "ball",
    material: "hard",
    transform: {
      position: point(0, 0, 0),
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    radius,
  };
  const place: ISockFaceProbe["placeSolid"] =
    AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape);
  let placements: number = 0;
  return {
    probe: {
      geometry: AutoMovieEnginePhysics.prepareShapeContact(shape),
      placeSolid: (pose: IAutoMovieRigidTransform) => {
        ++placements;
        return place(pose);
      },
    },
    placements: (): number => placements,
  };
}

interface ICountedProbe {
  probe: ISockFaceProbe;
  placements(): number;
}
