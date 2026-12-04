import { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_engine_physics_prop_flutter(): void {
  const props: AutoMovieEnginePhysicalProp.IFlutter = {
    chord: 0.2,
    thickness: 0.002,
    density: 350,
    from: {
      position: { x: 0, y: 1.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    velocity: { x: 0.4, y: 0, z: 0.2 },
    spin: 0,
    start: 6,
    ground: 0.3,
    wind: (): IAutoMovieVector3 => ({ x: 0.4, y: 0, z: 0 }),
  };
  const result: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter(props);
  if (!result.success) throw new Error(result.fix);
  const plan: AutoMovieEnginePhysicalProp.IFlutterPlan = result.value;
  const air: number = 1.225;
  const chord: number = 0.2;
  const mass: number = 350 * 0.002 * chord;
  const effectiveMass: number = mass + Math.PI * air * chord ** 2 / 4;
  const load: number = (350 - air) * 0.002 * chord * 9.80665;
  const drag: number = air * chord;
  const terminal: number = Math.sqrt(load / drag);
  const response: number = Math.sqrt(load * drag) / effectiveMass;
  const flight: number = Math.acosh(Math.exp(drag * 1.199 / effectiveMass)) / response;
  assert.ok(plan.regime === "steady", "steady broadside pitch");
  assert.ok(nclose(plan.landing, 6 + flight, 1e-5), "first crossing of plate thickness");
  assert.ok(
    plan.instants.length === 1 &&
    plan.instants[0]?.label === "landing" && plan.instants[0]?.time === plan.landing,
    "landing instant",
  );
  for (const elapsed of [0.41, 0.03, 0.2, 0, 0.41]) {
    const sample: ReturnType<typeof plan.at> = plan.at(6 + elapsed);
    const hyperbolic: number = Math.cosh(response * elapsed);
    const point: IAutoMovieVector3 = sample.transform.position;
    assert.ok(
      nclose(point.y, 1.5 - effectiveMass / drag * Math.log(hyperbolic), 1e-5),
      "downward position",
    );
    assert.ok(
      nclose(sample.velocity.y, -terminal * Math.tanh(response * elapsed), 1e-5),
      "downward speed",
    );
    assert.ok(
      nclose(sample.acceleration.y, -load / effectiveMass / hyperbolic ** 2, 1e-4),
      "downward acceleration",
    );
    assert.ok(
      nclose(point.x, 0.4 * elapsed, 1e-9) && nclose(point.z, 0.2 * elapsed, 1e-9),
      "coasting translation",
    );
  }
  assert.ok(
    nclose(plan.at(plan.landing + 1).transform.position.y, 0.301, 1e-9) &&
    nclose(plan.at(plan.landing).velocity.y, 0, 1e-9),
    "flat landing hold",
  );

  const spinning: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({
      ...props,
      spin: 180,
      velocity: { x: 0.4, y: -0.5, z: 0 },
    });
  if (!spinning.success) throw new Error(spinning.fix);
  const release: ReturnType<typeof plan.at> = spinning.value.at(6);
  const addedChord: number = Math.PI * air * 0.002 ** 2 / 4;
  const addedFace: number = effectiveMass - mass;
  const circulation: number = 1.1 * chord ** 2 * Math.PI / 2;
  const horizontal: number = ((addedFace - addedChord) * Math.PI - air * circulation) * -0.5 / (mass + addedChord);
  assert.ok(
    nclose(release.acceleration.x, horizontal, 1e-8),
    "rotational lift and added-mass coupling",
  );
  assert.ok(nclose(release.angularVelocity.z, Math.PI, 1e-9), "release pitch rate");

  const tumbling: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({
      ...props,
      density: 19_300,
      thickness: 0.005,
      spin: 720,
    });
  if (!tumbling.success) throw new Error(tumbling.fix);
  // Two turns per second invert the broad face near one quarter second.
  // A dense plate keeps turning through this point despite air resistance.
  const inversion: number = props.start + 0.27;
  const turned: ReturnType<typeof plan.at> = tumbling.value.at(inversion);
  const q: IAutoMovieQuaternion = turned.transform.rotation;
  assert.ok(
    tumbling.value.landing > inversion &&
    turned.velocity.y < 0 &&
    turned.angularVelocity.z > 0 &&
    1 - 2 * (q.x ** 2 + q.z ** 2) < -0.9 &&
    tumbling.value.regime === "tumble",
    "the plate turns over while falling",
  );

  const ground: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({ ...props, ground: 1.49901 });
  assert.ok(
    !ground.success && ground.type === "ground" && ground.axis === "ground",
    "cross section already intersects",
  );
  const half: number = Math.PI / 360 * 0.51;
  const tilted: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
    AutoMovieEnginePhysicalProp.flutter({
      ...props,
      from: {
        ...props.from,
        rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) },
      },
    });
  assert.ok(
    !tilted.success && tilted.type === "tilt" && tilted.axis === "from.rotation",
    "span exceeds the angular threshold",
  );
}
