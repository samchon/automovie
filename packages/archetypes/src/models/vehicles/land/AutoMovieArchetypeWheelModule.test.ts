import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMoviePart,
  IAutoMoviePartLeaf,
  IAutoMoviePartReader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeWheelModule } from "./AutoMovieArchetypeWheelModule";

type Point = readonly [number, number, number];

const FIT: AutoMovieArchetypeWheelModule.IRadialFit = { spec: "iso-hub-40", clearance: [0, 0.0005] };
const ROAD: AutoMovieArchetypeWheelModule.IBandSpec = {
  radius: 0.3,
  interval: [0.02, 0.18],
  material: "rubber",
};

const tyre = (
  boreRadius: number,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IAutoMoviePartLeaf =>
  AutoMovieArchetypeWheelModule.tyre({
    radius: 0.3,
    width: 0.2,
    boreRadius,
    fit: FIT,
    ...(drawing === undefined ? {} : { drawing }),
  });

const roadWheel = (wheel: IAutoMoviePart = tyre(0.0202)): IAutoMoviePart =>
  AutoMovieArchetypeWheelModule.compose({
    hub: AutoMovieArchetypeWheelModule.hub({ pilotRadius: 0.02, fit: FIT }),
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
    requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("thing", AutoMovieArchetypePart.use(part))]));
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

test("a mounted tyre changes the rolling radius of the axle without a host band", (): void => {
  const compiler = new AutoMovieCompiler();
  const wheel = AutoMovieArchetypePart.use({ type: "reference", target: "part-model", id: "tyre" });
  const axle = AutoMovieArchetypeWheelModule.pairedAxle({
    left: AutoMovieArchetypeWheelModule.compose({ wheel }),
    right: AutoMovieArchetypeWheelModule.compose({ wheel: AutoMovieArchetypeWheelModule.tyre({ radius: 0.25 }), band: { ...ROAD, radius: 0.24 } }),
  });
  // Both tyres on this second axle meet level ground. Keep the hub clear of the road.
  const runner = AutoMovieArchetypeWheelModule.compose({ wheel, hub: AutoMovieArchetypeWheelModule.hub({ carrierWidth: 0.16 }) });
  const pair = AutoMovieArchetypeWheelModule.pairedAxle({ left: runner, right: runner });
  try {
    requireArchetypeFixture(compiler.parts.replace([
      AutoMovieArchetypePart.model("tyre", AutoMovieArchetypePart.use(AutoMovieArchetypeWheelModule.tyre())),
      AutoMovieArchetypePart.model("axle", AutoMovieArchetypePart.use(axle)),
      AutoMovieArchetypePart.model("pair", AutoMovieArchetypePart.use(pair)),
    ]));
    // Keep the host unchanged, including the other wheel's explicit effective radius.
    for (const [step, radius] of [0.3, 0.2, 0.3].entries()) {
      if (step > 0) {
        const replacement = step === 1
          ? AutoMovieArchetypePart.use(AutoMovieArchetypeWheelModule.tyre({ radius: { dimension: "outer" }, width: 0.26 }), {
              draw: { family: "replacement", units: { outer: "m" }, fixed: { outer: radius } },
            })
          : AutoMovieArchetypePart.use(AutoMovieArchetypeWheelModule.tyre());
        requireArchetypeFixture(compiler.parts.update(AutoMovieArchetypePart.model("tyre", replacement)));
      }
      const extent = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id: "pair" }, { type: "restExtent" },
      ));
      assert.ok(extent);
      const level = requireArchetypeFixture(compiler.parts.prepare("pair", {
        ports: ["leftMark", "rightMark"], controls: ["leftSpin", "rightSpin"],
      }));
      try {
        for (const side of ["left", "right"]) {
          const port = side + "Mark";
          const angle = side === "left" ? 0 : 180;
          const spin = side + "Spin";
          const bottom = place(level, port, { [spin]: angle });
          const centreHeight = place(level, port, { [spin]: 90 })[1] - extent.min.y;
          assert.ok(nclose(bottom[1], extent.min.y, 1e-6), side);
          assert.ok(nclose(centreHeight, radius, 1e-6), side);
        }
      } finally {
        level.close();
      }
      const reader = requireArchetypeFixture(compiler.parts.prepare("axle", {
        ports: ["leftMark", "rightMark"], controls: ["leftSpin"],
      }));
      try {
        const centre = step === 1 ? 0.67 : 0.64;
        expectAt(place(reader, "leftMark", {}), [centre, -radius, 0]);
        expectAt(place(reader, "leftMark", { leftSpin: 90 }), [centre, 0, -radius]);
        expectAt(place(reader, "rightMark", {}), [-0.64, 0.25, 0]);
      } finally {
        reader.close();
      }
      const bands = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id: "axle" }, { type: "rollingBands" },
      ));
      // The replacement is 260 mm wide. The explicit band on the opposite wheel stays put.
      const left = step === 1 ? [0.026, 0.234, 0.104] as const : [0.02, 0.18, 0.08] as const;
      for (const [name, low, high] of [
        ["leftRoad", left[0], left[1]], ["rightRoad", 0.02, 0.18],
      ] as const) {
        assert.ok(nclose(bands[name]!.interval[0], low, 1e-12), name);
        assert.ok(nclose(bands[name]!.interval[1], high, 1e-12), name);
      }
      const motion = requireArchetypeFixture(compiler.staging.motion({
        staging: {
          type: "staging", id: "rolling", clearance: null,
          gravity: { x: 0, y: -9.81, z: 0 },
          tolerance: { distance: 0.0001, angle: 0.1, time: 0.001 },
          bodies: [{
            id: "axle", fixed: true, rig: { type: "reference", target: "part-model", id: "axle" },
            start: { in: { type: "world" }, place: {
              position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
            } },
          }],
          end: { type: "instant", id: "end" },
          statements: [{ type: "instant", id: "end", at: { type: "second", second: 1 } }],
        },
      }));
      const { rig } = motion.bodies[0]!.rig;
      const treads = (rig.sites ?? []).filter((site) => site.rolls);
      assert.equal(treads.length, 2);
      for (const [control, expected, halfLength] of [
        ["leftSpin", radius, left[2]], ["rightSpin", 0.24, 0.08],
      ] as const) {
        const target = rig.controls![control]!.target;
        const link = rig.links.find(({ id }) => id === target);
        const surface = treads.find(({ on }) => on.type === "link" && on.id === target)?.surface;
        assert.ok(link && surface?.type === "solid");
        const solid = link.solids.find(({ id }) => id === surface.solid);
        assert.ok(solid?.kind === "cylinder");
        assert.ok(nclose(solid.radius, expected, 1e-12), control);
        assert.ok(nclose(solid.halfLength, halfLength, 1e-12), control);
      }
    }
  } finally {
    compiler.close();
  }
});

