import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMoviePart,
  IAutoMoviePartLeaf,
  IAutoMoviePartReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeSpace } from "../../../environments/AutoMovieArchetypeSpace";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelModule as W } from "./AutoMovieArchetypeWheelModule";

type Point = readonly [number, number, number];

const FIT: W.IRadialFit = { spec: "iso-hub-40", clearance: [0, 0.0005] };
const ROAD: W.IBandSpec = {
  radius: 0.3,
  interval: [0.02, 0.18],
  material: "rubber",
};

const tyre = (
  boreRadius: number,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf =>
  W.tyre({
    radius: 0.3,
    width: 0.2,
    boreRadius,
    fit: FIT,
    ...(drawing === undefined ? {} : { drawing }),
  });

const roadWheel = (wheel: IAutoMoviePart = tyre(0.0202)): IAutoMoviePart =>
  W.compose({
    hub: W.hub({ pilotRadius: 0.02, fit: FIT }),
    wheel,
    band: ROAD,
  });

/** Registers one part and reads its poses. */
const reading = (
  part: IAutoMoviePart,
  ports: readonly string[],
  controls: readonly string[],
  read: (reader: IAutoMoviePartReader) => void,
): void => {
  const compiler = new AutoMovieCompiler();
  try {
    requireArchetypeFixture(compiler.parts.replace([A.model("thing", A.use(part))]));
    const reader = requireArchetypeFixture(
      compiler.parts.prepare("thing", { ports, controls }),
    );
    try {
      read(reader);
    } finally {
      reader.close();
    }
  } finally {
    compiler.close();
  }
};

const place = (
  reader: IAutoMoviePartReader,
  port: string,
  state: Readonly<Record<string, number>>,
): Point => requireArchetypeFixture(reader.pose(state)).ports[port]!.xyz;

const expectAt = (actual: Point, expected: Point, eps: number = 1e-6): void =>
  expected.forEach((value: number, axis: number): void =>
    assert.ok(
      nclose(actual[axis]!, value, eps),
      `axis ${axis}: ${actual[axis]} is not ${value}`,
    ),
  );

test("carries the road wheel with its mounting flange", (): void => {
  // The flange face stands 0.03 m over the carrier centre, the mark 0.1 m further.
  reading(roadWheel(), ["mark"], ["spin"], (reader): void => {
    expectAt(place(reader, "mark", { spin: 0 }), [0.3, 0.13, 0]);
    expectAt(place(reader, "mark", { spin: 90 }), [0, 0.13, -0.3]);
    expectAt(place(reader, "mark", { spin: 450 }), [0, 0.13, -0.3]);
  });
});

test("refuses a bore that bites into the pilot or stands loose on it", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    // The pilot of 20 mm accepts a gap of 0 to 0.5 mm.
    requireArchetypeFixture(
      compiler.parts.replace([
        A.model("tight", A.use(roadWheel(tyre(0.0199)))),
        A.model("matched", A.use(roadWheel(tyre(0.0204)))),
        A.model("loose", A.use(roadWheel(tyre(0.0206)))),
      ]),
    );
    const request = { ports: ["mark"], controls: ["spin"] };
    for (const id of ["tight", "loose"]) {
      const refused = compiler.parts.prepare(id, request);
      assert.ok(!refused.success);
      assert.equal(refused.errors[0]?.kind, "range");
    }
    requireArchetypeFixture(compiler.parts.prepare("matched", request)).close();
  } finally {
    compiler.close();
  }
});

test("moves a detailed wheel as the plain one", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    const wheel: IAutoMoviePart = tyre(0.0202, {
      type: "revolve",
      profile: [
        { x: 0.25, y: 0 },
        { x: 0.3, y: 0.1 },
        { x: 0.25, y: 0.2 },
      ],
    });
    requireArchetypeFixture(
      compiler.parts.replace([
        A.model("low", A.use(roadWheel(wheel), { detail: "low" })),
        A.model("high", A.use(roadWheel(wheel), { detail: "high" })),
      ]),
    );
    const [low, high] = ["low", "high"].map((id: string): Point => {
      const reader = requireArchetypeFixture(
        compiler.parts.prepare(id, { ports: ["mark"], controls: ["spin"] }),
      );
      try {
        return place(reader, "mark", { spin: 37 });
      } finally {
        reader.close();
      }
    });
    assert.deepEqual(high, low);
    assert.notDeepEqual(
      requireArchetypeFixture(compiler.parts.appearance("high")).parts,
      requireArchetypeFixture(compiler.parts.appearance("low")).parts,
    );
  } finally {
    compiler.close();
  }
});

