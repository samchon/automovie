import { AutoMovieArchetypePart } from "@automovie/archetypes";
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
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionControl } from "../../../index";
import { playActs } from "../../../internal/test/staging/playActs";
import { placeModel } from "../../../internal/test/staging/placeModel";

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
  return AutoMovieArchetypePart.leaf({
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

test("keeps x and literal x#contact distinct across a replacement and undo", () => {
  const site = (x: number) => ({
    frame: port(x, 0.01, 0).frame,
    surface: { type: "round" as const, radius: 0.01 },
  });
  const compiler = new AutoMovieCompiler();
  try {
    for (const x of [0.04, 0.08, 0.04]) {
      const declaration = AutoMovieArchetypePart.model("panel", AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: { shape: { type: "box", width: 0.2, height: 0.02, depth: 0.1 }, weight: { type: "measured", kg: 1 } },
          ports: { base: port(0, 0, 0, "base") },
          sites: { x: site(-0.04), "x#contact": site(x) },
        }),
      ));
      const placed = placeModel({ declaration, at: { x: 1, y: 0, z: 0 }, fixed: true, compiler });
      const played = playActs({ compiler, seconds: 1, bodies: [placed.body], declarations: [declaration], statements: [] });
      for (const [id, offset] of [["x", -0.04], ["x#contact", x], ["x", -0.04]] as const) {
        const point = played.frame("panel", id, 0.5).position;
        nearPoint([point.x, point.y, point.z], [1 + offset, 0.01, 0], id);
      }
    }
  } finally {
    compiler.close();
  }
});

