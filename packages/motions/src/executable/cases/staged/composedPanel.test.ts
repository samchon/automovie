import { AutoMovieGeometryMath, AutoMovieGeometryTolerance } from "@automovie/geometry";
import {
  AutoMovieArchetypeDoor,
  AutoMovieArchetypeMixer,
  AutoMovieArchetypePart as A,
  AutoMovieArchetypeWheelModule,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieEnvironmentSpace } from "@automovie/environments";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieError,
  IAutoMoviePart,
  IAutoMoviePartFrame,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartScene,
  IAutoMovieResult,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying, AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieMotionControl, AutoMovieMotionVariation } from "../../../index";
import { here } from "../../../internal/test/here";

function requireValue<T, F>(
  answer: IAutoMovieResult<T, IAutoMovieError, F>,
): T {
  assert.equal(answer.success, true, JSON.stringify(answer));
  return answer.value;
}

function port(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"] = "both",
): { readonly frame: IAutoMoviePartFrame; readonly accepts: IAutoMoviePartPort["accepts"] } {
  return { frame: { xyz: [x, y, z], xyzw: [0, 0, 0, 1] }, accepts };
}

function block(
  width: number,
  height: number,
  depth: number,
  ports: Readonly<Record<string, IAutoMoviePartPort>>,
): IAutoMoviePart {
  return A.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports,
  });
}

function nearPoint(
  actual: readonly [number, number, number],
  expected: readonly [number, number, number],
  label: string,
): void {
  for (let i: number = 0; i < 3; i++) {
    assert.equal(
      nclose(actual[i]!, expected[i]!, 1e-6),
      true,
      `${label}[${i}]: expected ${expected[i]}, got ${actual[i]}`,
    );
  }
}