test("rolls each wheel of a paired axle on its own", (): void => {
  const pair = W.pairedAxle({ left: roadWheel(), right: roadWheel() });
  reading(
    pair,
    ["leftMark", "rightMark"],
    ["leftSpin", "rightSpin"],
    (reader): void => {
      // The mounts stand 0.5 m out, and each mark 0.14 m further along its level axle.
      // The marks start under the left axle and over the right one, 0.3 m from it.
      expectAt(place(reader, "leftMark", {}), [0.64, -0.3, 0]);
      expectAt(place(reader, "rightMark", {}), [-0.64, 0.3, 0]);
      // Rolling toward +Z carries the lowest point of the left wheel back to -Z.
      expectAt(place(reader, "leftMark", { leftSpin: 90 }), [0.64, 0, -0.3]);
      expectAt(place(reader, "rightMark", { leftSpin: 90 }), [-0.64, 0.3, 0]);
      // The right wheel rolls the same way with a negative turn: its highest point comes to +Z.
      expectAt(place(reader, "rightMark", { rightSpin: -90 }), [-0.64, 0, 0.3]);
    },
  );
});

test("steers the two wheels of an axle by different angles", (): void => {
  const pair = W.pairedAxle({
    left: roadWheel(),
    right: roadWheel(),
    steerRange: [-35, 35],
  });
  reading(
    pair,
    ["leftMark", "rightMark"],
    ["leftSteer", "rightSteer"],
    (reader): void => {
      // The upright kingpin swings an arm of 0.14 m and keeps the height of the mark.
      const swung = (degrees: number): Point => {
        const angle = (degrees * Math.PI) / 180;
        return [0.5 + 0.14 * Math.cos(angle), -0.3, -0.14 * Math.sin(angle)];
      };
      const state = { leftSteer: 30, rightSteer: 0 };
      expectAt(place(reader, "leftMark", state), swung(30));
      expectAt(place(reader, "rightMark", state), [-0.64, 0.3, 0]);
      for (const limit of [-35, 35])
        expectAt(place(reader, "leftMark", { leftSteer: limit }), swung(limit));
      assert.equal(reader.pose({ leftSteer: 36 }).success, false);
      assert.equal(reader.pose({ rightSteer: -36 }).success, false);
    },
  );
});

test("turns a mounted helm between its stops without a ground tread", (): void => {
  const helm = W.helm({
    wheel: W.spokedRing({ spokes: 6 }),
    range: [-360, 360],
  });
  reading(helm, ["mark"], ["steer"], (reader): void => {
    // The rim of 0.35 m stands upright, half its thickness ahead of the 0.9 m column.
    expectAt(place(reader, "mark", { steer: 0 }), [0.35, 0.9, 0.02]);
    expectAt(place(reader, "mark", { steer: 90 }), [0, 1.25, 0.02]);
    for (const limit of [-360, 360])
      expectAt(place(reader, "mark", { steer: limit }), [0.35, 0.9, 0.02]);
    assert.equal(reader.pose({ steer: 361 }).success, false);
  });
  assert.equal(helm.bands, undefined);
});