test("binds a user supplied face twice", (): void => {
  const plate: IAutoMoviePart = block(0.16, 0.02, 0.16, {
    foot: port(0, -0.01, 0, "base"),
    seat: port(0, 0.01, 0, "support"),
  });
  const pin: IAutoMoviePart = block(0.02, 0.04, 0.02, {
    foot: port(0, -0.02, 0, "base"),
    tip: port(0, 0.02, 0, "support"),
  });
  const stand: IAutoMoviePart = AutoMovieArchetypePart.assemble({
    base: "plate",
    uses: { plate: AutoMovieArchetypePart.use(plate), pin: AutoMovieArchetypePart.use(pin) },
    joins: { stem: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("plate", "seat"), AutoMovieArchetypePart.ref("pin", "foot")) },
    ports: { foot: AutoMovieArchetypePart.ref("plate", "foot"), axle: AutoMovieArchetypePart.ref("pin", "tip") },
  });
  const indicator = (face: IAutoMoviePart): IAutoMoviePart =>
    AutoMovieArchetypePart.assemble({
      base: "stand",
      uses: { stand: AutoMovieArchetypePart.use(stand), face: AutoMovieArchetypePart.use(face) },
      joins: {
        turn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("stand", "axle"), AutoMovieArchetypePart.ref("face", "hub"), [-120, 120]),
      },
      ports: { base: AutoMovieArchetypePart.ref("stand", "foot"), mark: AutoMovieArchetypePart.ref("face", "mark") },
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
  const pair: IAutoMoviePart = AutoMovieArchetypePart.assemble({
    base: "panel",
    uses: { panel: AutoMovieArchetypePart.use(panel), left: AutoMovieArchetypePart.use(dial), right: AutoMovieArchetypePart.use(dial) },
    joins: {
      l: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", "left"), AutoMovieArchetypePart.ref("left", "base")),
      r: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", "right"), AutoMovieArchetypePart.ref("right", "base")),
    },
    controls: { lhs: AutoMovieArchetypePart.ref("left", "turn"), rhs: AutoMovieArchetypePart.ref("right", "turn") },
    ports: { leftMark: AutoMovieArchetypePart.ref("left", "mark"), rightMark: AutoMovieArchetypePart.ref("right", "mark") },
  });
  const model: IAutoMoviePartModel = AutoMovieArchetypePart.model("instrument", AutoMovieArchetypePart.use(pair));

  // Third-party face exposing `hub` and a longer pointer `mark` at x = 0.08 m.
  const customFace: IAutoMoviePart = block(0.18, 0.01, 0.02, {
    hub: port(0, -0.005, 0, "base"),
    mark: port(0.08, 0.005, 0, "support"),
  });
  const customDial: IAutoMoviePart = indicator(customFace);
  const mountablePair: IAutoMoviePart = AutoMovieArchetypePart.assemble({
    base: "panel",
    uses: {
      panel: AutoMovieArchetypePart.use(panel),
      left: AutoMovieArchetypePart.use(customDial),
      right: AutoMovieArchetypePart.use(customDial),
    },
    joins: {
      l: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", "left"), AutoMovieArchetypePart.ref("left", "base")),
      r: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", "right"), AutoMovieArchetypePart.ref("right", "base")),
    },
    controls: { lhs: AutoMovieArchetypePart.ref("left", "turn"), rhs: AutoMovieArchetypePart.ref("right", "turn") },
    ports: {
      mount: AutoMovieArchetypePart.ref("panel", "foot"),
      leftMark: AutoMovieArchetypePart.ref("left", "mark"),
      rightMark: AutoMovieArchetypePart.ref("right", "mark"),
    },
  });
  const rackBase: IAutoMoviePart = block(1.4, 0.02, 0.3, {
    lower: port(-0.35, 0.01, 0, "support"),
    upper: port(0.35, 0.01, 0, "support"),
  });
  const nestedRack: IAutoMoviePartModel = AutoMovieArchetypePart.model(
    "nested-rack",
    AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.assemble({
        base: "rack",
        uses: {
          rack: AutoMovieArchetypePart.use(rackBase),
          west: AutoMovieArchetypePart.use(mountablePair),
          east: AutoMovieArchetypePart.use(mountablePair),
        },
        joins: {
          w: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rack", "lower"), AutoMovieArchetypePart.ref("west", "mount")),
          e: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rack", "upper"), AutoMovieArchetypePart.ref("east", "mount")),
        },
        controls: {
          westLhs: AutoMovieArchetypePart.ref("west", "lhs"),
          eastLhs: AutoMovieArchetypePart.ref("east", "lhs"),
        },
        ports: {
          westLeftMark: AutoMovieArchetypePart.ref("west", "leftMark"),
          westRightMark: AutoMovieArchetypePart.ref("west", "rightMark"),
          eastLeftMark: AutoMovieArchetypePart.ref("east", "leftMark"),
        },
      }),
    ),
  );

  // Attempting to mount `pair` (which forwards no incoming port) must report a scoped finding.
  const missingInwardPort: IAutoMoviePartModel = AutoMovieArchetypePart.model(
    "missing-inward",
    AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.assemble({
        base: "rack",
        uses: { rack: AutoMovieArchetypePart.use(rackBase), child: AutoMovieArchetypePart.use(pair) },
        joins: {
          mount: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rack", "lower"), AutoMovieArchetypePart.ref("child", "mount")),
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
  const stand: IAutoMoviePart = AutoMovieArchetypePart.assemble({
    base: "plate",
    uses: { plate: AutoMovieArchetypePart.use(plate), pin: AutoMovieArchetypePart.use(pin) },
    joins: { stem: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("plate", "seat"), AutoMovieArchetypePart.ref("pin", "foot")) },
    ports: { foot: AutoMovieArchetypePart.ref("plate", "foot"), axle: AutoMovieArchetypePart.ref("pin", "tip") },
  });
  const indicator = (face: IAutoMoviePart): IAutoMoviePart =>
    AutoMovieArchetypePart.assemble({
      base: "stand",
      uses: { stand: AutoMovieArchetypePart.use(stand), face: AutoMovieArchetypePart.use(face) },
      joins: {
        turn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("stand", "axle"), AutoMovieArchetypePart.ref("face", "hub"), [-120, 120]),
      },
      ports: { base: AutoMovieArchetypePart.ref("stand", "foot"), mark: AutoMovieArchetypePart.ref("face", "mark") },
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
  return AutoMovieArchetypePart.assemble({
    base: "panel",
    uses: { panel: AutoMovieArchetypePart.use(panel), left: AutoMovieArchetypePart.use(dial), right: AutoMovieArchetypePart.use(dial) },
    joins: {
      l: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", "left"), AutoMovieArchetypePart.ref("left", "base")),
      r: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("panel", "right"), AutoMovieArchetypePart.ref("right", "base")),
    },
    controls: { lhs: AutoMovieArchetypePart.ref("left", "turn"), rhs: AutoMovieArchetypePart.ref("right", "turn") },
    ports: {
      mount: AutoMovieArchetypePart.ref("panel", "foot"),
      leftMark: AutoMovieArchetypePart.ref("left", "mark"),
      rightMark: AutoMovieArchetypePart.ref("right", "mark"),
    },
  });
}

test("plays both indicator roles through a registered model", (): void => {
  const model: IAutoMoviePartModel = AutoMovieArchetypePart.model(
    "instrument",
    AutoMovieArchetypePart.use(buildInstrumentPair(0.05)),
  );
  const custom: IAutoMoviePartModel = AutoMovieArchetypePart.model(
    "instrument-custom",
    AutoMovieArchetypePart.use(buildInstrumentPair(0.08)),
  );
  const room = AutoMovieEnvironmentSpace.compose({
    id: "room",
    places: [
      {
        name: "panel",
        frame: port(0, 0, 0).frame,
        use: AutoMovieArchetypePart.use({ type: "reference", target: "part-model", id: model.id }),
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
    const broken: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      model.id,
      AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.assemble({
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
      parts.update(AutoMovieArchetypePart.model(model.id, AutoMovieArchetypePart.use(buildInstrumentPair(0.07)))),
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
