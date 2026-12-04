import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_physics_gjk_signed_bounds(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const axial: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const identity: IAutoMovieRigidTransform = at(zero);
  const a: IAutoMoviePhysicalShapeSphere = sphere(0.25);
  const b: IAutoMoviePhysicalShapeSphere = sphere(0.5);
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: a.material,
    kind: "box",
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    transform: identity,
  };
  const near: number = 2 ** -44;
  const panel: IAutoMoviePhysicalShape = {
    id: "panel",
    material: a.material,
    kind: "hull",
    points: [
      { x: 0, y: -0.5, z: -0.5 },
      { x: 0, y: -0.5, z: 0.5 },
      { x: 0, y: 0.5, z: -0.5 },
      { x: 0, y: 0.5, z: 0.5 },
    ],
    transform: identity,
  };
  for (const placed of [false, true]) {
    for (const [position, signed] of [
      [-2, 1.25],
      [-0.75, 0],
      [-0.5, -0.25],
      [0, -0.75],
    ] as const) {
      const bounds: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds = read(
        a,
        b,
      );
      for (const seed of [undefined, { x: 0, y: 1, z: 0 }]) {
        const result: AutoMovieEnginePhysicsGjkTypes.IBound = bounds(
          identity,
          at({ x: 0, y: position, z: 0 }),
          seed,
        );
        assert.ok(
          result.lower === signed &&
    result.upper === signed &&
    signed > 0 === (result.axis !== undefined),
          "axial spheres enclose their exact signed value",
        );
      }
    }
    const equality: AutoMovieEnginePhysicsGjkTypes.IBound = read(
      a,
      b,
      -0.25,
    )(identity, at({ x: 0, y: -0.5, z: 0 }));
    assert.ok(equality.lower === -0.25, "penetration at the negative floor keeps it");

    const tinyPose: IAutoMovieRigidTransform = at({ x: near, y: 0, z: 0 });
    const tinyOverlap: AutoMovieEnginePhysicsGjkTypes.IBound = read(a, a)(
      identity,
      tinyPose,
    );
    assert.ok(
      tinyOverlap.upper === near - 0.5 && tinyOverlap.axis === undefined,
      "a nonzero singleton difference keeps its feasible upper endpoint",
    );
    const tiny: IAutoMoviePhysicalShapeSphere = sphere(2 ** -46);
    for (const scale of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const clear: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        tiny,
        tiny,
        2 ** -45,
      )(identity, tinyPose, { x: -scale, y: 0, z: 0 });
      assert.ok(
        clear.lower === 2 ** -45 &&
    clear.upper === 2 ** -45 &&
    clear.axis !== undefined &&
    clear.axis.x < 0,
        "an extreme finite seed certifies tiny positive clearance",
      );
    }

    const interior: AutoMovieEnginePhysicsGjkTypes.IBound = read(box, box)(
      identity,
      identity,
    );
    assert.ok(
      interior.lower === -Infinity &&
    interior.upper === 0 &&
    interior.axis === undefined,
      "coincident boxes prove only a nonpositive upper",
    );
    const touch: AutoMovieEnginePhysicsGjkTypes.IBound = read(box, box, 0)(
      identity,
      at({ x: 1, y: 0, z: 0 }),
      axial,
    );
    assert.ok(
      touch.lower === 0 && touch.upper === 0 && touch.axis === undefined,
      "a through-origin support plane proves face touch",
    );
    const thin: AutoMovieEnginePhysicsGjkTypes.IBound = read(panel, panel)(
      identity,
      tinyPose,
    );
    assert.ok(
      thin.lower <= near &&
    thin.upper >= near &&
    nclose(thin.upper, near, 1e-25),
      "a degenerate simplex preserves the tiny positive gap",
    );

    function read(
      first: IAutoMoviePhysicalShape,
      second: IAutoMoviePhysicalShape,
      floor?: number,
    ): AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds {
      if (placed)
        return AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(
          first,
          second,
          floor,
        );
      const prepare = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid;
      const firstSolid = prepare(first);
      const secondSolid = prepare(second);
      const live = AutoMovieEnginePhysics.preparePhysicalShapeGjk(floor);
      return (aPose, bPose, seed) =>
        live(firstSolid(aPose), secondSolid(bPose), seed);
    }
  }

  const shifted: IAutoMoviePhysicalShapeSphere = sphere(0.5, {
    x: 2,
    y: 0,
    z: 0,
  });
  const fixed: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds =
    AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(a, shifted);
  const far: IAutoMovieRigidTransform = at({ x: 2 ** 54, y: 0, z: 0 });
  shifted.transform.position.x = 4;
  const translated: AutoMovieEnginePhysicsGjkTypes.IBound = fixed(far, far);
  assert.ok(
    translated.lower === 1.25 && translated.upper === 1.25,
    "a fixed reader owns its local offsets before common translation",
  );
  const live = AutoMovieEnginePhysics.preparePhysicalShapeGjk();
  const rounded: AutoMovieEnginePhysicsGjkTypes.IBound = live(
    { points: [far.position], radius: 0.25 },
    { points: [far.position], radius: 0.5 },
  );
  assert.ok(
    rounded.lower === -0.75 && rounded.upper === -0.75,
    "identical represented live centres actually overlap",
  );

  const component: number = Math.SQRT1_2 * (1 + 2 ** -23);
  const rotated: IAutoMovieRigidTransform = {
    ...far,
    rotation: { x: 0, y: 0, z: component, w: component },
  };
  const turn: AutoMovieEnginePhysicsGjkTypes.IBound = fixed(rotated, rotated);
  assert.ok(
    turn.lower <= 1.25 &&
    turn.upper >= 1.25 &&
    nclose(turn.lower, 1.25, 1e-12) &&
    nclose(turn.upper, 1.25, 1e-12),
    "equal quaternion components give a rigid quarter turn around Z",
  );

  const empty: AutoMovieEnginePhysicsGjkTypes.ISolid = {
    points: [],
    radius: 0,
  };
  const good: AutoMovieEnginePhysicsGjkTypes.ISolid = {
    points: [zero],
    radius: 0,
  };
  for (const invalid of [
    live(empty, good),
    live({ ...good, radius: -1 }, good),
    live({ ...good, points: [{ ...zero, x: NaN }] }, good),
    AutoMovieEnginePhysics.preparePhysicalShapeGjk(Infinity)(good, good),
    fixed({ ...identity, rotation: { x: 0, y: 0, z: 0, w: 0 } }, identity),
  ]) {
    assert.ok(
      invalid.lower === -Infinity &&
    invalid.upper === Infinity &&
    invalid.axis === undefined,
      "invalid input yields the unresolved sentinel",
    );
  }

  function sphere(
    radius: number,
    position: IAutoMovieVector3 = zero,
  ): IAutoMoviePhysicalShapeSphere {
    return {
      id: "sphere",
      material: "fixture",
      kind: "sphere",
      radius,
      transform: at(position),
    };
  }
}

function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