test("binds a user supplied face twice", (): void => {
  const plate: IAutoMoviePart = block(0.16, 0.02, 0.16, {
    foot: port(0, -0.01, 0, "base"),
    seat: port(0, 0.01, 0, "support"),
  });
  const pin: IAutoMoviePart = block(0.02, 0.04, 0.02, {
    foot: port(0, -0.02, 0, "base"),
    tip: port(0, 0.02, 0, "support"),
  });
  const stand: IAutoMoviePart = A.assemble({
    base: "plate",
    uses: { plate: A.use(plate), pin: A.use(pin) },
    joins: { stem: A.fixed(A.ref("plate", "seat"), A.ref("pin", "foot")) },
    ports: { foot: A.ref("plate", "foot"), axle: A.ref("pin", "tip") },
  });
  const indicator = (face: IAutoMoviePart): IAutoMoviePart =>
    A.assemble({
      base: "stand",
      uses: { stand: A.use(stand), face: A.use(face) },
      joins: {
        turn: A.hinge(A.ref("stand", "axle"), A.ref("face", "hub"), [-120, 120]),
      },
      ports: { base: A.ref("stand", "foot"), mark: A.ref("face", "mark") },
      controls: { turn: { joint: "turn" } },
    });

  const defaultFace: IAutoMoviePart = block(0.12, 0.01, 0.02, {
    hub: port(0, -0.005, 0, "base"),
    mark: port(0.05, 0.005, 0, "support"),
  });
  const dial: IAutoMoviePart = indicator(defaultFace);
  const panel: IAutoMoviePart = block(0.6, 0.02, 0.24, {
    foot: port(0, -0.01, 0, "base"),
    left: port(-0.15, 0.01, 0, "support"),
    right: port(0.15, 0.01, 0, "support"),
  });
  const pair: IAutoMoviePart = A.assemble({
    base: "panel",
    uses: { panel: A.use(panel), left: A.use(dial), right: A.use(dial) },
    joins: {
      l: A.fixed(A.ref("panel", "left"), A.ref("left", "base")),
      r: A.fixed(A.ref("panel", "right"), A.ref("right", "base")),
    },
    controls: { lhs: A.ref("left", "turn"), rhs: A.ref("right", "turn") },
    ports: { leftMark: A.ref("left", "mark"), rightMark: A.ref("right", "mark") },
  });
  const model: IAutoMoviePartModel = A.model("instrument", A.use(pair));

  // Third-party face exposing `hub` and a longer pointer `mark` at x = 0.08 m.
  const customFace: IAutoMoviePart = block(0.18, 0.01, 0.02, {
    hub: port(0, -0.005, 0, "base"),
    mark: port(0.08, 0.005, 0, "support"),
  });
  const customDial: IAutoMoviePart = indicator(customFace);
  const mountablePair: IAutoMoviePart = A.assemble({
    base: "panel",
    uses: {
      panel: A.use(panel),
      left: A.use(customDial),
      right: A.use(customDial),
    },
    joins: {
      l: A.fixed(A.ref("panel", "left"), A.ref("left", "base")),
      r: A.fixed(A.ref("panel", "right"), A.ref("right", "base")),
    },
    controls: { lhs: A.ref("left", "turn"), rhs: A.ref("right", "turn") },
    ports: {
      mount: A.ref("panel", "foot"),
      leftMark: A.ref("left", "mark"),
      rightMark: A.ref("right", "mark"),
    },
  });
  const rackBase: IAutoMoviePart = block(1.4, 0.02, 0.3, {
    lower: port(-0.35, 0.01, 0, "support"),
    upper: port(0.35, 0.01, 0, "support"),
  });
  const nestedRack: IAutoMoviePartModel = A.model(
    "nested-rack",
    A.use(
      A.assemble({
        base: "rack",
        uses: {
          rack: A.use(rackBase),
          west: A.use(mountablePair),
          east: A.use(mountablePair),
        },
        joins: {
          w: A.fixed(A.ref("rack", "lower"), A.ref("west", "mount")),
          e: A.fixed(A.ref("rack", "upper"), A.ref("east", "mount")),
        },
        controls: {
          westLhs: A.ref("west", "lhs"),
          eastLhs: A.ref("east", "lhs"),
        },
        ports: {
          westLeftMark: A.ref("west", "leftMark"),
          westRightMark: A.ref("west", "rightMark"),
          eastLeftMark: A.ref("east", "leftMark"),
        },
      }),
    ),
  );

  // Attempting to mount `pair` (which forwards no incoming port) must report a scoped finding.
  const missingInwardPort: IAutoMoviePartModel = A.model(
    "missing-inward",
    A.use(
      A.assemble({
        base: "rack",
        uses: { rack: A.use(rackBase), child: A.use(pair) },
        joins: {
          mount: A.fixed(A.ref("rack", "lower"), A.ref("child", "mount")),
        },
      }),
    ),
  );

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const parts = compiler.parts;
    const revision: number = requireValue(
      parts.replace([model, nestedRack, missingInwardPort]),
    );
    assert.ok(revision > 0);

    const request = {
      ports: ["leftMark", "rightMark"],
      controls: ["lhs", "rhs"],
    };
    const reader = requireValue(parts.prepare("instrument", request));
    try {
      const rest = requireValue(reader.pose({}));
      nearPoint(rest.ports.leftMark!.xyz, [-0.1, 0.08, 0], "rest leftMark");
      nearPoint(rest.ports.rightMark!.xyz, [0.2, 0.08, 0], "rest rightMark");

      const turned = requireValue(reader.pose({ lhs: 90 }));
      nearPoint(
        turned.ports.leftMark!.xyz,
        [-0.15, 0.08, -0.05],
        "90deg leftMark",
      );
      nearPoint(
        turned.ports.rightMark!.xyz,
        [0.2, 0.08, 0],
        "90deg rightMark",
      );

      // Stage a 1-second 90-degree turn via AutoMovieMotionControl.turn.
      const turn = AutoMovieMotionControl.turn({
        id: "read",
        body: "panel",
        control: "lhs",
        from: 0,
        to: 90,
        start: 0,
        duration: 1,
      });
      const play = requireValue(
        parts.stage({
          bodies: { panel: "instrument" },
          statements: [turn],
          body: "panel",
          seconds: 1,
          request,
        }),
      );
      try {
        const startSample = requireValue(play.sample(0));
        nearPoint(
          startSample.ports.leftMark!.xyz,
          [-0.1, 0.08, 0],
          "staged t=0 leftMark",
        );
        const endSample = requireValue(play.sample(1));
        nearPoint(
          endSample.ports.leftMark!.xyz,
          [-0.15, 0.08, -0.05],
          "staged t=1 leftMark",
        );
        nearPoint(
          endSample.ports.rightMark!.xyz,
          [0.2, 0.08, 0],
          "staged t=1 rightMark",
        );
      } finally {
        play.close();
      }
    } finally {
      reader.close();
    }

    // Mass: 1.44 + 2 * (0.256 + 0.008 + 0.012) = 1.992 kg; 7 colliders (1 panel + 2 * 3).
    const properties = requireValue(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "instrument" },
        { type: "properties" },
      ),
    );
    assert.ok(properties !== null);
    assert.equal(nclose(properties.mass, 1.992, 1e-6), true, `${properties.mass}`);
    const solids = requireValue(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "instrument" },
        { type: "solids" },
      ),
    );
    const totalSolids: number = Object.values(solids).reduce(
      (sum: number, list): number => sum + list.length,
      0,
    );
    assert.equal(totalSolids, 7);

    // Nested reuse of the panel with the third-party face (mark at 0.08 m, rack seat y = 0.01 + 0.01).
    const rackReader = requireValue(
      parts.prepare("nested-rack", {
        ports: ["westLeftMark", "westRightMark", "eastLeftMark"],
        controls: ["westLhs", "eastLhs"],
      }),
    );
    try {
      const rackPose = requireValue(rackReader.pose({ westLhs: 90 }));
      nearPoint(
        rackPose.ports.westLeftMark!.xyz,
        [-0.35 - 0.15, 0.1, -0.08],
        "nested westLeftMark",
      );
      nearPoint(
        rackPose.ports.westRightMark!.xyz,
        [-0.35 + 0.15 + 0.08, 0.1, 0],
        "nested westRightMark",
      );
      nearPoint(
        rackPose.ports.eastLeftMark!.xyz,
        [0.35 - 0.15 + 0.08, 0.1, 0],
        "nested eastLeftMark",
      );
    } finally {
      rackReader.close();
    }

    // Missing inward port reports a scoped reference finding.
    const refused = parts.prepare("missing-inward", {
      ports: [],
      controls: [],
    });
    refused.value?.close();
    assert.equal(refused.success, false);
    assert.ok(
      refused.errors.some(
        (e) => e.kind === "reference" && e.reason.includes("mount"),
      ),
      JSON.stringify(refused.errors),
    );
  } finally {
    compiler.close();
  }
});

