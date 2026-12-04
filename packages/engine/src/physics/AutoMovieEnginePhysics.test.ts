import {
  AutoMovieEnginePhysicalHullFaces,
  AutoMovieEnginePhysics as Physics,
  AutoMovieEngineQuaternion,
  type AutoMovieEnginePhysicsGjkTypes as Gjk,
} from "@automovie/engine";
import type {
  IAutoMovieBody,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieImpactBodyState,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeHull,
  IAutoMoviePhysicalShapeSphere,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePrimitiveShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";

const IDENTITY: IAutoMovieRigidTransform = pose(point());
const H = Math.SQRT1_2;
const TURN_X: IAutoMovieQuaternion = { x: H, y: 0, z: 0, w: H };
const TURN_Y: IAutoMovieQuaternion = { x: 0, y: H, z: 0, w: H };
const TURN_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: H, w: H };

describe("primitiveVolume and primitiveCentroid", () => {
  const cases: readonly [IAutoMoviePrimitiveShape, number, number][] = [
    [{ type: "box", width: 2, height: 3, depth: 4 }, 24, 0],
    [{ type: "sphere", radius: 2 }, (32 * Math.PI) / 3, 0],
    [{ type: "cylinder", radius: 2, height: 3 }, 12 * Math.PI, 0],
    [{ type: "cone", radius: 2, height: 4 }, (16 * Math.PI) / 3, 1],
    [{ type: "capsule", radius: 2, height: 3 }, (68 * Math.PI) / 3, 0],
    [{ type: "plane", width: 2, depth: 3 }, 0, 0],
  ];
  for (const [shape, volume, centroidY] of cases)
    it(`measures the volume and centroid of a ${shape.type}`, () => {
      close(Physics.primitiveVolume(shape), volume);
      assert.deepEqual(Physics.primitiveCentroid(shape), point(0, centroidY));
    });
});

describe("centerOfMass", () => {
  const unit: IAutoMoviePrimitiveShape = {
    type: "box",
    width: 1,
    height: 1,
    depth: 1,
  };

  it("prefers the authored centre and derives it when absent", () => {
    const model = prop([primitivePart("block", unit, point(2, 3, 4))]);
    const body: IAutoMovieBody = {
      mass: 1,
      centerOfMass: point(1),
      friction: 0.5,
      restitution: 0.5,
    };
    assert.deepEqual(Physics.centerOfMass({ ...model, body }), point(1));
    assert.deepEqual(
      Physics.centerOfMass({ ...model, body: { ...body, centerOfMass: null } }),
      point(2, 3, 4),
    );
    assert.deepEqual(Physics.centerOfMass(model), point(2, 3, 4));
  });

  it("weights primitive centroids by their transformed volumes", () => {
    const cone: IAutoMoviePrimitiveShape = { type: "cone", radius: 1, height: 4 };
    for (const large of [
      primitivePart("large", unit, point(3), 2),
      primitivePart(
        "large",
        { type: "box", width: 2, height: 2, depth: 2 },
        point(3),
      ),
    ]) {
      const derived = Physics.deriveCenterOfMass(
        prop([primitivePart("small", unit, point()), large]),
      );
      assert.ok(derived);
      vector(derived, point(8 / 3));
    }
    const coneCentre = Physics.deriveCenterOfMass(
      prop([primitivePart("cone", cone, point(0, 5))]),
    );
    assert.ok(coneCentre);
    vector(coneCentre, point(0, 6));
  });

  it("returns no centre for a plane or a mesh alone", () => {
    const plane = prop([
      primitivePart("plane", { type: "plane", width: 2, depth: 2 }, point()),
    ]);
    const mesh = prop([
      {
        ...plane.parts[0]!,
        geometry: {
          type: "mesh",
          mesh: {
            positions: [0, 0, 0],
            normals: null,
            uvs: null,
            indices: null,
            skin: null,
          },
        },
      },
    ]);
    assert.equal(Physics.centerOfMass(plane), null);
    assert.equal(Physics.deriveCenterOfMass(mesh), null);
  });
});

describe("combineMassProperties", () => {
  const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
    mass: 2,
    centerOfMass: point(),
    inertia: point(1, 2, 3),
    inertiaRotation: IDENTITY.rotation,
  };

  it("adds the parallel-axis contribution about the combined centre", () => {
    const result = Physics.combineMassProperties([
      { ...part, centerOfMass: point(-1) },
      { ...part, centerOfMass: point(1) },
    ]);
    assert.equal(result.mass, 4);
    assert.deepEqual(result.centerOfMass, point());
    vector(result.inertia, point(2, 8, 10));
  });

  it("retains a compound principal rotation across inertia scales", () => {
    const h = Math.SQRT1_2;
    const rotation: IAutoMovieQuaternion = {
      x: h / 2,
      y: (1 - h) / 2,
      z: h / 2,
      w: (1 + h) / 2,
    };
    const expected: readonly IAutoMovieVector3[] = [
      point(1.75, -0.75, h / 2),
      point(-0.75, 1.75, -h / 2),
      point(h / 2, -h / 2, 2.5),
    ];
    const coordinates = ["x", "y", "z"] as const;
    for (const scale of [1e-20, 1, 1e20]) {
      const result = Physics.combineMassProperties([
        { ...part, inertia: point(scale, 2 * scale, 3 * scale), inertiaRotation: rotation },
      ]);
      const axes = [point(1), point(0, 1), point(0, 0, 1)].map((axis) =>
        AutoMovieEngineQuaternion.rotateVector(result.inertiaRotation, axis),
      );
      for (const [i, row] of coordinates.entries())
        for (const column of coordinates)
          close(
            coordinates.reduce((sum, moment, j) => {
              const axis = axes[j]!;
              return sum + (result.inertia[moment] / scale) * axis[row] * axis[column];
            }, 0),
            expected[i]![column],
          );
    }
  });

  it("keeps a finite weighted centre when the unnormalized products overflow", () => {
    const heavy: IAutoMovieCombinePhysicalMassProperties.IPart = {
      ...part,
      mass: 1e200,
      centerOfMass: point(1e200, -1e200, 0.5e200),
    };
    const result = Physics.combineMassProperties([heavy, heavy]);
    assert.equal(result.mass, 2e200);
    vector(result.centerOfMass, heavy.centerOfMass, 1e188);
    vector(result.inertia, point(2, 4, 6));
  });
});

describe("prepareFiniteFaceDistance", () => {
  it("measures perpendicular, edge, and corner distances", () => {
    const distance = Physics.prepareFiniteFaceDistance(4, 5);
    assert.equal(distance(point(3, 0, 2)), 0);
    assert.equal(distance(point(0, -2)), 2);
    assert.equal(distance(point(5)), 1);
    assert.equal(distance(point(5, 2, 7)), 3);
  });

  it("retains the distance to a sub-picometre corner", () => {
    const u = 1e-13;
    close(Physics.prepareFiniteFaceDistance(u, u)(point(2 * u, -2 * u, 3 * u)), 3 * u, 1e-27);
  });
});

describe("prepareInPhysicalFloorBounds", () => {
  const floor: IAutoMoviePhysicalSimulationInput.IInput["floorBounds"] = {
    min: { x: -2, z: -2 },
    max: { x: 2, z: 2 },
    thickness: 1,
  };
  const contains = Physics.prepareInPhysicalFloorBounds(sphere(1), floor);

  for (const [label, position, expected] of [
    ["interior", point(), true],
    ["edge", point(1), true],
    ["past the X edge", point(1.5), false],
    ["past the Z edge", point(0, 0, -1.5), false],
  ] as const)
    it(`checks the full footprint ${label}`, () => {
      assert.equal(contains(pose(position)), expected);
    });
});

