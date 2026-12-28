import { AutoMovieArchetypePart as A } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieError,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieMotionControl } from "../../../index";
import assert from "node:assert/strict";
import { test } from "vitest";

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
): IAutoMoviePartPort {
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