test("a rolling band reads the rim perpendicular to the axle and respects explicit omission", () => {
  const wheel = AutoMovieArchetypeWheelModule.tyre({ radius: 0.2 });
  const rotated: IAutoMoviePartLeaf = {
    ...wheel,
    ports: {
      ...wheel.ports,
      mark: { accepts: "support", frame: { xyz: [0, 0.1, -0.2], xyzw: PART_FRAMES.IDENTITY } },
    },
  };
  const bands = (params: AutoMovieArchetypeWheelModule.IModuleParams) => requireArchetypeFixture(
    AutoMovieGeometryModel.assemblePart({ id: "module", root: AutoMovieArchetypePart.use(AutoMovieArchetypeWheelModule.compose(params)) }),
  ).bands;
  assert.ok(nclose(bands({ wheel: rotated }).road!.radius, 0.2, 1e-12));
  assert.equal(bands({ wheel: rotated, band: null }).road, undefined);
  for (const [thickness, low, high] of [[0.04, 0.004, 0.036], [0.08, 0.008, 0.072]] as const) {
    const road = bands({ wheel: AutoMovieArchetypeWheelModule.spokedRing({ outerRadius: 0.4, thickness }) }).road!;
    assert.ok(nclose(road.radius, 0.4, 1e-12));
    assert.ok(nclose(road.interval[0], low, 1e-12));
    assert.ok(nclose(road.interval[1], high, 1e-12));
  }
  const caster = (wheelWidth: number, wheelRadius?: number) => AutoMovieArchetypeWheelModule.caster({
    wheel: AutoMovieArchetypeWheelModule.tyre({ radius: 0.075, width: wheelWidth }), wheelWidth,
    ...(wheelRadius === undefined ? {} : { wheelRadius }),
  });
  const contact = (wheelWidth: number, wheelRadius?: number) => requireArchetypeFixture(
    AutoMovieGeometryModel.assemblePart({
      id: "caster",
      root: AutoMovieArchetypePart.use(caster(wheelWidth, wheelRadius)),
    }),
  ).bands.road!;
  for (const [width, low, high] of [[0.03, 0.003, 0.027], [0.05, 0.005, 0.045]] as const) {
    const road = contact(width);
    assert.ok(nclose(road.radius, 0.075, 1e-12));
    assert.ok(nclose(contact(width, 0.07).radius, 0.07, 1e-12));
    assert.ok(nclose(road.interval[0], low, 1e-12));
    assert.ok(nclose(road.interval[1], high, 1e-12));
    reading(caster(width), ["mark"], ["swivel", "roll"], (reader) => {
      expectAt(place(reader, "mark", {}), [0, -0.16, -0.03]);
      expectAt(place(reader, "mark", { swivel: 90 }), [-0.03, -0.16, 0]);
    });
  }
});