describe("preparePhysicalSupportPoint", () => {
  const turn: IAutoMovieRigidTransform = {
    position: point(1, 2, 3),
    rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
  };
  it("places the local point through the body's rotation and translation", () => {
    vector(Physics.preparePhysicalSupportPoint(point(1))(turn), point(1, 3, 3));
  });

  it("returns a fresh copy of the body origin without a local point", () => {
    const result = Physics.preparePhysicalSupportPoint()(turn);
    assert.deepEqual(result, point(1, 2, 3));
    assert.notEqual(result, turn.position);
  });
});

describe("physicalJointEffort", () => {
  const base: Parameters<typeof Physics.physicalJointEffort>[0] = {
    effort: 0.8,
    time: 1,
    compliance: 0.25,
  };
  for (const [label, modification, expected] of [
    ["uses the ordinary effort", {}, 0.8],
    ["uses the override", { override: 0.5 }, 0.5],
    ["softens before the deadline", { softenedEnd: 1.2 }, 0.2],
    ["restores effort at the deadline", { softenedEnd: 1 }, 0.8],
    ["retains ordinary effort after the deadline", { softenedEnd: 0.9 }, 0.8],
    ["combines softening and recovery", { softenedEnd: 2, recovery: 0.5 }, 0.1],
  ] as const)
    it(label, () => {
      close(Physics.physicalJointEffort({ ...base, ...modification }), expected);
    });
});

describe("prepareLinearizePhysicalInterval", () => {
  it("freezes the strictly violated side for later probes", () => {
    const linearize = Physics.prepareLinearizePhysicalInterval(0, 3);
    assert.deepEqual(linearize(5)(2), [0, -1]);
    assert.deepEqual(linearize(-1)(0.5), [0.5, 0]);
    for (const value of [0, 1, 3]) {
      const probe = linearize(value);
      assert.deepEqual(probe(-1), [0, 0]);
      assert.deepEqual(probe(4), [0, 0]);
    }
  });

  it("keeps a signed equality row at either side of the boundary", () => {
    const linearize = Physics.prepareLinearizePhysicalInterval(2, 2);
    assert.deepEqual(linearize(1)(4), [2, 0]);
    assert.deepEqual(linearize(2)(4), [2, 0]);
    assert.deepEqual(linearize(3)(1), [0, -1]);
  });

  it("allows one-sided and narrow intervals", () => {
    assert.deepEqual(Physics.prepareLinearizePhysicalInterval(0)(-1)(2), [2]);
    assert.deepEqual(Physics.prepareLinearizePhysicalInterval(undefined, 3)(5)(4), [1]);
    assert.deepEqual(Physics.prepareLinearizePhysicalInterval(0, 1e-6)(-1e-4)(1e-4), [1e-4, 0]);
  });
});

describe("impulseToRecoilPush", () => {
  it("scales the impulse magnitude into flexion", () => {
    assert.deepEqual(Physics.impulseToRecoilPush(point(3, 4), 2), { flexion: 10 });
    assert.deepEqual(Physics.impulseToRecoilPush(point(3, 4), 0), { flexion: 0 });
  });

  it("refuses a negative gain", () => {
    assert.throws(() => Physics.impulseToRecoilPush(point(1), -1), /gain must be >= 0/);
  });
});

describe("resolveImpact", () => {
  const rest: IAutoMovieImpactBodyState = {
    mass: 1,
    velocity: point(),
    restitution: 0.2,
    hardness: 0.5,
    penetrability: 0.1,
  };
  const normal = point(0, 0, 1);

  it("shares a normal impact inelastically and leaves tangential speed alone", () => {
    const impact = Physics.resolveImpact({ ...rest, velocity: point(2, 0, 10) }, rest, normal);
    assert.equal(impact.kind, "deflect");
    assert.equal(impact.speed, 10);
    assert.deepEqual(impact.impulse, point(0, 0, 5));
    assert.deepEqual(impact.velocityA, point(2, 0, 5));
    assert.deepEqual(impact.velocityB, point(0, 0, 5));
  });

  it("applies restitution to a hard collision", () => {
    const hard: IAutoMovieImpactBodyState = { ...rest, restitution: 0.9, hardness: 0.9 };
    const impact = Physics.resolveImpact({ ...hard, velocity: point(0, 0, 10) }, hard, normal);
    assert.equal(impact.kind, "bounce");
    close(impact.velocityA.z, 0.95);
    close(impact.velocityB.z, 9.05);
  });

  it("requires both speed and penetrability for partial impulse transfer", () => {
    const soft: IAutoMovieImpactBodyState = { ...rest, mass: 75, penetrability: 0.9 };
    const fast: IAutoMovieImpactBodyState = { ...rest, mass: 0.08, velocity: point(0, 0, 40) };
    const inverseMass = 1 / fast.mass + 1 / soft.mass;
    const through = Physics.resolveImpact(fast, soft, normal);
    assert.equal(through.kind, "through");
    close(through.impulse.z, (0.3 * 40) / inverseMass);

    for (const [speed, penetrability] of [[10, 0.9], [40, 0.7]] as const) {
      const embed = Physics.resolveImpact(
        { ...fast, velocity: point(0, 0, speed) },
        { ...soft, penetrability },
        normal,
      );
      assert.equal(embed.kind, "embed");
      close(embed.impulse.z, speed / inverseMass);
    }
  });

  it("leaves separating bodies without an impulse", () => {
    const impact = Physics.resolveImpact({ ...rest, velocity: point(0, 0, -5) }, rest, normal);
    assert.equal(impact.kind, "deflect");
    assert.deepEqual(impact.impulse, point());
    assert.deepEqual(impact.velocityA, point(0, 0, -5));
  });

  it("refuses invalid mass, material coefficients, and normals", () => {
    assert.throws(() => Physics.resolveImpact(rest, rest, point()), /normal must be non-zero/);
    for (const invalid of [
      { ...rest, mass: 0 },
      { ...rest, mass: -1 },
      ...(["restitution", "hardness", "penetrability"] as const).flatMap((field) =>
        [-0.1, 1.1].map((value) => ({ ...rest, [field]: value })),
      ),
    ]) {
      assert.throws(() => Physics.resolveImpact(invalid, rest, normal), RangeError);
      assert.throws(() => Physics.resolveImpact(rest, invalid, normal), RangeError);
    }
  });
});

describe("projectPhysicalSupportReach", () => {
  const input = {
    maximumTranslation: 0.25,
    iterations: 8,
    tolerance: 1e-12,
  };

  it("applies a common translation to the original support declarations", () => {
    const supports = [
      Object.freeze({ origin: Object.freeze(point()), target: Object.freeze(point(1)), radius: 0.75 }),
      Object.freeze({ origin: Object.freeze(point(0, 1)), target: Object.freeze(point(1, 1)), radius: 0.75 }),
    ];
    assert.deepEqual(
      Physics.projectPhysicalSupportReach({ ...input, supports }),
      { translation: point(0.25), maximumExcess: 0, converged: true },
    );
  });

  it("reports the residual of incompatible supports at the translation limit", () => {
    const supports = [-2, 2].map((x) => ({
      origin: point(),
      target: point(x),
      radius: 0.5,
    }));
    assert.deepEqual(
      Physics.projectPhysicalSupportReach({ ...input, supports }),
      { translation: point(0.25), maximumExcess: 1.75, converged: false },
    );
  });
});