function buildInstrumentPair(markX: number = 0.05): IAutoMoviePart {
  const plate: IAutoMoviePart = block(0.16, 0.02, 0.16, {
    foot: port(0, -0.01, 0, "base"),
    seat: port(0, 0.01, 0, "support"),
  });
  const pin: IAutoMoviePart = block(0.02, 0.04, 0.02, {
    foot: port(0, -0.02, 0, "base"),
    tip: port(0, 0.02, 0, "support"),
  });
  const stand: IAutoMoviePart = A.assemble({
    base: "plate",
    uses: { plate: A.use(plate), pin: A.use(pin) },
    joins: { stem: A.fixed(A.ref("plate", "seat"), A.ref("pin", "foot")) },
    ports: { foot: A.ref("plate", "foot"), axle: A.ref("pin", "tip") },
  });
  const indicator = (face: IAutoMoviePart): IAutoMoviePart =>
    A.assemble({
      base: "stand",
      uses: { stand: A.use(stand), face: A.use(face) },
      joins: {
        turn: A.hinge(A.ref("stand", "axle"), A.ref("face", "hub"), [-120, 120]),
      },
      ports: { base: A.ref("stand", "foot"), mark: A.ref("face", "mark") },
      controls: { turn: { joint: "turn" } },
    });
  const dial: IAutoMoviePart = indicator(
    block(0.12, 0.01, 0.02, {
      hub: port(0, -0.005, 0, "base"),
      mark: port(markX, 0.005, 0, "support"),
    }),
  );
  const panel: IAutoMoviePart = block(0.6, 0.02, 0.24, {
    foot: port(0, -0.01, 0, "base"),
    left: port(-0.15, 0.01, 0, "support"),
    right: port(0.15, 0.01, 0, "support"),
  });
  return A.assemble({
    base: "panel",
    uses: { panel: A.use(panel), left: A.use(dial), right: A.use(dial) },
    joins: {
      l: A.fixed(A.ref("panel", "left"), A.ref("left", "base")),
      r: A.fixed(A.ref("panel", "right"), A.ref("right", "base")),
    },
    controls: { lhs: A.ref("left", "turn"), rhs: A.ref("right", "turn") },
    ports: {
      mount: A.ref("panel", "foot"),
      leftMark: A.ref("left", "mark"),
      rightMark: A.ref("right", "mark"),
    },
  });
}