test("swivels and rolls a caster until its brake holds both", (): void => {
  reading(
    W.caster({ braked: true }),
    ["mark"],
    ["swivel", "roll", "brake"],
    (reader): void => {
      // The axle trails 0.03 m behind and 0.085 m under the plate centre, the tread 0.06 m around it.
      expectAt(place(reader, "mark", {}), [0, -0.145, -0.03]);
      expectAt(place(reader, "mark", { roll: 90 }), [0, -0.085, -0.09]);
      expectAt(place(reader, "mark", { swivel: 90 }), [-0.03, -0.145, 0]);
      expectAt(
        place(reader, "mark", { swivel: 90, roll: 90 }),
        [-0.09, -0.085, 0],
      );
      assert.equal(reader.pose({ brake: 1 }).success, true);
      assert.equal(reader.pose({ brake: 1, swivel: 10 }).success, false);
      assert.equal(reader.pose({ brake: 1, roll: 10 }).success, false);
    },
  );
  reading(W.caster({ braked: false }), ["mark"], ["swivel", "roll"], (reader) =>
    expectAt(
      place(reader, "mark", { swivel: 90, roll: 90 }),
      [-0.09, -0.085, 0],
    ),
  );
});

// Open until `compiler.parts.scene` answers: the registered service still refuses every scene.
test.todo("lets a service wheel leave its hub as a body of its own", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    requireArchetypeFixture(
      compiler.parts.replace([
        A.model("hub", A.use(W.hub({ pilotRadius: 0.02, fit: FIT }))),
        A.model("wheel", A.use(tyre(0.0202))),
      ]),
    );
    const hub = {
      type: "reference",
      target: "part-model",
      id: "hub",
    } as const;
    const play = requireArchetypeFixture(
      compiler.parts.scene({
        space: AutoMovieArchetypeSpace.compose({
          id: "service-bay",
          places: [
            {
              name: "stand",
              frame: { xyz: [0, 2, 0], xyzw: PART_FRAMES.Y_TO_POS_X_ROLL },
              use: A.use(hub),
            },
          ],
        }),
        bodies: [
          {
            id: "hub",
            fixed: true,
            rig: hub,
            replaces: { path: ["stand"], iterations: [] },
          },
          {
            id: "wheel",
            fixed: false,
            rig: { type: "reference", target: "part-model", id: "wheel" },
          },
        ],
        bindings: [],
        attachments: [
          {
            during: {
              type: "interval",
              from: { type: "instant", id: "service/mounted" },
              to: { type: "instant", id: "service/freed" },
            },
            support: { body: "hub", port: "mount" },
            base: { body: "wheel", port: "seat" },
          },
        ],
        statements: [
          {
            type: "group",
            id: "service",
            statements: [
              {
                type: "instant",
                id: "mounted",
                at: { type: "second", second: 0 },
              },
              {
                type: "instant",
                id: "freed",
                at: { type: "second", second: 0.5 },
              },
              {
                type: "instant",
                id: "clear",
                at: { type: "second", second: 1 },
              },
              {
                type: "path",
                id: "withdraw",
                during: {
                  type: "interval",
                  from: { type: "instant", id: "freed" },
                  to: { type: "instant", id: "clear" },
                },
                pace: { type: "even", ramp: 0.1 },
                course: {
                  type: "points",
                  in: { type: "world" },
                  frame: { type: "body", body: "wheel" },
                  attitude: { type: "free" },
                  points: [
                    { place: { x: 0.03, y: 2, z: 0 } },
                    { place: { x: 0.43, y: 2, z: 0 } },
                  ],
                },
              },
            ],
          },
        ],
        seconds: 1.5,
        body: "wheel",
        request: { ports: ["mark"], controls: [] },
      }),
    );
    try {
      // The level axle carries the wheel seat 0.03 m out of the hub centre.
      const held = requireArchetypeFixture(play.world("wheel", 0.5, "left"));
      assert.equal(held.support, "hub");
      expectAt(held.frame.xyz, [0.03, 2, 0], 1e-3);
      // Half way through its course the freed wheel stands 0.2 m further along the axle.
      const drawn = requireArchetypeFixture(play.world("wheel", 0.75));
      assert.equal(drawn.support, undefined);
      expectAt(drawn.frame.xyz, [0.23, 2, 0], 1e-3);
      const stand = requireArchetypeFixture(play.world("hub", 1));
      expectAt(stand.frame.xyz, [0, 2, 0], 1e-9);
    } finally {
      play.close();
    }
  } finally {
    compiler.close();
  }
});