describe("solvePhysicalTargetStep", () => {
  it("shares the correction among free columns and ignores constant residuals", () => {
    const options = {
      columns: [[1, 0], [1, 0], [0, 0]],
      errors: [1, 100],
      coordinates: Array.from({ length: 3 }, () => ({ value: 0, minimum: -2, maximum: 2 })),
      damping: 0.001,
    };
    const [first, second, zero] = Physics.solvePhysicalTargetStep(options);
    close(first!, -0.5, 1e-5);
    close(second!, -0.5, 1e-5);
    assert.equal(zero, 0);
  });

  it("redirects either blocked correction and holds a fixed coordinate", () => {
    for (const [error, minimum, maximum] of [[1, 0, 2], [-1, -2, 0]] as const) {
      const [blocked, free] = Physics.solvePhysicalTargetStep({
        columns: [[1], [1]],
        errors: [error],
        coordinates: [
          { value: 0, minimum, maximum },
          { value: 0, minimum: -2, maximum: 2 },
        ],
        damping: 0.001,
      });
      assert.equal(blocked, 0);
      close(free!, -error, 1e-5);
    }
    assert.deepEqual(
      Physics.solvePhysicalTargetStep({
        columns: [[1]],
        errors: [1],
        coordinates: [{ value: 0, minimum: 0, maximum: 0 }],
        damping: 0.001,
      }),
      [0],
    );
  });
});

describe("solveDenseActiveSet", () => {
  const quadratic: readonly number[][] = [[2, 1], [1, 2]];

  it("minimizes a coupled quadratic with an active and a slack row", () => {
    // At (1, 2), Hx - h is (-2, 0), opposing the active row x <= 1.
    const result = Physics.solveDenseActiveSet({
      quadratic,
      linear: [6, 5],
      rows: [{ a: [1, 0], b: 1 }, { a: [1, 1], b: 4 }],
    });
    assert.ok(result);
    assert.equal(result.length, 2);
    close(result[0]!, 1);
    close(result[1]!, 2);
  });

  it("satisfies two coupled active rows in four coordinates", () => {
    // At (1, 2, 3, 4), Hx - h equals minus twice the first row minus three times the second.
    const result = Physics.solveDenseActiveSet({
      quadratic: [[2, 1, 0, 0], [1, 2, 0, 0], [0, 0, 3, 1], [0, 0, 1, 2]],
      linear: [6, 8, 15, 14],
      rows: [
        { a: [1, 0, 1, 0], b: 4 },
        { a: [0, 1, 0, 1], b: 6 },
        { a: [1, 1, 0, 0], b: 4 },
      ],
    });
    assert.ok(result);
    assert.equal(result.length, 4);
    result.forEach((coordinate, index) => close(coordinate, index + 1));
  });

  it("refuses infeasible rows and an indefinite objective", () => {
    assert.equal(Physics.solveDenseActiveSet({
      quadratic,
      linear: [0, 0],
      rows: [{ a: [1, 0], b: -1 }, { a: [-1, 0], b: -1 }],
    }), null);
    assert.equal(Physics.solveDenseActiveSet({
      quadratic: [[1, 0], [0, -1]],
      linear: [0, 0],
      rows: [],
    }), null);
  });
});

describe("solveXpbdDualActiveSet", () => {
  const objective: Physics.ISolveXpbdDualActiveSetProblem = {
    diagonal: [2, 3, 5, 7],
    linear: [1, -2, -12, -21],
    equalities: [
      { indices: [2, 0, 2], weights: [2, 1, -1], value: 4 },
      { indices: [0, 2], weights: [2, 2], value: 8 },
    ],
    inequalities: [
      { indices: [1], weights: [1], value: 2 },
      { indices: [3], weights: [1], value: 4 },
      { indices: [0], weights: [1], value: 0.5 },
      { indices: [1, 3], weights: [1, 1], value: 5 },
    ],
    prefer: [],
  };

  it("accepts redundant sparse equalities and honours warm active-row order", () => {
    // At (1, 2, 3, 4), the gradient (3, 4, 3, 7) is a positive combination of the active normals.
    for (const [prefer, active] of [[[], [0, 1]], [[2, 1, 1], [1, 0]]] as const) {
      const result = Physics.solveXpbdDualActiveSet({ ...objective, prefer });
      assert.ok(result);
      assert.deepEqual(result.active, active);
      assert.equal(result.primal.length, 4);
      result.primal.forEach((value, i) => close(value, i + 1, 1e-10));
    }
  });

  it("releases a preferred row when the tighter bound makes it slack", () => {
    const result = Physics.solveXpbdDualActiveSet({
      diagonal: [1, 1],
      linear: [0, 0],
      equalities: [],
      inequalities: [
        { indices: [0], weights: [1], value: 1 },
        { indices: [0, 1], weights: [1, 1], value: 4 },
      ],
      prefer: [0],
    });
    assert.ok(result);
    assert.deepEqual(result.active, [1]);
    close(result.primal[0]!, 2, 1e-10);
    close(result.primal[1]!, 2, 1e-10);
  });

  it("refuses incompatible equalities and incompatible inequalities", () => {
    assert.equal(Physics.solveXpbdDualActiveSet({
      ...objective,
      equalities: [objective.equalities[0]!, { ...objective.equalities[1]!, value: 9 }],
    }), null);
    assert.equal(Physics.solveXpbdDualActiveSet({
      diagonal: [1],
      linear: [0],
      equalities: [],
      inequalities: [
        { indices: [0], weights: [1], value: 2 },
        { indices: [0], weights: [-1], value: -1 },
      ],
      prefer: [0],
    }), null);
  });
});