test("plays both indicator roles through a registered model", (): void => {
  const model: IAutoMoviePartModel = A.model(
    "instrument",
    A.use(buildInstrumentPair(0.05)),
  );
  const custom: IAutoMoviePartModel = A.model(
    "instrument-custom",
    A.use(buildInstrumentPair(0.08)),
  );
  const room = AutoMovieEnvironmentSpace.compose({
    id: "room",
    places: [
      {
        name: "panel",
        frame: port(0, 0, 0).frame,
        use: A.use({ type: "reference", target: "part-model", id: model.id }),
      },
    ],
  });
  const campus = AutoMovieEnvironmentSpace.compose({
    id: "campus",
    places: [],
    children: [
      { name: "westRoom", frame: port(-2, 0, 0).frame, space: room },
      { name: "eastRoom", frame: port(2, 0, 0).frame, space: room },
    ],
  });
  const request = {
    ports: ["leftMark", "rightMark"],
    controls: ["lhs", "rhs"],
  };

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const parts = compiler.parts;
    const rev1: number = requireValue(parts.replace([model, custom]));
    assert.ok(rev1 > 0);

    // Direct pose vs staged replay inside a nested space: left turns 0 -> 90 -> 0 while right stays fixed.
    const direct = requireValue(parts.prepare(model.id, request));
    try {
      const direct90 = requireValue(direct.pose({ lhs: 90 }));
      nearPoint(direct90.ports.leftMark!.xyz, [-0.15, 0.08, -0.05], "direct lhs=90 leftMark");
      nearPoint(direct90.ports.rightMark!.xyz, [0.2, 0.08, 0], "direct lhs=90 rightMark");
    } finally {
      direct.close();
    }

    const operatorPanel: IAutoMovieStagingBody = {
      id: "operatorPanel",
      fixed: true,
      rig: { type: "reference", target: "part-model", id: model.id },
      replaces: { path: ["westRoom", "panel"], iterations: [] },
    };
    const forward = AutoMovieMotionControl.turn({
      id: "forward",
      ramp: 0.1, rampShare: 0.25,
      body: operatorPanel.id,
      control: "lhs",
      from: 0,
      to: 90,
      start: 0,
      duration: 1,
    });
    const back = AutoMovieMotionControl.turn({
      id: "back",
      ramp: 0.1, rampShare: 0.25,
      body: operatorPanel.id,
      control: "lhs",
      from: 90,
      to: 0,
      start: { type: "instant", id: "forward/end" },
      duration: 1,
    });
    const scene: IAutoMoviePartScene = {
      space: campus, bodies: [operatorPanel], bindings: [], attachments: [], statements: [forward, back],
      body: operatorPanel.id, seconds: 2, request,
    };
    const partial = parts.scene({ ...scene, request: { ...request, ports: [...request.ports, "missingPort"] } });
    if (partial.success) partial.value.close();
    assert.ok(!partial.success && partial.motion);
    assert.equal(partial.value, null);
    assert.deepEqual(partial.errors.map(({ kind, value }) => [kind, value]), [["reference", "missingPort"]]);
    const inspectable = requireValue(AutoMovieKinematicsMotionPlaying.prepare({ motion: partial.motion }));
    const panel = partial.motion.bodies.findIndex(({ id }) => id === operatorPanel.id);
    assert.ok(panel >= 0);
    // A missing output port cannot prevent reading the independent pair of
    // hinges in either direction, including both sides of the reversal.
    for (const [second, angle] of [[1.5, 45], [1, 90], [0, 0]] as const) {
      for (const side of ["left", "right"] as const) {
        const state = inspectable.read({ second, side }).bodies[panel];
        assert.ok(state?.type === "present");
        assert.equal(state.values.length, 2);
        assert.ok(nclose(state.values[0]!, angle, 0.001) && nclose(state.values[1]!, 0, 0.001), JSON.stringify(state.values));
      }
    }
    const replay = requireValue(parts.scene(scene));
    try {
      const atPeak = requireValue(replay.sample(1));
      nearPoint(atPeak.ports.leftMark!.xyz, [-0.15, 0.08, -0.05], "scene t=1 leftMark");
      nearPoint(atPeak.ports.rightMark!.xyz, [0.2, 0.08, 0], "scene t=1 rightMark");
      assert.equal(nclose(atPeak.values.lhs!, 90, 1e-4), true, `t=1 lhs=${atPeak.values.lhs}`);
      assert.equal(nclose(atPeak.values.rhs!, 0, 1e-4), true, `t=1 rhs=${atPeak.values.rhs}`);

      const atMidReturn = requireValue(replay.sample(1.5));
      assert.equal(nclose(atMidReturn.values.lhs!, 45, 1e-3), true, `t=1.5 lhs=${atMidReturn.values.lhs}`);
      assert.equal(nclose(atMidReturn.values.rhs!, 0, 1e-4), true, `t=1.5 rhs=${atMidReturn.values.rhs}`);
      nearPoint(atMidReturn.ports.rightMark!.xyz, [0.2, 0.08, 0], "scene t=1.5 rightMark");
    } finally {
      replay.close();
    }

    // Invalid edit reports findings and preserves the previously accepted definition until repaired.
    const broken: IAutoMoviePartModel = A.model(
      model.id,
      A.use(
        A.assemble({
          base: "missingBase",
          uses: {},
          joins: {},
        }),
      ),
    );
    // Registration checks plain data. References are checked when the model is requested.
    const badUpdate = parts.update({ ...broken, root: Object.assign({}, broken.root, { extra: Symbol("invalid") }) });
    assert.equal(badUpdate.success, false);
    assert.deepEqual(
      badUpdate.errors.map(({ domain, kind, path, value }) => [domain, kind, path, value]),
      [["compiler", "unsupported", "$.update[0].root.extra", "Symbol(invalid)"]],
    );
    assert.equal(badUpdate.value, rev1);
    const preserved = parts.prepare(model.id, request);
    try {
      assert.equal(preserved.success, false);
      assert.deepEqual(preserved.errors, badUpdate.errors);
      assert.ok(preserved.value);
      assert.equal(preserved.value.revision, rev1);
      const pose = requireValue(preserved.value.pose({ lhs: 90 }));
      nearPoint(pose.ports.leftMark!.xyz, [-0.15, 0.08, -0.05], "preserved after invalid edit");
      nearPoint(pose.ports.rightMark!.xyz, [0.2, 0.08, 0], "preserved rightMark");
    } finally {
      preserved.value?.close();
    }
    const checkCustom = (): void => {
      const reader = requireValue(parts.prepare(custom.id, request));
      try {
        const pose = requireValue(reader.pose({ lhs: 90 }));
        nearPoint(pose.ports.leftMark!.xyz, [-0.15, 0.08, -0.08], "untouched custom leftMark");
        nearPoint(pose.ports.rightMark!.xyz, [0.23, 0.08, 0], "untouched custom rightMark");
      } finally {
        reader.close();
      }
    };
    checkCustom();
    const brokenRevision = requireValue(parts.update(broken));
    assert.equal(brokenRevision, rev1 + 1);
    const missingBase = parts.prepare(model.id, request);
    missingBase.value?.close();
    assert.equal(missingBase.success, false);
    assert.ok(missingBase.errors.some(({ kind, value }) => kind === "reference" && value === "missingBase"), JSON.stringify(missingBase.errors));
    assert.ok(missingBase.errors.every(({ path }) => path !== "$.update[0].root.extra"));

    // Repaired update with longer pointer updates the registered model without altering the custom sibling.
    const revRepaired: number = requireValue(
      parts.update(A.model(model.id, A.use(buildInstrumentPair(0.07)))),
    );
    assert.equal(revRepaired, brokenRevision + 1);
    const repairedReader = requireValue(parts.prepare(model.id, request));
    try {
      assert.equal(repairedReader.revision, revRepaired);
      const pose = requireValue(repairedReader.pose({ lhs: 90 }));
      nearPoint(pose.ports.leftMark!.xyz, [-0.15, 0.08, -0.07], "repaired leftMark");
      nearPoint(pose.ports.rightMark!.xyz, [0.22, 0.08, 0], "repaired rightMark");
    } finally {
      repairedReader.close();
    }
    checkCustom();
  } finally {
    compiler.close();
  }
});

describe("keeps fixed and released occurrences distinct", () => {
  let session: ReturnType<typeof prepareTyreAttachment>;
  beforeAll(() => {
    session = prepareTyreAttachment();
    return () => session.close();
  });
  test("rejects a missing mount and keeps the tyre until each stated release", () => session.checkSupport());
  test("repeats one seeded release and changes the clock with another seed", () => session.checkClock());
  test("returns the missed seat and the nearest motion of the fixed tyre", () => session.checkBlocked());
  test("preserves the seat and angular velocity through the midpoint release", () => session.checkMidpoint());
});

test.each([7, 19])("replays a tyre release under both gravity directions with seed %i", (seed) => {
  const session = prepareTyreAttachment();
  try {
    session.replay(seed);
  } finally {
    session.close();
  }
});