test("refuses a bore that bites into the pilot or stands loose on it", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    // The pilot of 20 mm accepts a gap of 0 to 0.5 mm.
    requireArchetypeFixture(
      compiler.parts.replace([
        AutoMovieArchetypePart.model("tight", AutoMovieArchetypePart.use(roadWheel(tyre(0.0199)))),
        AutoMovieArchetypePart.model("matched", AutoMovieArchetypePart.use(roadWheel(tyre(0.0204)))),
        AutoMovieArchetypePart.model("loose", AutoMovieArchetypePart.use(roadWheel(tyre(0.0206)))),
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
        AutoMovieArchetypePart.model("low", AutoMovieArchetypePart.use(roadWheel(wheel), { detail: "low" })),
        AutoMovieArchetypePart.model("high", AutoMovieArchetypePart.use(roadWheel(wheel), { detail: "high" })),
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
  const pair = AutoMovieArchetypeWheelModule.pairedAxle({ left: roadWheel(), right: roadWheel() });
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
  const pair = AutoMovieArchetypeWheelModule.pairedAxle({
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
      for (const angle of [-35, -30, 0, 30, 35]) {
        const state = { leftSteer: angle, rightSteer: 0 };
        expectAt(place(reader, "leftMark", state), swung(angle));
        expectAt(place(reader, "rightMark", state), [-0.64, 0.3, 0]);
        const right = { leftSteer: 0, rightSteer: angle };
        const [x, y, z] = swung(angle);
        expectAt(place(reader, "rightMark", right), [-x, -y, -z]);
        expectAt(place(reader, "leftMark", right), swung(0));
      }
      assert.equal(reader.pose({ leftSteer: 36 }).success, false);
      assert.equal(reader.pose({ leftSteer: -36 }).success, false);
      assert.equal(reader.pose({ rightSteer: 36 }).success, false);
      assert.equal(reader.pose({ rightSteer: -36 }).success, false);
    },
  );
});

test("turns a mounted helm between its stops without a ground tread", (): void => {
  const helm = AutoMovieArchetypeWheelModule.helm({
    wheel: AutoMovieArchetypeWheelModule.spokedRing({ spokes: 6 }),
    range: [-360, 360],
  });
  reading(helm, ["mark"], ["steer"], (reader): void => {
    // The rim of 0.35 m stands upright, half its thickness ahead of the 0.9 m column.
    expectAt(place(reader, "mark", { steer: 0 }), [0.35, 0.9, 0.02]);
    expectAt(place(reader, "mark", { steer: 90 }), [0, 1.25, 0.02]);
    for (const limit of [-360, 360])
      expectAt(place(reader, "mark", { steer: limit }), [0.35, 0.9, 0.02]);
    assert.equal(reader.pose({ steer: 361 }).success, false);
    assert.equal(reader.pose({ steer: -361 }).success, false);
  });
  assert.equal(helm.bands, undefined);
});

test("swivels and rolls a caster until its brake holds both", (): void => {
  reading(
    AutoMovieArchetypeWheelModule.caster({ braked: true }),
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
      assert.equal(reader.pose({ brake: 1, swivel: 10 }, { brake: 1 }).success, false);
      assert.equal(reader.pose({ brake: 1, roll: 10 }, { brake: 1 }).success, false);
    },
  );
  reading(AutoMovieArchetypeWheelModule.caster({ braked: false }), ["mark"], ["swivel", "roll"], (reader) =>
    expectAt(
      place(reader, "mark", { swivel: 90, roll: 90 }),
      [-0.09, -0.085, 0],
    ),
  );
});

test("lets a service wheel leave its hub as a body of its own", (): void => {
  const compiler = new AutoMovieCompiler();
  try {
    requireArchetypeFixture(
      compiler.parts.replace([
        AutoMovieArchetypePart.model("hub", AutoMovieArchetypePart.use(AutoMovieArchetypeWheelModule.hub({ pilotRadius: 0.02, fit: FIT }))),
        AutoMovieArchetypePart.model("wheel", AutoMovieArchetypePart.use(tyre(0.0202))),
      ]),
    );
    const hub = {
      type: "reference",
      target: "part-model",
      id: "hub",
    } as const;
    const play = requireArchetypeFixture(
      compiler.parts.scene({
        space: {
          type: "space",
          id: "service-bay",
          places: [
            {
              name: "stand",
              frame: { xyz: [0, 2, 0], xyzw: PART_FRAMES.Y_TO_POS_X_ROLL },
              use: AutoMovieArchetypePart.use(hub),
            },
          ],
        },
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