describe("preparePhysicalShapeNearest", () => {
  it("places an unequal taper against each shape's analytic surface", () => {
    const start = point(-0.5, 0.3);
    const end = point(0.5, 0.3);
    const taper: readonly [number, number] = [0.1, 0];
    const half = 0.05;
    const round = 0.3 * Math.sqrt(0.99) - 0.1 + 0.05 - half;
    const flat = 0.25 * Math.sqrt(0.99) - 0.1 + 0.045;
    const cases: readonly [IAutoMoviePhysicalShape, number, number][] = [
      [sphere(half), round, 0.21],
      [capsule(half, 0.2, { ...IDENTITY, rotation: TURN_X }), round, 0.21],
      [box(point(half, half, half)), flat, 0.21],
      [hull(point(half, half, half)), flat, 0.21],
    ];
    for (const [shape, distance, constant] of cases) {
      const nearest = Physics.preparePhysicalShapeNearest(shape, taper);
      const result = nearest(IDENTITY, start, end);
      close(result.distance, distance, 1e-10);
      if (shape.kind === "sphere")
        close(result.at.x, -0.03 / Math.sqrt(0.99), 1e-8);
      const bare = Physics.preparePhysicalShapeNearest(shape);
      close(bare(IDENTITY, start, end).distance, 0.3 - half);
      close(
        Physics.preparePhysicalShapeNearest(shape, [0.04, 0.04])(
          IDENTITY, start, end,
        ).distance,
        constant,
      );
    }
  });

  it("keeps ordered witnesses for a flat parallel segment", () => {
    const nearest = Physics.preparePhysicalShapeNearest(box(point(1, 1, 1)));
    const a = point(1.25, -0.5);
    const b = point(1.25, 0.5);
    const forward = nearest(IDENTITY, a, b);
    const reverse = nearest(IDENTITY, b, a);
    close(forward.distance, 0.25);
    close(reverse.distance, 0.25);
    vector(forward.at, a);
    vector(reverse.at, b);
    vector(forward.point, point(1, -0.5));
    vector(reverse.point, point(1, 0.5));
    vector(forward.normal, point(1));
  });

  it("switches from the face to the edge without moving the segment endpoint", () => {
    const shape = box(point(1, 1, 1), pose(point(0.125)));
    const nearest = Physics.preparePhysicalShapeNearest(shape);
    const turned: IAutoMovieRigidTransform = {
      position: point(3, 4, 5),
      rotation: { x: 0, y: 0, z: 1, w: 0 },
    };
    const distance = Physics.preparePhysicalShapeSegmentDistance(shape)(turned);
    const faceX = 1.875;
    const offset = 1 / 1024;
    const faceStart = point(faceX + offset, 2.75, 5);
    const edgeStart = point(faceX - offset, 2.75, 5);
    const faceEnd = point(faceStart.x, 1.75, 5);
    const onFace = nearest(turned, faceStart, faceEnd);
    close(onFace.distance, 0.25);
    close(distance(faceEnd, faceStart), 0.25);
    vector(onFace.at, faceStart);
    vector(onFace.point, point(faceStart.x, 3, 5));
    vector(onFace.normal, point(0, -1));
    const edgeEnd = point(edgeStart.x, 1.75, 5);
    const onEdge = nearest(turned, edgeStart, edgeEnd);
    const gap = Math.hypot(offset, 0.25);
    close(onEdge.distance, gap);
    close(distance(edgeEnd, edgeStart), gap);
    vector(onEdge.at, edgeStart);
    vector(onEdge.point, point(faceX, 3, 5));
    vector(onEdge.normal, point(-offset / gap, -0.25 / gap));
  });

  it("finds the interior minimum of an oblique segment at a box edge or corner", () => {
    const nearest = Physics.preparePhysicalShapeNearest(box(point(1, 1, 1)));
    for (const z of [0, 1.25]) {
      const result = nearest(IDENTITY, point(2, 1.25, z), point(1.25, 2, z));
      const separationZ = Math.max(0, z - 1);
      close(result.distance, Math.hypot(0.625, 0.625, separationZ));
      vector(result.at, point(1.625, 1.625, z));
      vector(result.point, point(1, 1, Math.min(1, z)));
    }
  });

  it("finds the deepest point of a diagonal crossing", () => {
    const nearest = Physics.preparePhysicalShapeNearest(box(point(1, 1, 1)));
    const result = nearest(IDENTITY, point(1.5, -0.75, 0.375), point(-1.5, 0.75, -0.375));
    close(result.distance, -1);
    vector(result.at, point());
  });

  it("uses the first endpoint when distinct face distances round to a tie", () => {
    const nearest = Physics.preparePhysicalShapeNearest(
      box(point(Number.EPSILON / 2, 1, 1)),
    );
    const farther = point(1 + 3 * Number.EPSILON, -0.25);
    const closer = point(1 + 2 * Number.EPSILON, 0.25);
    assert.deepEqual(nearest(IDENTITY, farther, closer).at, farther);
    assert.deepEqual(nearest(IDENTITY, closer, farther).at, closer);
  });

  it("moves the witness to the wider end when tapered along a flat face", () => {
    const nearest = Physics.preparePhysicalShapeNearest(
      box(point(1, 1, 1)),
      [0, 0.375],
    );
    const end = point(1.25, 0.5);
    const result = nearest(IDENTITY, point(1.25, -0.5), end);
    close(result.distance, -0.125);
    vector(result.at, end);
    vector(result.point, point(1, 0.5));
    vector(result.normal, point(1));
  });
});

describe("preparePhysicalShapePairDistance", () => {
  it("keeps a single signed distance through capsule and box contact in either order", () => {
    const capsuleShape = capsule(0.25, 0.5);
    const boxShape = box(point(1, 1, 1), pose(point(0.125)));
    const read = Physics.preparePhysicalShapePairDistance(capsuleShape, boxShape);
    const reverse = Physics.preparePhysicalShapePairDistance(boxShape, capsuleShape);
    const parent: IAutoMovieRigidTransform = {
      position: point(3, 4, 5),
      rotation: { x: 0, y: 0, z: 1, w: 0 },
    };
    const placed = ({ x, y, z }: IAutoMovieVector3): IAutoMovieRigidTransform => ({
      ...parent,
      position: point(3 - x, 4 - y, 5 + z),
    });
    for (const [position, distance] of [
      [point(1.5), 0.125],
      [point(1.375), 0],
      [point(1.25), -0.125],
      [point(1.3125, 0, 1.25), 0.0625],
      [point(1.25, 1.75, 1.25), 0.125],
    ] as const) {
      close(read(placed(position), parent), distance);
      close(reverse(parent, placed(position)), distance);
    }
    const collapsed = Physics.preparePhysicalShapePairDistance(
      { ...capsuleShape, halfLength: 0 },
      boxShape,
    );
    assert.equal(collapsed(placed(point(1.375)), parent), 0);
    const crossing = Physics.preparePhysicalShapePairDistance(
      { ...capsuleShape, halfLength: 1.5 },
      boxShape,
    );
    close(crossing(placed(point(0.625)), parent), -0.75);
  });

  it("reduces an existing minimum through touch and into penetration", () => {
    const shape = sphere(1);
    const readBox = Physics.preparePhysicalShapePairDistance(shape, box(point(1, 1, 1)));
    const readSphere = Physics.preparePhysicalShapePairDistance(shape, shape);
    assert.equal(readBox(IDENTITY, pose(point(4)), 0.5), 0.5);
    assert.equal(readBox(IDENTITY, pose(point(2)), 0.5), 0);
    assert.equal(readSphere(IDENTITY, pose(point(1.75)), 0), -0.25);
    assert.equal(readBox(IDENTITY, pose(point(0.75)), -0.25), -1.25);
    assert.equal(readSphere(IDENTITY, pose(point(1.75)), -1.25), -1.25);
  });

  it("retains pair clearance where squaring would overflow or underflow", () => {
    const wide = Physics.preparePhysicalShapePairDistance(sphere(1), sphere(1));
    close(wide(IDENTITY, pose(point(1e200))), 1e200, 1e185);
    const tiny = 1e-200;
    let widthReads = 0;
    const thin = box({ get x() { ++widthReads; return tiny; }, y: tiny, z: tiny });
    const narrow = Physics.preparePhysicalShapePairDistance(thin, sphere(tiny));
    assert.ok(widthReads <= 9);
    close(narrow(IDENTITY, pose(point(3 * tiny))), tiny, 1e-203);
  });
});

