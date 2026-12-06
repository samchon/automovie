import { AutoMovieEngineMotionFrame } from "@automovie/engine";
import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Frame samples own their pose and rates.
 *
 * Scenarios:
 *
 * 1. Fixed world samples have separate zero vectors. Mutating one sample
 *    leaves later samples intact.
 * 2. Mutating an analytic sample leaves the entity's reused record intact.
 * 3. Timed cubic world values produce the stencil's derivatives. Replay
 *    gives the same values after mutation and out-of-order reads.
 * 4. A timed center-value refusal precedes its neighbors. An absent entity
 *    refuses when read.
 * 5. An all-world local offset and turn have exact zero rates and own their
 *    fixed inputs. A coincident turn axis refuses at read.
 * 6. Timed mirrored and turned frames use the requested seconds and share
 *    one entity bind. Varying angle and plane values affect the stencil.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify ownership, derivative selection and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Reads fixed and timed targets through the public prepared sampler.
 * @evidence contracts/development/testing.md#independent-expectations Uses zero rates, the source's vectors, finite differences of a cubic and parabola, and closed-form quarter turns and coordinate reflections.
 */
export function test_engine_motion_frame_sample_ownership(): void {
  const source: IAutoMovieMotionFrameSample = {
    transform: {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    velocity: { x: 2, y: 3, z: 5 },
    angularVelocity: { x: 7, y: 11, z: 13 },
    acceleration: { x: 17, y: 19, z: 23 },
  };
  const provider: IAutoMovieMotionEntityReader = {
    entity: "carrier",
    root: () => {
      throw new Error("analytic rates supply the pose");
    },
    link: () => {
      throw new Error("no link");
    },
    site: () => {
      throw new Error("no site");
    },
    segment: () => {
      throw new Error("no segment");
    },
    rate: () => () => source,
    cycle: () => undefined,
    instant: () => undefined,
    claims: () => [],
    restsThrough: () => false,
  };
  const scope: IAutoMovieMotionEntityReader.IScope = {
    actor: "carrier",
    reader: (entity) => {
      if (entity !== provider.entity) throw new RangeError("missing entity");
      return provider;
    },
  };
  const world = { type: "world", transform: source.transform } as const;
  const root = { type: "root" } as const;
  const bindWorld = AutoMovieEngineMotionFrame.prepareSample<number>(
    scope,
    world,
  );
  const still = bindWorld(world);
  const analytic = AutoMovieEngineMotionFrame.prepareSample(scope, root)(root);
  const zero = { x: 0, y: 0, z: 0 };
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  const previous = still(1);
  previous.velocity.x = 99;
  TestValidator.predicate(
    "stationary rates have separate storage",
    vclose(previous.angularVelocity, zero) &&
      vclose(previous.acceleration, zero),
  );
  changeSample(previous);
  const again = still(3);
  TestValidator.predicate(
    "a fixed sample owns its position, rotation and zero vectors",
    vclose(again.transform.position, { x: 1, y: 2, z: 3 }) &&
      qclose(again.transform.rotation, identity) &&
      vclose(again.velocity, zero) &&
      vclose(again.angularVelocity, zero) &&
      vclose(again.acceleration, zero),
  );

  changeSample(analytic(2));
  const exact = analytic(0);
  TestValidator.predicate(
    "the analytic sample owns its pose and rates",
    vclose(exact.transform.position, { x: 1, y: 2, z: 3 }) &&
      qclose(exact.transform.rotation, identity) &&
      vclose(exact.velocity, { x: 2, y: 3, z: 5 }) &&
      vclose(exact.angularVelocity, { x: 7, y: 11, z: 13 }) &&
      vclose(exact.acceleration, { x: 17, y: 19, z: 23 }),
  );

  const timed = bindWorld(
    (t, input): IAutoMovieMotionFrameTarget.IEntity => ({
      type: "world",
      transform: {
        position: { x: input! * t ** 3, y: 0, z: 0 },
        rotation: source.transform.rotation,
      },
    }),
  );
  const step = AutoMovieEngineMotionFrame.STEP;
  const scale = 2;
  changeSample(timed(1, scale));
  for (const t of [1, -1, 0.5, 1]) {
    const sample = timed(t, scale);
    TestValidator.predicate(
      `timed world sample at ${t}`,
      vclose(sample.transform.position, { x: scale * t ** 3, y: 0, z: 0 }) &&
        qclose(sample.transform.rotation, identity) &&
        vclose(
          sample.velocity,
          { x: scale * (3 * t ** 2 + step ** 2), y: 0, z: 0 },
          1e-9,
        ) &&
        vclose(sample.acceleration, { x: scale * 6 * t, y: 0, z: 0 }, 1e-9) &&
        vclose(sample.angularVelocity, zero),
    );
  }

  const time = 2;
  const refuse = bindWorld((t) => {
    throw new Error(t === time ? "center" : "neighbor");
  });
  try {
    refuse(time);
    TestValidator.predicate("center read is refused", false);
  } catch (error) {
    TestValidator.predicate(
      "center refusal takes precedence",
      error instanceof Error && error.message === "center",
    );
  }
  const absent = { type: "root", entity: "absent" } as const;
  const readAbsent = AutoMovieEngineMotionFrame.prepareSample(
    scope,
    absent,
  )(absent);
  TestValidator.error("absent entity refuses on read", () => readAbsent(0));

  const origin = {
    type: "world",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { ...identity },
    },
  } as const;
  const tip = {
    type: "world",
    transform: { position: { x: 0, y: 0, z: 1 }, rotation: identity },
  } as const;
  const fixedTurn = {
    type: "turn",
    of: {
      type: "offset",
      of: origin,
      transform: { position: { x: 2, y: 0, z: 0 }, rotation: identity },
    },
    from: origin,
    to: tip,
    degrees: 90,
  } as const;
  const bindTurn = AutoMovieEngineMotionFrame.prepareSample(scope, fixedTurn);
  const fixed = bindTurn(fixedTurn);
  const coincident = bindTurn({ ...fixedTurn, to: origin });
  TestValidator.error("fixed coincident turn axis refuses on read", () =>
    coincident(13),
  );
  Object.assign(origin.transform.position, { x: 10 });
  Object.assign(origin.transform.rotation, { z: 1, w: 0 });
  const quarter = Math.SQRT1_2;
  const fixedPose = fixed(13);
  TestValidator.predicate(
    "a fixed world turn owns its local offset and has exact zero rates",
    vclose(fixedPose.transform.position, { x: 0, y: 2, z: 0 }, 1e-12) &&
      qclose(fixedPose.transform.rotation, {
        x: 0,
        y: 0,
        z: quarter,
        w: quarter,
      }) &&
      vclose(fixedPose.velocity, zero, 0) &&
      vclose(fixedPose.acceleration, zero, 0) &&
      vclose(fixedPose.angularVelocity, zero, 0),
  );

  type TraceEntry =
    | ["bind", string]
    | ["root" | "site" | "values", number, number | undefined];
  const trace: TraceEntry[] = [];
  const liveScope: AutoMovieEngineMotionFrame.IScope<number> = {
    actor: "carrier",
    reader: (entity) => {
      trace.push(["bind", entity]);
      return {
        ...provider,
        root: (t, input) => {
          trace.push(["root", t, input]);
          return {
            position: { x: input! * t ** 2, y: 0, z: 0 },
            rotation: identity,
          };
        },
        site: () => (t, input) => {
          trace.push(["site", t, input]);
          return { position: zero, rotation: identity };
        },
      };
    },
  };
  const mirrored = {
    type: "mirror",
    of: root,
    plane: { type: "world", transform: { position: zero, rotation: identity } },
  } as const;
  const liveTurn = {
    type: "turn",
    of: mirrored,
    from: { type: "site", entity: "carrier", site: "axis" },
    to: tip,
    degrees: 90,
  } as const;
  const bindLiveTurn = AutoMovieEngineMotionFrame.prepareSample(
    liveScope,
    liveTurn,
  );
  const readTurn = bindLiveTurn((t, input) => {
    trace.push(["values", t, input]);
    return liveTurn;
  });
  TestValidator.equals<TraceEntry[]>(
    "authored leaves share one entity bind",
    [["bind", "carrier"]],
    trace.splice(0),
  );
  for (const t of [1, -1, 1]) {
    const sample = readTurn(t, scale);
    const before = t - step;
    const after = t + step;
    TestValidator.equals<TraceEntry[]>(
      "the provider and its leaves read exact seconds",
      [
        ["values", t, scale],
        ["values", before, scale],
        ["root", before, scale],
        ["site", before, scale],
        ["root", t, scale],
        ["site", t, scale],
        ["values", after, scale],
        ["root", after, scale],
        ["site", after, scale],
      ],
      trace.splice(0),
    );
    TestValidator.predicate(
      "a reflected quarter turn carries the parabola from +X to +Y",
      vclose(
        sample.transform.position,
        { x: 0, y: scale * t ** 2, z: 0 },
        1e-12,
      ) &&
        qclose(sample.transform.rotation, {
          x: 0,
          y: 0,
          z: -quarter,
          w: quarter,
        }) &&
        vclose(sample.velocity, { x: 0, y: 2 * scale * t, z: 0 }, 1e-9) &&
        vclose(sample.acceleration, { x: 0, y: 2 * scale, z: 0 }, 1e-9) &&
        vclose(sample.angularVelocity, zero, 1e-12),
    );
    changeSample(sample);
  }

  // The earlier input reflects +X to -X with a zero turn. The later
  // input leaves +X at reflection, then turns it to +Y.
  const varying = bindLiveTurn((t) =>
    t >= 0
      ? liveTurn
      : {
          ...liveTurn,
          degrees: 0,
          of: {
            ...mirrored,
            plane: {
              type: "world",
              transform: {
                position: zero,
                rotation: { x: 0, y: 0, z: quarter, w: quarter },
              },
            },
          },
        },
  )(0, scale);
  TestValidator.predicate(
    "opaque neighbor values can change the angle and mirror plane",
    vclose(
      varying.velocity,
      { x: (scale * step) / 2, y: (scale * step) / 2, z: 0 },
      1e-12,
    ) &&
      vclose(varying.acceleration, { x: -scale, y: scale, z: 0 }, 1e-12) &&
      vclose(
        varying.angularVelocity,
        { x: 0, y: 0, z: -Math.PI / (4 * step) },
        1e-9,
      ),
  );
}

function changeSample(sample: IAutoMovieMotionFrameSample): void {
  sample.transform.position.x = 99;
  sample.transform.rotation.w = 0;
  sample.velocity.x = 99;
  sample.angularVelocity.x = 99;
  sample.acceleration.x = 99;
}