function prepareTyreAttachment() {
  const buildAxle = (radius: number): IAutoMoviePart => {
    const base = block(0.4, 0.02, 0.4, {
      bearing: port(0, 0.01, 0),
      foot: port(0, -0.01, 0),
    });
    const flange = block(0.1, 0.02, 0.1, {
      pivot: port(0, -0.01, 0),
      face: port(0, 0.01, 0),
    });
    const hub = A.assemble({
      base: "base",
      uses: { base: A.use(base), flange: A.use(flange) },
      joins: { spin: A.hinge(A.ref("base", "bearing"), A.ref("flange", "pivot"), "endless") },
      ports: { mount: A.ref("flange", "face"), base: A.ref("base", "foot") },
      controls: { spin: { joint: "spin" } },
    });
    const wheel = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: radius, inner: 0.02 },
            { y: 0.2, outer: radius, inner: 0.02 },
          ],
        },
        material: "rubber",
        weight: { type: "measured", kg: 2 },
      },
      ports: { seat: port(0, 0, 0), tread: port(0, 0, 0), mark: port(radius, 0.1, 0) },
    });
    return A.assemble({
      base: "hub",
      uses: { hub: A.use(hub), wheel: A.use(wheel, { detail: "low" }) },
      joins: { mount: A.fixed(A.ref("hub", "mount"), A.ref("wheel", "seat")) },
      controls: { spin: A.ref("hub", "spin") },
      ports: { mark: A.ref("wheel", "mark"), base: A.ref("hub", "base") },
      bands: {
        road: {
          at: A.ref("wheel", "tread"),
          axis: A.ref("hub", "spin"),
          coaxialGap: 0,
          coaxialAngle: 0,
          radius,
          interval: [0.02, 0.18],
          material: "rubber",
        },
      },
    });
  };

  const hubOnly = A.model(
    "service-hub",
    A.use(AutoMovieArchetypeWheelModule.hub()),
  );
  const looseTyre = A.model(
    "service-tyre",
    A.use(AutoMovieArchetypeWheelModule.tyre({ radius: 0.3 })),
  );
  // Ten millimetres of radial clearance around the hub's 20 mm pilot.
  const clearTyre = A.model(
    "clear-tyre",
    A.use(AutoMovieArchetypeWheelModule.tyre({ radius: 0.3, boreRadius: 0.03 })),
  );
  const axleModel = A.model("bench-axle", A.use(buildAxle(0.3)));

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const parts = compiler.parts;
    requireValue(parts.replace([axleModel, hubOnly, looseTyre, clearTyre]));

    // Hub + sibling wheel rotates via one `spin` coordinate while base frame stays unchanged.
    const axleReader = requireValue(
      parts.prepare("bench-axle", { ports: ["base", "mark"], controls: ["spin"] }),
    );
    try {
      const posed = requireValue(axleReader.pose({ spin: 90 }));
      nearPoint(posed.ports.base!.xyz, [0, -0.01, 0], "axle base fixed");
      nearPoint(posed.ports.mark!.xyz, [0, 0.13, -0.3], "axle mark at spin=90");
    } finally {
      axleReader.close();
    }

    // Changing radius updates affected occurrence geometry & mark position.
    requireValue(parts.update(A.model("bench-axle", A.use(buildAxle(0.4)))));
    const widerReader = requireValue(
      parts.prepare("bench-axle", { ports: ["mark"], controls: ["spin"] }),
    );
    try {
      const posed = requireValue(widerReader.pose({ spin: 90 }));
      nearPoint(posed.ports.mark!.xyz, [0, 0.13, -0.4], "updated radius mark at spin=90");
    } finally {
      widerReader.close();
    }

    // The tyre follows the rotating hub until the midpoint of the turn.
    const bay = AutoMovieEnvironmentSpace.compose({ id: "bay", places: [] });
    const hubBody: IAutoMovieStagingBody = {
      id: "hubBody",
      fixed: true,
      rig: { type: "reference", target: "part-model", id: "service-hub" },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    };
    const tyreBody: IAutoMovieStagingBody = {
      id: "tyreBody",
      fixed: false,
      rig: { type: "reference", target: "part-model", id: "service-tyre" },
      start: { in: { type: "world" }, place: { position: { x: 0, y: 0.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    };
    const request = (supportPort: string, level: number, open: boolean, seed?: number, locked = false, gravity = -9.81, clear = false): IAutoMoviePartScene => ({
      space: bay, gravity: { x: 0, y: gravity, z: 0 },
      bodies: [hubBody, locked ? { ...tyreBody, fixed: true } : clear
        ? { ...tyreBody, rig: { type: "reference", target: "part-model", id: "clear-tyre" } }
        : tyreBody],
      bindings: [],
      attachments: [AutoMovieMotionControl.attach({
        location: here(),
        from: { type: "instant", id: "cue/variable/begin" },
        to: open ? null : { type: "instant", id: "cue/variable/end" },
        support: { body: "hubBody", port: supportPort },
        base: { body: "tyreBody", port: "seat" },
      })],
      statements: [{
        type: "group",
        id: "cue",
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          AutoMovieMotionControl.turn({
            id: "variable", body: "hubBody", control: "spin", from: 0, to: 90, start: 0,
            duration: seed === undefined
              ? { type: "table", by: "pace", rows: [{ at: 0, value: 1 }, { at: 1, value: 1.5 }] }
              : { type: "drawn", law: "even", mean: 1.25, deviation: 0.25, per: "body", key: "duration" },
            ramp: 0.1, rampShare: 0.25,
          }),
          AutoMovieMotionControl.turn({
            id: "outside", body: "hubBody", control: "spin", from: 90, to: 180,
            start: 1.6, duration: 0.4, ramp: 0.1, rampShare: 0.25,
          }),
          AutoMovieMotionVariation.manner({
            id: "pace", body: "hubBody", of: ["variable"],
            during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
            ...(seed === undefined ? { values: [{ name: "pace", value: level }] } : { seed }),
          }),
        ],
      }],
      body: "hubBody",
      seconds: 2,
      request: { ports: ["mount"], controls: ["spin"] },
    });
    const scene = (...args: Parameters<typeof request>) => parts.scene(request(...args));
    // The same hub turns again outside the manner. Check all three stations
    // under both pace levels and every seeded release.
    const outside = (play: NonNullable<ReturnType<typeof scene>["value"]>) => {
      for (const [second, angle] of [[1.6, 90], [1.8, 135], [2, 180]] as const) {
        const observed = requireValue(play.sample(second)).values.spin!;
        assert.ok(nclose(observed, angle, 1e-2), `outside at ${second}: ${observed} versus ${angle}`);
      }
    };
    const flights: { end: number; y: number; speed: number; gravity: number }[] = [];
    const notices = new Set<string>();
    const release = (seed: number, gravity = -9.81, clear = false, models = parts) => {
      const trial = models.scene(request("mount", 0, false, seed, false, gravity, clear));
      for (const { kind, reason } of trial.warnings ?? []) notices.add(kind + " " + reason);
      const reader = requireValue(trial);
      try {
        // The first 0.1 s at half the cruise speed on average accounts
        // for 0.05 s of travel. The two ramps together cost 0.1 s.
        const speed = requireValue(reader.sample(0.5)).values.spin! / (0.5 - 0.05);
        const end = 90 / speed + 0.1;
        const final = requireValue(reader.world("tyreBody", 2, "left"));
        assert.equal(final.support, undefined);
        flights.push({ end, gravity, y: final.frame.xyz[1], speed: final.metresPerSecond[1] });
        assert.ok(end >= 1 && end <= 1.5, JSON.stringify(final));
        const before = requireValue(reader.world("tyreBody", end - 1e-6));
        const after = requireValue(reader.world("tyreBody", end + 1e-6));
        assert.equal(before.support, "hubBody");
        assert.equal(after.support, undefined);
        assert.ok(nclose(requireValue(reader.sample(end / 2)).values.spin!, 45, 1e-2));
        outside(reader);
        assert.ok(nclose(requireValue(reader.sample(end)).values.spin!, 90, 1e-2));
        return { end, before, after, final };
      } finally {
        reader.close();
      }
    };
    const checkFlights = () => {
      for (const { end, y, speed, gravity } of flights) {
        // The released tyre rests on the flange under downward gravity. Under
        // upward gravity its bore clears the pilot and the tyre departs from rest.
        const elapsed = 2 - end;
        const acceleration = gravity > 0 ? gravity : 0;
        assert.ok(Math.abs(y - (0.03 + acceleration * elapsed * elapsed / 2)) <= 0.001, JSON.stringify({ flights, notices: [...notices] }));
        assert.ok(Math.abs(speed - acceleration * elapsed) <= 0.001, JSON.stringify(flights));
      }
    };
    const replay = (seedToReplay: number): void => {
      const expected = release(seedToReplay);
      const fresh = new AutoMovieCompiler();
      try {
        requireValue(fresh.parts.replace([hubOnly, looseTyre, clearTyre]));
        assert.deepEqual(release(seedToReplay, -9.81, false, fresh.parts), expected);
        for (const gravity of [-9.81, 9.81]) {
          const flight = release(seedToReplay, gravity, true);
          assert.equal(flight.end, expected.end);
          assert.deepEqual(release(seedToReplay, gravity, true, fresh.parts), flight);
        }
        checkFlights();
      } finally {
        fresh.close();
      }
    };
    const checkSupport = (): void => {
      const bad = scene("missingMount", 0, true);
      if (bad.success) bad.value.close();
      assert.ok(!bad.success && bad.errors.some(({ kind, reason }) => kind === "reference" && reason.includes("missingMount")), JSON.stringify(bad));
      assert.equal(bad.value, null);
      assert.ok(!Object.hasOwn(bad, "motion"));
      for (const [level, end, open] of [[0, 1, false], [1, 1.5, false], [1, 1.5, true]] as const) {
        const reader = requireValue(scene("mount", level, open));
        try {
          assert.equal(requireValue(reader.world("tyreBody", end, "left")).support, "hubBody");
          assert.equal(requireValue(reader.world("tyreBody", end, "right")).support, open ? "hubBody" : undefined);
          assert.equal(requireValue(reader.world("tyreBody", 2, "left")).support, open ? "hubBody" : undefined);
          assert.ok(nclose(requireValue(reader.sample(end / 2)).values.spin!, 45, 1e-2));
          outside(reader);
        } finally {
          reader.close();
        }
      }
      for (const tyre of [looseTyre, clearTyre]) {
        const masses = requireValue(compiler.model.product(tyre, { type: "masses" }));
        assert.ok(nclose(Object.values(masses).reduce((sum, part) => sum + part, 0), 2, 1e-12));
        assert.deepEqual(requireValue(compiler.model.product(tyre, { type: "unweighed" })), []);
      }
    };
    const checkClock = (): void => {
      const early = release(7);
      assert.deepEqual(release(7), early);
      const other = release(19);
      assert.ok(Math.abs(other.end - early.end) > 2e-6);
      checkFlights();
    };
    const checkBlocked = (): void => {
      const rigid = request("mount", 0, false, undefined, true);
      const locked = parts.scene(rigid);
      const blocked = locked.success ? requireValue(locked.value.world("tyreBody", 0.5)) : undefined;
      if (locked.success) locked.value.close();
      assert.ok(!locked.success && locked.errors.some(({ kind, reason }) =>
        kind === "missed" && reason.includes("attachment")), JSON.stringify({
          blocked, flights, notices: [...notices], faults: locked.success
            ? locked.warnings?.filter(({ kind }) => kind !== "unsupported").map(({ reason }) => reason)
            : locked.errors.map(({ kind, reason }) => ({ kind, reason })),
        }));
      assert.equal(locked.value, null);
      // Inspect the motion that failed in this scene. Recreating the attachment
      // as a separate relation would test a different request.
      const nearest = locked.motion;
      assert.ok(nearest, "the same failure carries the compiled motion");
      const index = nearest.relations.findIndex(({ statement }) => locked.errors.some(
        (error) => error.kind === "missed" && error.reason.includes(statement.path.join("/")),
      ));
      const relation = nearest.relations[index];
      assert.ok(relation, JSON.stringify(locked.errors));
      const source = rigid.attachments[0]!.location;
      assert.ok(source);
      assert.ok(locked.errors.some((error) => error.kind === "missed" && error.domain === "compiler" &&
        error.reason.includes(relation.statement.path.join("/")) &&
        error.sources.some(({ file, line, column }) => file === source.file && line === source.line && column === source.column)), JSON.stringify(locked.errors));
      const reader = requireValue(AutoMovieKinematicsMotionPlaying.prepare({ motion: nearest }));
      for (const [second, side] of [[0, "right"], [0.5, "right"], [1, "left"]] as const) {
        const sample = reader.read({ second, side });
        assert.ok(Array.from(sample.relations).includes(index));
        const support = AutoMovieKinematicsStagedSampling.sidePlace(nearest, sample, relation.a);
        const base = AutoMovieKinematicsStagedSampling.sidePlace(nearest, sample, relation.b);
        assert.ok(support && base);
        assert.ok(nclose(support.y, 0.03, 0.001));
        assert.ok(nclose(base.y - support.y, 0.02, 0.001));
      }
      assert.ok(!Array.from(reader.read({ second: 1, side: "right" }).relations).includes(index));
    };
    const checkMidpoint = (): void => {
      const spin = AutoMovieMotionControl.turn({
        id: "spinHub",
        body: "hubBody",
        control: "spin",
        from: 0,
        to: 90,
        start: 0,
        duration: 2,
      });
      const play = requireValue(
        parts.scene({
          space: bay,
          bodies: [hubBody, tyreBody],
          bindings: [],
          attachments: [
            AutoMovieMotionControl.attach({
              from: { type: "instant", id: "spinHub/begin" },
              to: { type: "between", from: { type: "instant", id: "spinHub/begin" }, to: { type: "instant", id: "spinHub/end" }, share: 0.5 },
              support: { body: "hubBody", port: "mount" },
              base: { body: "tyreBody", port: "seat" },
            }),
          ],
          statements: [spin],
          body: "hubBody",
          seconds: 2,
          request: { ports: ["mount"], controls: ["spin"] },
        }),
      );
      try {
        const attached = requireValue(play.world("tyreBody", 0.5));
        const before = requireValue(play.world("tyreBody", 1, "left"));
        const after = requireValue(play.world("tyreBody", 1, "right"));
        const released = requireValue(play.world("tyreBody", 1.5));
        assert.equal(attached.support, "hubBody", "tyre attached to hub at t=0.5");
        assert.equal(before.support, "hubBody");
        assert.equal(after.support, undefined);
        assert.equal(released.support, undefined, "tyre released at t=1.5");
        for (const [sample, degrees] of [[attached, 22.5], [before, 45], [after, 45]] as const) {
          const [x, y, z] = sample.frame.xyz;
          assert.ok(AutoMovieGeometryMath.hypot(x, y - 0.03, z) <= 0.001, JSON.stringify(sample));
          const half = degrees * Math.PI / 360;
          const [qx, qy, qz, qw] = sample.frame.xyzw;
          // The 0.3 m tyre keeps the tighter 1 mm seat constraint above.
          assert.ok(AutoMovieGeometryTolerance.withinPosition({ x, y, z }, { x: 0, y: 0.03, z: 0 }, 0.3));
          assert.ok(AutoMovieGeometryTolerance.withinRotation(
            { x: qx, y: qy, z: qz, w: qw },
            { x: 0, y: AutoMovieGeometryMath.sin(half), z: 0, w: AutoMovieGeometryMath.cos(half) },
          ), JSON.stringify(sample));
          assert.ok(Math.abs(sample.radiansPerSecond[1] - Math.PI / 4) <= 0.001, JSON.stringify(sample));
        }
        const hubMid = requireValue(play.sample(0.5));
        const hubLate = requireValue(play.sample(1.5));
        assert.equal(nclose(hubMid.values.spin!, 22.5, 1e-2), true, `hub spin t=0.5: ${hubMid.values.spin}`);
        assert.equal(nclose(hubLate.values.spin!, 67.5, 1e-2), true, `hub spin t=1.5: ${hubLate.values.spin}`);
      } finally {
        play.close();
      }
    };
    return { checkSupport, checkClock, checkBlocked, checkMidpoint, replay, close: () => compiler.close() };
  } catch (error) {
    compiler.close();
    throw error;
  }
}