describe("preparePhysicalShapeSegmentDistance", () => {
  it("binds the capsule axis before later changes to its parent pose", () => {
    const parent = pose(point(0, 2));
    const shape = capsule(0.25, 1, pose(point(0, 0.5)));
    const distance = Physics.preparePhysicalShapeSegmentDistance(shape)(parent);
    parent.position.y = 20;
    const above = point(0, 4);
    const beside = point(1, 2.5);
    const centre = point(0, 2.5);
    assert.equal(distance(above, above), 0.25);
    assert.equal(distance(beside, beside, [0.125, 0.125]), 0.625);
    assert.equal(distance(centre, centre), -0.25);
    assert.equal(distance(above, above), 0.25);
  });

  it("admits raw vertices once and reuses them across placements", () => {
    const shape = hull(point(0.5, 0.5, 0.5));
    let reads = 0;
    const place = Physics.preparePhysicalShapeSegmentDistance({
      ...shape,
      get points() {
        ++reads;
        return shape.points;
      },
    });
    assert.equal(reads, 1);
    const here = place(IDENTITY);
    const raised = place(pose(point(0, 0.125)));
    const a = point(-0.25, 0.75);
    const b = point(0.25, 0.75);
    assert.equal(here(a, b, [0, 0.125]), 0.125);
    assert.equal(here(b, a), 0.25);
    assert.equal(here(point(), point()), -0.5);
    assert.equal(raised(a, b), 0.125);
    assert.equal(reads, 1);
  });

  it("reads the packed-plane field once before reversed hull crossings", () => {
    const shape = hull(point(0.5, 0.5, 0.5));
    let reads = 0;
    const place = Physics.preparePhysicalShapeSegmentDistance({
      ...shape,
      hull: {
        ...AutoMovieEnginePhysicalHullFaces.build(shape.points),
        get flat() {
          ++reads;
          return undefined;
        },
      },
    });
    assert.equal(reads, 1);
    const distance = place(IDENTITY);
    const left = point(-0.75);
    const right = point(0.75);
    assert.equal(distance(left, right), -0.5);
    assert.equal(distance(right, left), -0.5);
    assert.equal(reads, 1);
  });
});

describe("preparePhysicalShapeNormal", () => {
  it("returns radial normals at a translated sphere and at capsule sides and caps", () => {
    const parent = { position: point(1, 2, 3), rotation: TURN_Y };
    const radial = Physics.preparePhysicalShapeNormal(sphere(0.1))(parent);
    vector(radial(point(1.06, 1.92, 3), point(0, 1)), point(0.6, -0.8));
    const prepare = Physics.preparePhysicalShapeNormal(capsule(0.05, 0.2));
    vector(prepare(parent)(point(1, 2.1, 2.95), point(0, 1)), point(0, 0, -1));
    vector(prepare(IDENTITY)(point(0.03, 0.24), point(0, 1)), point(0.6, 0.8));
  });

  it("blends box normals smoothly across an edge and returns the hull face normal", () => {
    const half = point(0.1, 0.1, 0.1);
    const up = point(0, 1);
    const readBox = Physics.preparePhysicalShapeNormal(box(half))(IDENTITY);
    const readHull = Physics.preparePhysicalShapeNormal(hull(half))(IDENTITY);
    vector(readBox(point(0.1, 0.02, -0.03), up), point(1), 1e-6);
    vector(readHull(point(0.1, 0.02, -0.03), up), point(1), 1e-6);
    const edge = readBox(point(0.1, 0, 0.1), up);
    vector(edge, point(Math.SQRT1_2, 0, Math.SQRT1_2));
    for (const side of [point(0.1, 0, 0.099), point(0.099, 0, 0.1)]) {
      const adjacent = readBox(side, up);
      assert.ok(adjacent.x * edge.x + adjacent.z * edge.z >= Math.cos(Math.PI / 18));
    }
  });
});

describe("preparePhysicalShapeSurfaceAnchor and preparePhysicalShapeNearest", () => {
  it("finds authored axial and diagonal surface points through both rotations", () => {
    const local = { position: point(1, 2, 3), rotation: TURN_Z };
    const parent = { position: point(3, 4, 5), rotation: TURN_Y };
    const cases: readonly [IAutoMoviePhysicalShape, IAutoMovieVector3, IAutoMovieVector3][] = [
      [sphere(3, local), point(6, 9, 4), point(8, 7, 6)],
      [capsule(3, 4, local), point(6, 9, 4), point(8, 7, 10)],
      [box(point(2, 3, 4), local), point(6, 8, 4), point(10, 8, 7)],
    ];
    for (const [shape, axial, diagonal] of cases) {
      const anchor = Physics.preparePhysicalShapeSurfaceAnchor(shape);
      const nearest = Physics.preparePhysicalShapeNearest(shape);
      for (const [direction, surface, normal] of [
        [point(0, 1), axial, point(0, 1)],
        [point(-2 / 3, 1 / 3, 2 / 3), diagonal, point(2 / 3, 1 / 3, 2 / 3)],
      ] as const) {
        const witness = anchor(parent, direction);
        vector(witness.point, surface);
        vector(witness.normal, normal);

        const offset = scaled(normal, 0.01);
        const probe = point(surface.x + offset.x, surface.y + offset.y, surface.z + offset.z);
        const projected = nearest(parent, probe, probe);
        close(projected.distance, 0.01);
        vector(projected.point, surface);
      }
    }
  });
});

describe("preparePhysicalShapeFaceContact", () => {
  const face = Physics.preparePhysicalShapeFaceContact(IDENTITY, [
    point(-1, 0, -1), point(1, 0, -1), point(1, 0, 1), point(-1, 0, 1),
  ]);

  it("merges but does not overmerge witnesses at the rounding threshold", () => {
    const half = 32 * Number.EPSILON;
    for (const [width, points] of [[half, 2], [half * (1 + Number.EPSILON), 4]] as const) {
      const result = face(box(point(width, 0.125, 0.25)))(pose(point(0, 0.25)));
      assert.ok(result);
      assert.equal(result.clearance, 0.125);
      assert.equal(result.patch?.length, points);
      close(result.point.x, 0);
      close(result.point.z, 0);
    }
  });

  it("returns no witness beyond the bounded face", () => {
    const read = face(box(point(0.25, 0.125, 0.25)));
    assert.equal(read(pose(point(2, 0.25))), undefined);
  });
});

describe("prepareShapePairContact", () => {
  it("returns ordered witnesses on overlapping, touching, and separated spheres", () => {
    const a = sphere(0.5);
    const b = sphere(0.25);
    const read = Physics.prepareShapePairContact(a, b);
    const distanceAt = Physics.preparePhysicalShapePairDistance(a, b);
    for (const [x, distance] of [[0.125, -0.625], [0.75, 0], [1, 0.25]] as const) {
      const placed = pose(point(x));
      const result = read(IDENTITY, placed);
      assert.equal(result.distance, distance);
      assert.equal(distanceAt(IDENTITY, placed), distance);
      vector(result.normal, point(1));
      vector(result.pointA, point(0.5));
      vector(result.pointB, point(x - 0.25));
    }
  });

  it("normalizes an off-axis centre offset for nested spheres", () => {
    const a = sphere(0.5);
    const b = sphere(0.25);
    const placed = pose(point(0.1875, 0.25));
    const result = Physics.prepareShapePairContact(a, b)(IDENTITY, placed);
    close(result.distance, -0.4375);
    close(Physics.preparePhysicalShapePairDistance(a, b)(IDENTITY, placed), -0.4375);
    vector(result.normal, point(0.6, 0.8));
    vector(result.pointA, point(0.3, 0.4));
    vector(result.pointB, point(0.0375, 0.05));
  });

  it("finds the nearest outward box face for an enclosed sphere", () => {
    const read = Physics.prepareShapePairContact(sphere(0.25), box(point(1, 2, 3)));
    const contact = read(pose(point(0, 0.75)), { ...IDENTITY, rotation: TURN_Z });
    close(contact.distance, -0.5);
    vector(contact.normal, point(0, -1));
    vector(contact.pointA, point(0, 0.5));
    vector(contact.pointB, point(0, 1));
  });

  it("scales penetration and face witnesses with the shapes", () => {
    for (const size of [1, 2 ** -37]) {
      const read = Physics.prepareShapePairContact(
        box(point(3 * size, 2 * size, size)),
        box(point(2 * size, size, size)),
      );
      const result = read(IDENTITY, pose(point(size, size / 2, size / 4)));
      close(result.distance, -1.75 * size, size * 1e-12);
      vector(result.normal, point(0, 0, 1));
      close(result.pointA.z, size, size * 1e-12);
      close(result.pointB.z, -0.75 * size, size * 1e-12);
    }
  });

  it("selects the least overlap axis and its surface witnesses after a common turn", () => {
    const shape = box(point(1, 1, 1));
    const read = Physics.prepareShapePairContact(shape, shape);
    const rotation = AutoMovieEngineQuaternion.prepareAxisAngle(point(1, 2, 3))(35);
    const parent = { ...IDENTITY, rotation };
    for (const [offset, axis, depth] of [
      [point(1.25, 0.25, 0.5), point(1), 0.75],
      [point(0.25, 1.5, 0.5), point(0, 1), 0.5],
    ] as const) {
      const position = AutoMovieEngineQuaternion.rotateVector(rotation, offset);
      const normal = AutoMovieEngineQuaternion.rotateVector(rotation, axis);
      const result = read(parent, { ...parent, position });
      close(result.distance, -depth);
      vector(result.normal, normal);
      close(result.pointA.x * normal.x + result.pointA.y * normal.y + result.pointA.z * normal.z, 1);
      vector(difference(result.pointB, result.pointA), scaled(normal, -depth));
    }
  });

  it("preserves both signs across contact on turned hulls", () => {
    const original = hull(point(1.07, 0.5, 0.27));
    const a = { ...original, points: [...original.points, original.points[0]!] };
    const b = hull(point(0.5, 0.61, 0.68));
    const rotation = AutoMovieEngineQuaternion.prepareAxisAngle(point(1, 2, 3))(35);
    const first = { ...IDENTITY, rotation };
    const read = Physics.prepareShapePairContact(a, b);
    for (const distance of [-1e-12, 0, 1e-12]) {
      const position = AutoMovieEngineQuaternion.rotateVector(
        rotation, point(1.57 + distance, 0.04, -0.09),
      );
      const result = read(first, { position, rotation });
      close(result.distance, distance, 1e-14);
      if (distance !== 0) assert.equal(Math.sign(result.distance), Math.sign(distance));
    }
  });

  it("keeps the capsule and slab witnesses on the actual surfaces", () => {
    const slab = Physics.prepareShapeContact(box(point(0.035, 0.004, 0.075)));
    const radius = 0.006;
    const tilt = AutoMovieEngineQuaternion.prepareAxisAngle(point(0, 0, 1))(30);
    const turn = AutoMovieEngineQuaternion.prepareAxisAngle(point(1, 2, 3))(5);
    for (const [base, rotation, halfLength, reach] of [
      [IDENTITY.rotation, tilt, 0.004, Math.cos(Math.PI / 6)],
      [turn, turn, 0.008, 1],
    ] as const) {
      const contact = Physics.readShapePairContact(
        slab,
        Physics.prepareShapeContact(capsule(radius, halfLength)),
        { ...IDENTITY, rotation: base },
        { ...IDENTITY, rotation },
      );
      close(contact.distance, -(0.004 + halfLength * reach + radius));
      const slabWitness = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(base), contact.pointA,
      );
      close(Math.abs(slabWitness.y), 0.004);
      const local = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(rotation), contact.pointB,
      );
      close(Math.hypot(local.x, Math.max(0, Math.abs(local.y) - halfLength), local.z), radius);
      vector(difference(contact.pointB, contact.pointA), scaled(contact.normal, contact.distance));
    }
  });

  it("uses supplied bounds to obtain separated diagonal witnesses", () => {
    const shape = Physics.prepareShapeContact(box(point(1, 1, 1)));
    const offset = pose(point(0, 3, 3));
    let reads = 0;
    const result = Physics.readShapePairContact(
      shape,
      shape,
      IDENTITY,
      { ...offset, get position() { ++reads; return offset.position; } },
      [shape.bounds(IDENTITY), shape.bounds(offset)],
    );
    close(result.distance, Math.SQRT2);
    close(result.pointA.y, 1);
    close(result.pointA.z, 1);
    close(result.pointB.y, 2);
    close(result.pointB.z, 2);
    vector(difference(result.pointB, result.pointA), point(0, 1, 1));
    assert.ok(reads <= 2);
  });

  it("reuses both placed frames for nested rotated boxes", () => {
    const rotation = AutoMovieEngineQuaternion.prepareAxisAngle(point(1, 2, 3))(35);
    const local = {
      position: point(-0.1, 0.2, 0.15),
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle(point(1, 2, 3))(-20),
    };
    const outer = box(point(0.8, 0.6, 0.4), local);
    const inner = box(point(0.35, 0.3, 0.2), local);
    const combined = AutoMovieEngineQuaternion.multiply(rotation, local.rotation);
    const offset = AutoMovieEngineQuaternion.rotateVector(combined, point(0.1, 0.15, 0.05));
    let reads = 0;
    const observed = (position: IAutoMovieVector3): IAutoMovieRigidTransform => ({
      get position() {
        ++reads;
        return position;
      },
      rotation,
    });
    const a = observed(point());
    const b = observed(offset);
    const contact = Physics.prepareShapePairContact(outer, inner)(a, b);
    const boundReads = reads;
    reads = 0;
    const direct = Physics.readShapePairContact(
      Physics.prepareShapeContact(outer), Physics.prepareShapeContact(inner), a, b,
    );
    assert.equal(boundReads + 2, reads);
    const expectedNormal = AutoMovieEngineQuaternion.rotateVector(combined, point(0, 0, 1));
    for (const result of [contact, direct]) {
      close(result.distance, -0.55);
      vector(result.normal, expectedNormal);
      vector(difference(result.pointB, result.pointA), scaled(expectedNormal, -0.55));
    }
  });
});