test("uses the same fitting in independent installations", (): void => {
  const sharedMixer = AutoMovieArchetypeMixer.compose();
  const compactDeck = AutoMovieArchetypeMixer.deck({ width: 0.6, mixer: sharedMixer });
  const wideDeck = AutoMovieArchetypeMixer.deck({ width: 0.9, mixer: sharedMixer });
  const twoDecks = A.model(
    "two-decks",
    A.use(
      A.assemble({
        base: "counter",
        uses: {
          counter: A.use(
            block(2.0, 0.04, 0.6, {
              west: port(-0.5, 0.02, 0, "support"),
              east: port(0.5, 0.02, 0, "support"),
            }),
          ),
          west: A.use(compactDeck),
          east: A.use(wideDeck),
        },
        joins: {
          w: A.fixed(A.ref("counter", "west"), A.ref("west", "base")),
          e: A.fixed(A.ref("counter", "east"), A.ref("east", "base")),
        },
        ports: {
          westMouth: A.ref("west", "mouth"),
          eastMouth: A.ref("east", "mouth"),
        },
        controls: {
          westTap: A.ref("west", "tap"),
          eastTap: A.ref("east", "tap"),
        },
      }),
    ),
  );

  // Same wheel tyre definition in a paired axle and as a standalone staged body.
  const sharedTyre = AutoMovieArchetypeWheelModule.tyre({ radius: 0.3 });
  const leftWheel = AutoMovieArchetypeWheelModule.compose({ wheel: sharedTyre });
  const rightWheel = AutoMovieArchetypeWheelModule.compose({ wheel: sharedTyre });
  const cartAxle = A.model(
    "cart-axle",
    A.use(AutoMovieArchetypeWheelModule.pairedAxle({ left: leftWheel, right: rightWheel })),
  );
  const standaloneWheel = A.model("spare-wheel", A.use(sharedTyre));

  // Same door part installed in two independent room occurrences.
  const sharedDoor = A.model(
    "shared-door",
    A.use(AutoMovieArchetypeDoor.part({ kind: "hinged", hinge: "right", hardware: "plate" }), { seed: 7 }),
  );
  const singleRoom = AutoMovieEnvironmentSpace.compose({
    id: "unit-room",
    places: [
      {
        name: "entry",
        frame: port(0, 0, 0).frame,
        use: A.use({ type: "reference", target: "part-model", id: sharedDoor.id }),
      },
    ],
  });
  const hall = AutoMovieEnvironmentSpace.compose({
    id: "hall",
    places: [],
    children: [
      { name: "west", frame: port(-3, 0, 0).frame, space: singleRoom },
      { name: "east", frame: port(3, 0, 0).frame, space: singleRoom },
    ],
  });

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const parts = compiler.parts;
    requireValue(parts.replace([twoDecks, cartAxle, standaloneWheel, sharedDoor]));

    // Turning westTap leaves eastTap at rest and keeps both fixed spout mouths immobile.
    const deckReader = requireValue(
      parts.prepare("two-decks", {
        ports: ["westMouth", "eastMouth"],
        controls: ["westTap", "eastTap"],
      }),
    );
    try {
      const rest = requireValue(deckReader.pose({}));
      const turned = requireValue(deckReader.pose({ westTap: 30 }));
      assert.equal(nclose(turned.values.westTap!, 30, 1e-4), true);
      assert.equal(nclose(turned.values.eastTap!, 0, 1e-4), true);
      nearPoint(turned.ports.westMouth!.xyz, rest.ports.westMouth!.xyz, "west spout mouth fixed");
      nearPoint(turned.ports.eastMouth!.xyz, rest.ports.eastMouth!.xyz, "east spout mouth fixed");
    } finally {
      deckReader.close();
    }

    // Cart axle keeps leftSpin and rightSpin independent while spare wheel compiles separately.
    const axleReader = requireValue(
      parts.prepare("cart-axle", {
        ports: [],
        controls: ["leftSpin", "rightSpin"],
      }),
    );
    const spareProps = requireValue(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "spare-wheel" },
        { type: "properties" },
      ),
    );
    try {
      const spun = requireValue(axleReader.pose({ leftSpin: 45 }));
      assert.equal(nclose(spun.values.leftSpin!, 45, 1e-4), true);
      assert.equal(nclose(spun.values.rightSpin!, 0, 1e-4), true);
      assert.ok(spareProps !== null && nclose(spareProps.mass, 2, 1e-6));
    } finally {
      axleReader.close();
    }

    // Opening the west door occurrence leaves the east door occurrence closed in the same scene.
    const westDoor: IAutoMovieStagingBody = {
      id: "westDoor",
      fixed: true,
      rig: { type: "reference", target: "part-model", id: sharedDoor.id },
      replaces: { path: ["west", "entry"], iterations: [] },
    };
    const eastDoor: IAutoMovieStagingBody = {
      id: "eastDoor",
      fixed: true,
      rig: { type: "reference", target: "part-model", id: sharedDoor.id },
      replaces: { path: ["east", "entry"], iterations: [] },
    };
    const openWest = AutoMovieMotionControl.turn({
      id: "openWest",
      body: "westDoor",
      control: "hinge",
      from: 0,
      to: 60,
      start: 0,
      duration: 1,
    });
    const westPlay = requireValue(
      parts.scene({
        space: hall,
        bodies: [westDoor, eastDoor],
        bindings: [],
        attachments: [],
        statements: [openWest],
        body: "westDoor",
        seconds: 1,
        request: { ports: ["base"], controls: ["hinge"] },
      }),
    );
    const eastPlay = requireValue(
      parts.scene({
        space: hall,
        bodies: [westDoor, eastDoor],
        bindings: [],
        attachments: [],
        statements: [openWest],
        body: "eastDoor",
        seconds: 1,
        request: { ports: ["base"], controls: ["hinge"] },
      }),
    );
    try {
      assert.equal(nclose(requireValue(westPlay.sample(1)).values.hinge!, 60, 1e-2), true, "west door opens to 60 deg");
      assert.equal(nclose(requireValue(eastPlay.sample(1)).values.hinge!, 0, 1e-2), true, "east door stays closed");
    } finally {
      westPlay.close();
      eastPlay.close();
    }
  } finally {
    compiler.close();
  }
});