describe("preparePhysicalShapeGjkPair", () => {
  it("gives exact signed bounds for separated, touching, and overlapping spheres", () => {
    const a = sphere(0.25);
    const b = sphere(0.5);
    const read = Physics.preparePhysicalShapeGjkPair(a, b);
    const placedA = Physics.preparePhysicalShapeGjkSolid(a)(IDENTITY);
    const placedB = Physics.preparePhysicalShapeGjkSolid(b);
    const live = Physics.preparePhysicalShapeGjk();
    for (const [y, bound] of [[-2, 1.25], [-0.75, 0], [-0.5, -0.25], [0, -0.75]] as const) {
      const parent = pose(point(0, y));
      for (const measured of [read(IDENTITY, parent, point(0, 1)), live(placedA, placedB(parent))]) {
        assert.equal(measured.lower, bound);
        assert.equal(measured.upper, bound);
        assert.equal(measured.axis !== undefined, bound > 0);
      }
    }
    const floor = Physics.preparePhysicalShapeGjkPair(a, b, -0.25);
    assert.equal(floor(IDENTITY, pose(point(0, -0.5))).lower, -0.25);
  });

  it("keeps tiny singleton and degenerate simplex gaps", () => {
    const gap = 2 ** -44;
    const near = pose(point(gap));
    const same = sphere(0.25);
    const overlapping = Physics.preparePhysicalShapeGjkPair(same, same)(IDENTITY, near);
    assert.equal(overlapping.upper, gap - 0.5);
    assert.equal(overlapping.axis, undefined);
    const tiny = sphere(2 ** -46);
    const readTiny = Physics.preparePhysicalShapeGjkPair(tiny, tiny, 2 ** -45);
    for (const scale of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const clear = readTiny(IDENTITY, near, point(-scale));
      assert.equal(clear.lower, 2 ** -45);
      assert.equal(clear.upper, 2 ** -45);
      assert.ok(clear.axis && clear.axis.x < 0);
    }
    const panel: IAutoMoviePhysicalShapeHull = {
      ...hull(point(0.5, 0.5, 0.5)),
      points: [point(0, -0.5, -0.5), point(0, -0.5, 0.5), point(0, 0.5, -0.5), point(0, 0.5, 0.5)],
    };
    const thin = Physics.preparePhysicalShapeGjkPair(panel, panel)(IDENTITY, near);
    assert.ok(thin.lower <= gap && thin.upper >= gap);
    close(thin.upper, gap, 1e-25);
  });

  it("distinguishes an unresolved box overlap from proven face touch", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const interior = Physics.preparePhysicalShapeGjkPair(cube, cube)(IDENTITY, IDENTITY);
    assert.equal(interior.lower, -Infinity);
    close(interior.upper, 0, 0);
    assert.equal(interior.axis, undefined);
    const touching = Physics.preparePhysicalShapeGjkPair(cube, cube, 0);
    const result = touching(IDENTITY, pose(point(1)), point(-1));
    close(result.lower, 0, 0);
    close(result.upper, 0, 0);
    assert.equal(result.axis, undefined);
  });

  it("captures local offsets before large common translations", () => {
    const a = sphere(0.25);
    const b = sphere(0.5, pose(point(2)));
    const fixed = Physics.preparePhysicalShapeGjkPair(a, b);
    b.transform.position.x = 4;
    const far = pose(point(2 ** 54));
    const translated = fixed(far, far);
    assert.equal(translated.lower, 1.25);
    assert.equal(translated.upper, 1.25);
    const component = Math.SQRT1_2 * (1 + 2 ** -23);
    const turned = { ...far, rotation: { x: 0, y: 0, z: component, w: component } };
    const rotated = fixed(turned, turned);
    assert.ok(rotated.lower <= 1.25 && rotated.upper >= 1.25);
    close(rotated.lower, 1.25);
    close(rotated.upper, 1.25);

    const live = Physics.preparePhysicalShapeGjk();
    const rounded = live(
      { points: [far.position], radius: 0.25 },
      { points: [far.position], radius: 0.5 },
    );
    assert.equal(rounded.lower, -0.75);
    assert.equal(rounded.upper, -0.75);
  });

  it("reports unresolved bounds for invalid solids, floors, and frames", () => {
    const valid: Gjk.ISolid = { points: [point()], radius: 0 };
    const live = Physics.preparePhysicalShapeGjk();
    const read = Physics.preparePhysicalShapeGjkPair(sphere(0.25), sphere(0.5));
    for (const result of [
      live({ ...valid, points: [] }, valid),
      live({ ...valid, radius: -1 }, valid),
      live({ ...valid, points: [point(NaN)] }, valid),
      Physics.preparePhysicalShapeGjk(Infinity)(valid, valid),
      read({ ...IDENTITY, rotation: { x: 0, y: 0, z: 0, w: 0 } }, IDENTITY),
    ]) {
      assert.equal(result.lower, -Infinity);
      assert.equal(result.upper, Infinity);
      assert.equal(result.axis, undefined);
    }
  });

  it("certifies early from the warm support plane and its feasible vertex", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const b = pose(point(2));
    const seed = point(-1, -0.25);
    const read = Physics.preparePhysicalShapeGjkPair(cube, cube, 0.5);
    const tilted = read(IDENTITY, b, seed);
    const projected = 0.75 / Math.sqrt(17 / 16);
    close(tilted.lower, projected, 1e-14);
    close(tilted.upper, Math.SQRT2, 1e-14);
    assert.ok(tilted.lower <= projected && tilted.upper >= Math.SQRT2);
    assert.ok(tilted.axis);
    vector(tilted.axis, seed);
    assert.notEqual(tilted.axis, seed);

    const exact = Physics.preparePhysicalShapeGjkPair(cube, cube, 1);
    const first = exact(IDENTITY, b, point(-1));
    const again = exact(IDENTITY, b, first.axis);
    assert.equal(first.lower, 1);
    assert.equal(first.upper, 1);
    assert.equal(again.lower, 1);
    assert.equal(again.upper, 1);
    assert.ok(first.axis && again.axis);
    assert.notEqual(first.axis, again.axis);
    const reversed = exact(b, IDENTITY, point(1));
    assert.ok(reversed.axis);
    vector(reversed.axis, point(1));
  });

  it("uses an upper witness to disprove a floor while preserving the lower plane", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const read = Physics.preparePhysicalShapeGjkPair(cube, cube, 17 / 16);
    const result = read(IDENTITY, pose(point(2, 0.25, 0.5)), point(-1));
    const upper = Math.sqrt(33 / 32);
    assert.equal(result.lower, 1);
    close(result.upper, upper, 1e-14);
    assert.ok(result.upper >= upper && result.upper < 17 / 16);
    assert.ok(result.axis);
    vector(result.axis, point(-1));
  });

  it("keeps correct bounds after invalid, reversed, and carried seeds", () => {
    const cube = box(point(0.5, 0.5, 0.5));
    const read = Physics.preparePhysicalShapeGjkPair(cube, cube);
    for (const seed of [point(), point(Infinity), point(1)]) {
      const result = read(IDENTITY, pose(point(2)), seed);
      close(result.lower, 1);
      close(result.upper, 1);
    }
    const first = read(IDENTITY, pose(point(2)));
    const carried = read(IDENTITY, pose(point(2.125, -0.125, 0.25)), first.axis);
    assert.ok(carried.axis);
    close(carried.lower, 1.125, 1e-9);
    close(carried.upper, 1.125, 1e-9);
    assert.ok(carried.lower <= 1.125 && carried.upper >= 1.125);
  });
});

describe("preparePhysicalShapeGjkSolid", () => {
  it("places box and hull corners through both authored rotations", () => {
    const local = { position: point(1), rotation: TURN_Z };
    const parent = { position: point(3, 4, 5), rotation: TURN_Y };
    const half = point(0.5, 0.25, 0.2);
    const expected = corners(half).map(({ x, y, z }) => point(3 + z, 4 + x, 4 + y));
    for (const shape of [box(half, local), hull(half, local)]) {
      const solid = Physics.preparePhysicalShapeGjkSolid(shape)(parent);
      assert.equal(solid.radius, 0);
      assert.equal(solid.points.length, 8);
      expected.forEach((vertex, index) => vector(solid.points[index]!, vertex));
    }
  });

  it("places a sphere centre while retaining its radius", () => {
    const placed = Physics.preparePhysicalShapeGjkSolid(sphere(0.25, pose(point(0.125))));
    const result = placed({ position: point(3, 4, 5), rotation: TURN_Z });
    vector(result.points[0]!, point(3, 4.125, 5));
    assert.equal(result.points.length, 1);
    assert.equal(result.radius, 0.25);
  });
});

describe("preparePhysicalShapeGjkSupport and physicalShapeGjkWitness", () => {
  it("selects the positive box coordinates and capsule core end on ties", () => {
    const first = Physics.preparePhysicalShapeGjkSupport(box(point(0.5, 0.5, 0.5)));
    const second = Physics.preparePhysicalShapeGjkSupport(capsule(0.1, 0.4));
    vector(first(IDENTITY)(point(1)), point(0.5, 0.5, 0.5));
    vector(second(IDENTITY)(point(1)), point(0.1, 0.4));
  });

  it("returns a point on the second box's near face after rotation", () => {
    const support = Physics.preparePhysicalShapeGjkSupport(box(point(0.5, 0.5, 0.5)));
    const a = support({ ...IDENTITY, rotation: TURN_Z });
    const b = support({ position: point(0, 3), rotation: TURN_Z });
    const result = Physics.physicalShapeGjkWitness(a, b, 1e-9);
    close(result.distance, 2, 1e-9);
    close(result.point.y, 2.5, 1e-9);
    assert.ok(Math.abs(result.point.x) <= 0.5 + 1e-9 && Math.abs(result.point.z) <= 0.5 + 1e-9);
    assert.deepEqual(Physics.physicalShapeGjkWitness(a, b, 1e-9), result);
  });

  it("copies borrowed support points across reentrant reads and argument order", () => {
    const a = Physics.preparePhysicalShapeGjkSupport(sphere(0.25))(IDENTITY);
    const b = Physics.preparePhysicalShapeGjkSupport(sphere(0.5))(pose(point(0, -2)));
    const reverse = Physics.physicalShapeGjkWitness(b, a, 1e-9);
    close(reverse.distance, 1.25, 1e-9);
    vector(reverse.point, point(0, -0.25), 1e-9);

    const shared = point();
    const forward = Physics.physicalShapeGjkWitness(
      (axis) => {
        Physics.physicalShapeGjkWitness(b, a, 1e-9);
        return Object.assign(shared, a(axis));
      },
      (axis) => Object.assign(shared, b(axis)),
      1e-9,
    );
    close(forward.distance, 1.25, 1e-9);
    vector(forward.point, point(0, -1.5), 1e-9);
  });
});

describe("prepareSamplePhysicalRecoverySupport", () => {
  it("uses recorded landing, handoff, and failure times at their boundaries", () => {
    const first = Physics.prepareSamplePhysicalRecoverySupport("left");
    const second = Physics.prepareSamplePhysicalRecoverySupport("right");
    const from = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 } as const;
    const state: IAutoMoviePhysicalRecoveryState = {
      last: "supported",
      offsets: {},
      steps: [
        {
          bone: "left", kind: "swing", start: 0.25, end: 0.5,
          from: { ...from, point: [0, 0] },
          to: { ...from, point: [0.25, 0] },
          resolved: { time: 1, status: "landed" },
        },
        {
          bone: "right", kind: "swing", start: 2, end: 2.25,
          from: { ...from, point: [0, 0] },
          to: { ...from, point: [0.25, 0] },
          resolved: { time: 2.5, status: "failed" },
        },
      ],
      landings: [{
        bone: "left", time: 1, position: point(0.25),
        offset: point(0.25), rootOffset: point(0.125),
      }],
      handoffs: [{ bone: "left", time: 1.25 }],
    };
    for (const [sampler, time, active, x] of [
      [first, 0.75, true, 0],
      [first, 1, false, 0.25],
      [second, 1, false, 0.125],
      [first, 1.25, false, 0.125],
      [second, 2.375, true, 0.125],
      [second, 2.5, false, 0.125],
    ] as const) {
      const result = sampler(state, time);
      assert.equal(result.active, active);
      vector(result.offset, point(x));
    }
  });
});

describe("hullMass and preparePhysicalHullSegment", () => {
  const vertices = corners(point(0.5, 0.5, 0.5)).map(({ x, y, z }) => point(x + 0.5, y + 0.5, z + 0.5));

  it("measures a translated cube's volume, centroid, and principal moments", () => {
    const cube = Physics.hullMass(vertices);
    close(cube.volume, 1);
    vector(cube.centerOfMass, point(0.5, 0.5, 0.5));
    vector(cube.inertia, point(1 / 6, 1 / 6, 1 / 6));
  });

  it("finds the maximum depth on a segment through the cube", () => {
    const depth = Physics.preparePhysicalHullSegment(vertices);
    close(depth(point(-1, 0.5, 0.5), point(2, 0.5, 0.5)), 0.5, 1e-9);
  });

  it("refuses mass computation for planar vertices", () => {
    const flat = [point(), point(1), point(0, 1), point(1, 1)];
    assert.throws(() => Physics.hullMass(flat), Error);
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function pose(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function sphere(radius: number, transform = IDENTITY): IAutoMoviePhysicalShapeSphere {
  return { kind: "sphere", id: "sphere", material: "solid", radius, transform };
}

function box(halfExtents: IAutoMovieVector3, transform = IDENTITY): IAutoMoviePhysicalShapeBox {
  return { kind: "box", id: "box", material: "solid", halfExtents, transform };
}

function capsule(
  radius: number,
  halfLength: number,
  transform = IDENTITY,
): IAutoMoviePhysicalShapeCapsule {
  return { kind: "capsule", id: "capsule", material: "solid", radius, halfLength, transform };
}

function hull(halfExtents: IAutoMovieVector3, transform = IDENTITY): IAutoMoviePhysicalShapeHull {
  return { kind: "hull", id: "hull", material: "solid", points: corners(halfExtents), transform };
}

function corners(half: IAutoMovieVector3): IAutoMovieVector3[] {
  const output: IAutoMovieVector3[] = [];
  for (const x of [-half.x, half.x])
    for (const y of [-half.y, half.y])
      for (const z of [-half.z, half.z]) output.push(point(x, y, z));
  return output;
}

function difference(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return point(a.x - b.x, a.y - b.y, a.z - b.z);
}

function scaled(a: IAutoMovieVector3, multiplier: number): IAutoMovieVector3 {
  return point(a.x * multiplier, a.y * multiplier, a.z * multiplier);
}

function prop(parts: IAutoMovieModelPart[]): IAutoMovieModel {
  return {
    id: "prop",
    name: null,
    origin: "generated",
    parts,
    body: null,
    skeleton: null,
    materials: [],
    asset: null,
  };
}

function primitivePart(
  id: string,
  shape: IAutoMoviePrimitiveShape,
  translation: IAutoMovieVector3,
  scale = 1,
): IAutoMovieModelPart {
  return {
    id,
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape },
    transform: { translation, rotation: IDENTITY.rotation, scale: point(scale, scale, scale) },
  };
}

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ${expected} ± ${tolerance}, received ${actual}`);
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance = 1e-12): void {
  close(actual.x, expected.x, tolerance);
  close(actual.y, expected.y, tolerance);
  close(actual.z, expected.z, tolerance);
}
