import {
  AutoMovieEnvironmentFixture,
  AutoMovieEnvironmentLayout,
  AutoMovieEnvironmentRide,
  AutoMovieEnvironmentRoom,
  AutoMovieEnvironmentSite,
  AutoMovieEnvironmentSpace,
  AutoMovieEnvironmentStructure,
} from "@automovie/environments";
import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieCompilerParts,
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAttachment,
  IAutoMoviePartFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartOpening,
  IAutoMoviePartPort,
  IAutoMoviePartScene,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieStagingBindings,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { requireFixture } from "./requireFixture";
import { AutoMovieArchetypePanel } from "@automovie/archetypes";
import { AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieArchetypeCoasterCar } from "@automovie/archetypes";

const IDENTITY_QUAT: readonly [number, number, number, number] = [0, 0, 0, 1];

function frame(x: number, y: number, z: number): IAutoMoviePartFrame {
  return { xyz: [x, y, z], xyzw: IDENTITY_QUAT };
}

function port(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"] = "both",
): IAutoMoviePartPort {
  return { frame: frame(x, y, z), accepts };
}

/** A rigid solid leaf with density 500 kg/m^3. */
function block(
  width: number,
  height: number,
  depth: number,
  ports: IAutoMoviePartLeaf["ports"],
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports,
  });
}

/**
 * A two-leaf swinging opening with an empty installation frame (no permanent
 * visible frame solid), two independent leaf hinges and a passable region site.
 */
function framelessDoubleOpening(
  width: number,
  height: number,
  thickness: number,
): IAutoMoviePartAssembly {
  const halfWidth: number = width / 2;
  const leafWidth: number = halfWidth - 0.005;
  const installFrame = AutoMovieArchetypePart.frame(
    {
      mount: port(0, 0, 0, "base"),
      leftJamb: port(-halfWidth, height / 2, 0, "support"),
      rightJamb: port(halfWidth, height / 2, 0, "support"),
    },
    {
      passage: {
        frame: frame(0, 0, 0),
        surface: { type: "rectangle", width, depth: thickness },
        width,
        height,
      },
    },
  );
  const leftLeaf: IAutoMoviePartLeaf = block(leafWidth, height, thickness, {
    hinge: port(-leafWidth / 2, 0, 0, "base"),
  });
  const rightLeaf: IAutoMoviePartLeaf = block(leafWidth, height, thickness, {
    hinge: port(leafWidth / 2, 0, 0, "base"),
  });
  return AutoMovieArchetypePart.assemble({
    base: "install",
    uses: {
      install: AutoMovieArchetypePart.use(installFrame),
      leftLeaf: AutoMovieArchetypePart.use(leftLeaf),
      rightLeaf: AutoMovieArchetypePart.use(rightLeaf),
    },
    joins: {
      leftSwing: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("install", "leftJamb"),
        AutoMovieArchetypePart.ref("leftLeaf", "hinge"),
        [-90, 90],
      ),
      rightSwing: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("install", "rightJamb"),
        AutoMovieArchetypePart.ref("rightLeaf", "hinge"),
        [-90, 90],
      ),
    },
    ports: { mount: AutoMovieArchetypePart.ref("install", "mount") },
    sites: { passage: AutoMovieArchetypePart.ref("install", "passage") },
    controls: {
      leftSwing: { joint: "leftSwing" },
      rightSwing: { joint: "rightSwing" },
    },
  });
}

/** A housing whose flange turns without end about +Y, with its mount 0.04 m above the middle of the housing. */
function serviceHub(): IAutoMoviePartModel {
  return AutoMovieArchetypePart.model(
    "service-hub",
    AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.assemble({
        base: "housing",
        uses: {
          housing: AutoMovieArchetypePart.use(
            block(0.3, 0.04, 0.3, {
              foot: port(0, -0.02, 0, "base"),
              bearing: port(0, 0.02, 0, "support"),
            }),
          ),
          flange: AutoMovieArchetypePart.use(
            block(0.12, 0.02, 0.12, {
              pivot: port(0, -0.01, 0, "base"),
              mount: port(0, 0.01, 0, "support"),
            }),
          ),
        },
        joins: {
          spin: AutoMovieArchetypePart.hinge(
            AutoMovieArchetypePart.ref("housing", "bearing"),
            AutoMovieArchetypePart.ref("flange", "pivot"),
            "endless",
          ),
        },
        ports: {
          base: AutoMovieArchetypePart.ref("housing", "foot"),
          mount: AutoMovieArchetypePart.ref("flange", "mount"),
        },
        controls: { spin: { joint: "spin" } },
      }),
    ),
  );
}

/** A 2 kg wheel about +Y whose seat is the middle of its lower face. */
function detachableWheel(): IAutoMoviePartModel {
  return AutoMovieArchetypePart.model(
    "detachable-wheel",
    AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
        element: {
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: 0.3, inner: 0.02 },
              { y: 0.2, outer: 0.3, inner: 0.02 },
            ],
          },
          material: "rubber",
          weight: { type: "measured", kg: 2 },
        },
        ports: {
          seat: port(0, 0, 0, "base"),
          mark: port(0.3, 0.1, 0, "support"),
        },
      }),
    ),
  );
}

/** The layout of a space alone, as an environment that binds its sizes. */
function layoutAlone({ id, layout }: IAutoMoviePartSpace): IAutoMovieEnvironmentDeclaration {
  assert.ok(layout !== undefined, `${id} has no layout`);
  return { type: "environment", id, entries: [], space: { type: "space", id, layout, places: [] } };
}

/** Two-room building layout reserving one bare wall opening between hall and study. */
function twoRoomLayout(
  openingWidth: number,
  openingHeight: number,
): IAutoMovieEnvironmentDeclaration {
  return AutoMovieEnvironmentLayout.create({
    id: "room-layout",
    seed: 1,
    entries: [
      {
        id: "house",
        type: "place",
        content: AutoMovieEnvironmentLayout.building({
          color: "#c1b7a5",
          wallThickness: 0.15,
          slabThickness: 0.18,
          levels: [
            {
              id: "ground",
              height: 2.8,
              rooms: {
                hall: {
                  type: "rectangle",
                  value: { x: 0, z: 0, width: 4, depth: 4 },
                },
                study: {
                  type: "rectangle",
                  value: { x: 4, z: 0, width: 4, depth: 4 },
                },
              },
              openings: [
                {
                  id: "doorway",
                  kind: "passage",
                  between: { from: "hall", to: "study" },
                  offset: 0,
                  width: openingWidth,
                  height: openingHeight,
                },
              ],
            },
          ],
        }),
      },
    ],
  });
}

test("declares nested spaces, frameless openings and timed port attachments", () => {
  const compiler = new AutoMovieCompiler();
  try {
    // 1. Bare layout compiles through the public environment SDK and exposes the reserved opening anchor.
    const layout: IAutoMovieEnvironmentDeclaration = twoRoomLayout(1.2, 2.1);
    const compiledLayout = requireFixture(
      compiler.environment.compile(layout),
    );
    const doorwayAnchor = requireFixture(
      compiler.environment.anchor({
        environment: compiledLayout,
        path: ["house", "ground", "doorway"],
      }),
    );
    assert.equal(nclose(doorwayAnchor.frame.position.x, 4, 1e-9), true);
    assert.equal(nclose(doorwayAnchor.frame.position.y, 0, 1e-9), true);
    assert.equal(nclose(doorwayAnchor.frame.position.z, 2, 1e-9), true);

    // 2. Frameless two-leaf opening assembly and independent hub/wheel models register with distinct identities.
    const doubleDoorModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "frameless-double-door",
      AutoMovieArchetypePart.use(framelessDoubleOpening(1.2, 2.1, 0.04)),
    );
    const hubModel: IAutoMoviePartModel = serviceHub();
    const wheelModel: IAutoMoviePartModel = detachableWheel();
    for (const model of [doubleDoorModel, hubModel, wheelModel])
      requireFixture(compiler.add(model));

    assert.equal(
      requireFixture(
        compiler.update(
          AutoMovieArchetypePart.model(
            "frameless-double-door",
            AutoMovieArchetypePart.use(framelessDoubleOpening(1.2, 2.1, 0.04)),
          ),
        ),
      ),
      false,
    );
    assert.equal(
      requireFixture(
        compiler.update(
          AutoMovieArchetypePart.model(
            "frameless-double-door",
            AutoMovieArchetypePart.use(framelessDoubleOpening(1.4, 2.1, 0.04)),
          ),
        ),
      ),
      true,
    );

    // 3. Compose a reusable room space with the frameless opening fill and placed models, then nest two copies.
    const doorRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: doubleDoorModel.id,
    };
    const hubRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: hubModel.id,
    };
    const wheelRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: wheelModel.id,
    };
    const opening: IAutoMoviePartOpening = {
      path: ["house", "ground", "doorway"],
      use: AutoMovieArchetypePart.use(doorRef),
      mount: "mount",
      cut: [
        [-0.6, 0],
        [0.6, 0],
        [0.6, 2.1],
        [-0.6, 2.1],
      ],
      passage: "passage",
      controls: ["leftSwing", "rightSwing"],
    };
    const room: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "workshop-room",
      layout,
      places: [
        { name: "benchHub", frame: frame(1.5, 0, 2), use: AutoMovieArchetypePart.use(hubRef) },
      ],
      openings: [opening],
    });
    const wing: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "twin-wing",
      places: [],
      children: [
        { name: "west", frame: frame(-5, 0, 0), space: room },
        { name: "east", frame: frame(5, 0, 0), space: room },
      ],
    });

    // 4. A space cannot occupy a part slot (verified statically at the shared contract boundary).
    const verifySpaceRejectedInPartSlot = (): void => {
      // @ts-expect-error A space cannot occupy a part slot.
      const badPart: IAutoMoviePart = room;
      // @ts-expect-error AutoMovieArchetypePart.use accepts only IAutoMoviePart or a part-model reference.
      AutoMovieArchetypePart.use(room);
      void badPart;
    };
    void verifySpaceRejectedInPartSlot;

    // 5. Typed scene contract with replacement body, independent detachable wheel body, coupling and timed attachment.
    const hubBody: IAutoMovieStagingBody = {
      id: "westHub",
      fixed: true,
      rig: hubRef,
      replaces: { path: ["west", "benchHub"], iterations: [] },
    };
    const wheelBody: IAutoMovieStagingBody = {
      id: "serviceWheel",
      fixed: false,
      rig: wheelRef,
    };
    const bindingMember: IAutoMovieStagingBindings.IMember = {
      joint: { thing: ["west", "benchHub"], joint: "spin" },
      as: { type: "coordinate", coordinate: { body: hubBody.id, of: "spin" } },
    };
    const wheelAttachment: IAutoMoviePartAttachment = {
      during: {
        type: "interval",
        from: { type: "instant", id: "mount/begin" },
        to: { type: "instant", id: "release/begin" },
      },
      support: { body: hubBody.id, port: "mount" },
      base: { body: wheelBody.id, port: "seat" },
    };
    const sceneRequest: IAutoMoviePartScene = {
      space: wing,
      bodies: [hubBody, wheelBody],
      bindings: [
        {
          during: {
            type: "interval",
            from: { type: "instant", id: "begin" },
            to: null,
          },
          prefix: "westSpin",
          couplings: [],
          members: [bindingMember],
        },
      ],
      attachments: [wheelAttachment],
      statements: [],
      seconds: 2,
      body: wheelBody.id,
      request: { ports: ["mark"], controls: [] },
    };

    // Confirm IAutoMovieCompilerParts exposes both scene and passage over the composed space contracts.
    const checkPartsContract = (parts: IAutoMovieCompilerParts): void => {
      void parts.scene(sceneRequest);
      void parts.passage(wing, ["west", "house", "ground", "doorway"], {
        leftSwing: 90,
        rightSwing: 0,
      });
    };
    void checkPartsContract;
  } finally {
    compiler.close();
  }
});

/** Signed area of the rings of a passage: a hole runs with the clock and counts below zero. */
function passageArea(
  rings: readonly (readonly (readonly [number, number])[])[],
): number {
  return rings.reduce(
    (sum, ring) =>
      ring.reduce((own, [x, y], i) => {
        const [nextX, nextY] = ring[(i + 1) % ring.length]!;
        return own + (x * nextY - nextX * y) / 2;
      }, sum),
    0,
  );
}

test("evaluates nested room opening passage polygons independently for west and east occurrences", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const doorModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "frameless-double-door",
      AutoMovieArchetypePart.use(framelessDoubleOpening(1.2, 2.1, 0.04)),
    );
    requireFixture(compiler.parts.replace([doorModel]));
    const room: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "workshop-room",
      layout: twoRoomLayout(1.2, 2.1),
      places: [],
      openings: [
        AutoMovieEnvironmentSite.opening({
          path: ["house", "ground", "doorway"],
          use: { type: "reference", target: "part-model", id: doorModel.id },
          mount: "mount",
          width: 1.2,
          height: 2.1,
          passage: "passage",
          controls: ["leftSwing", "rightSwing"],
        }),
      ],
    });
    // The doorway of the east room is at x = 5 + 4, and a cube of 0.2 m hangs in its middle.
    const wing: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "twin-wing",
      places: [
        AutoMovieEnvironmentSite.placement({ name: "crate", use: block(0.2, 0.2, 0.2, { base: port(0, -0.1, 0, "base") }), frame: frame(9, 1, 2) }),
      ],
      children: [
        { name: "west", frame: frame(-5, 0, 0), space: room },
        { name: "east", frame: frame(5, 0, 0), space: room },
      ],
    });
    const free = (
      side: "west" | "east",
      state: Readonly<Record<string, number>>,
    ): number =>
      passageArea(
        requireFixture(
          compiler.parts.passage(
            wing,
            [side, "house", "ground", "doorway"],
            state,
          ),
        ),
      );
    // A leaf is 0.595 m wide and hangs on the jamb by its edge, so an open one covers half its 0.04 m.
    const open = { leftSwing: 90, rightSwing: -90 };
    for (const [side, state, area] of [
      ["west", {}, 0.01 * 2.1],
      ["west", { leftSwing: 90 }, 0.585 * 2.1],
      ["west", open, 1.16 * 2.1],
      ["east", open, 1.16 * 2.1 - 0.04],
    ] as const) {
      const read: number = free(side, state);
      assert.ok(
        nclose(read, area, 1e-9),
        `${side} ${JSON.stringify(state)}: ${read}, not ${area}`,
      );
    }
  } finally {
    compiler.close();
  }
});

test("attaches and releases the wheel on the hub interval while preserving spin and single ownership", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const hubModel: IAutoMoviePartModel = serviceHub();
    const wheelModel: IAutoMoviePartModel = detachableWheel();
    requireFixture(compiler.parts.replace([hubModel, wheelModel]));
    const hubRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: hubModel.id,
    };

    // The hub hangs upside down, half a turn about +X, so that nothing is below the wheel it lets go.
    const bay: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "service-bay",
      places: [
        {
          name: "ceilingHub",
          frame: { xyz: [1.5, 2.5, 2], xyzw: [1, 0, 0, 0] },
          use: AutoMovieArchetypePart.use(hubRef),
        },
      ],
    });
    const wing: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "twin-bay",
      places: [],
      children: [
        { name: "west", frame: frame(-5, 0, 0), space: bay },
        { name: "east", frame: frame(5, 0, 0), space: bay },
      ],
    });
    // The spin runs at 90 degrees per second through the release at 1 s.
    const play = requireFixture(
      compiler.parts.scene({
        space: wing,
        bodies: [
          {
            id: "westHub",
            fixed: true,
            rig: hubRef,
            replaces: { path: ["west", "ceilingHub"], iterations: [] },
          },
          {
            id: "serviceWheel",
            fixed: false,
            rig: {
              type: "reference",
              target: "part-model",
              id: wheelModel.id,
            },
          },
        ],
        bindings: [],
        attachments: [
          {
            during: {
              type: "interval",
              from: { type: "instant", id: "service/begin" },
              to: { type: "instant", id: "service/release" },
            },
            support: { body: "westHub", port: "mount" },
            base: { body: "serviceWheel", port: "seat" },
          },
        ],
        statements: [
          {
            type: "group",
            id: "service",
            statements: [
              { type: "instant", id: "begin", at: { type: "second", second: 0 } },
              { type: "instant", id: "release", at: { type: "second", second: 1 } },
              { type: "instant", id: "finish", at: { type: "second", second: 2 } },
              {
                type: "keys",
                id: "turn",
                body: "westHub",
                pace: { type: "keyed" },
                keys: [
                  {
                    at: { type: "instant", id: "begin" },
                    values: [{ of: "spin", value: 0, rate: 90 }],
                  },
                  {
                    at: { type: "instant", id: "finish" },
                    values: [{ of: "spin", value: 180, rate: 90 }],
                  },
                ],
              },
            ],
          },
        ],
        seconds: 2,
        body: "westHub",
        request: { ports: ["mount"], controls: ["spin"] },
      }),
    );
    try {
      const near = (
        actual: readonly number[],
        expected: readonly number[],
        tolerance: number,
      ): void => {
        assert.equal(actual.length, expected.length);
        for (const [i, value] of expected.entries())
          assert.ok(
            nclose(actual[i]!, value, tolerance),
            JSON.stringify({ actual, expected }),
          );
      };
      const wheel = (seconds: number, side?: "left" | "right") =>
        requireFixture(play.world("serviceWheel", seconds, side));
      // Half a turn about +X after a spin s about +Y is the quaternion (cos s/2, 0, sin s/2, 0).
      const attitude = (
        xyzw: readonly number[],
        cosHalf: number,
        sinHalf: number,
      ): void =>
        near(
          xyzw.map((value) => value * Math.sign(xyzw[0]!)),
          [cosHalf, 0, sinHalf, 0],
          1e-3,
        );

      // The seat is on the mount, 0.04 m below the place of the hub in the west bay.
      const held = wheel(0);
      assert.equal(held.support, "westHub");
      near(held.frame.xyz, [-3.5, 2.46, 2], 1e-3);
      attitude(held.frame.xyzw, 1, 0);

      // Both sides of the release have one place and one motion, and only the left one has a support.
      for (const [side, support] of [
        ["left", "westHub"],
        ["right", undefined],
      ] as const) {
        const released = wheel(1, side);
        assert.equal(released.support, support);
        near(released.frame.xyz, [-3.5, 2.46, 2], 1e-3);
        attitude(released.frame.xyzw, Math.SQRT1_2, Math.SQRT1_2);
        near(released.metresPerSecond, [0, 0, 0], 1e-2);
        near(released.radiansPerSecond, [0, -Math.PI / 2, 0], 1e-2);
      }

      // Half a second later it fell 9.81 * 0.5^2 / 2 m and turned by 45 degrees more, 135 in all.
      const falling = wheel(1.5);
      assert.equal(falling.support, undefined);
      near(falling.frame.xyz, [-3.5, 2.46 - 9.81 / 8, 2], 1e-2);
      attitude(falling.frame.xyzw, 0.3826834323650898, 0.9238795325112867);
      near(falling.metresPerSecond, [0, -9.81 / 2, 0], 1e-2);
      near(falling.radiansPerSecond, [0, -Math.PI / 2, 0], 1e-2);

      // The hub keeps its place, its mount and its own spin.
      const hub = requireFixture(play.world("westHub", 1.5));
      assert.equal(hub.support, undefined);
      near(hub.frame.xyz, [-3.5, 2.5, 2], 1e-6);
      const turned = requireFixture(play.sample(1.5));
      near([turned.values.spin!], [135], 1e-3);
      near(turned.ports.mount!.xyz, [0, 0.04, 0], 1e-6);
    } finally {
      play.close();
    }
  } finally {
    compiler.close();
  }
});

/** User-provided sliding opening built strictly from public part primitives. */
function userSlidingOpening(
  width: number,
  height: number,
  thickness: number,
): IAutoMoviePartAssembly {
  const railQuat: readonly [number, number, number, number] = [
    0,
    0,
    -Math.SQRT1_2,
    Math.SQRT1_2,
  ];
  const install = AutoMovieArchetypePart.frame(
    {
      mount: port(0, 0, 0, "base"),
      track: { frame: { xyz: [0, height / 2, 0], xyzw: railQuat }, accepts: "support" },
    },
    {
      passage: {
        frame: frame(0, 0, 0),
        surface: { type: "rectangle", width, depth: thickness },
        width,
        height,
      },
    },
  );
  const leaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height, depth: thickness },
      material: "glass",
      weight: { type: "density", kgPerM3: 2500 },
    },
    ports: {
      carrier: { frame: { xyz: [0, 0, 0], xyzw: railQuat }, accepts: "base" },
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "install",
    uses: { install: AutoMovieArchetypePart.use(install), leaf: AutoMovieArchetypePart.use(leaf) },
    joins: {
      open: AutoMovieArchetypePart.slide(
        AutoMovieArchetypePart.ref("install", "track"),
        AutoMovieArchetypePart.ref("leaf", "carrier"),
        [0, width],
      ),
    },
    ports: { mount: AutoMovieArchetypePart.ref("install", "mount") },
    sites: { passage: AutoMovieArchetypePart.ref("install", "passage") },
    controls: { open: { joint: "open" } },
  });
}

/** Independent room ceiling fixture carrying a dimmable light output channel. */
function ceilingLamp(channelId: string): IAutoMoviePartAssembly {
  const lampBody: IAutoMoviePartLeaf = block(0.3, 0.08, 0.3, {
    mount: port(0, 0.04, 0, "base"),
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(lampBody) },
    joins: {},
    ports: { mount: AutoMovieArchetypePart.ref("body", "mount") },
    controls: { dimmer: { channel: channelId } },
    lights: {
      [channelId]: {
        type: "point",
        at: AutoMovieArchetypePart.ref("body", "mount"),
        color: { r: 1, g: 0.96, b: 0.9, a: null, hex: null },
        intensity: 80,
        range: 8,
      },
    },
    rig: {
      channels: [
        { id: channelId, unit: "share", range: { least: 0, most: 1 }, rest: 1 },
      ],
    },
    outputs: [
      {
        channel: channelId,
        factor: 1,
        rest: 0,
        to: { type: "light", light: channelId, property: "emission" },
      },
    ],
  });
}

/** Two-floor building plan with reusable doorways, a third slider opening and a raised-sill window. */
function twoFloorBuildingProps(options?: {
  readonly upperDoorWidth?: number;
  readonly stairTargetRoom?: string;
}): AutoMovieEnvironmentLayout.IBuildingProps {
  const upperDoorWidth: number = options?.upperDoorWidth ?? 1.2;
  const stairTargetRoom: string = options?.stairTargetRoom ?? "hall";
  const hall = {
    type: "rectangle" as const,
    value: { x: 0, z: 0, width: 6, depth: 4 },
  };
  const study = {
    type: "rectangle" as const,
    value: { x: 6, z: 0, width: 4, depth: 4 },
  };
  return {
    color: "#c1b7a5",
    wallThickness: 0.15,
    slabThickness: 0.18,
    levels: [
      {
        id: "ground",
        height: 2.8,
        rooms: { hall, study },
        openings: [
          {
            id: "doorway",
            kind: "passage",
            between: { from: "hall", to: "study" },
            offset: 0,
            width: 1.2,
            height: 2.1,
          },
          {
            id: "serviceSlider",
            kind: "passage",
            between: { from: "study", to: null },
            edge: { from: { x: 6, z: 0 }, to: { x: 10, z: 0 } },
            offset: 0,
            width: 1.4,
            height: 2.1,
          },
          {
            id: "view",
            kind: "window",
            between: { from: "hall", to: null },
            edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } },
            offset: 0,
            width: 1.2,
            height: 1.2,
            sill: 0.9,
          },
        ],
      },
      {
        id: "upper",
        elevation: 3.4,
        height: 2.8,
        rooms: { hall, study },
        openings: [
          {
            id: "doorway",
            kind: "passage",
            between: { from: "hall", to: "study" },
            offset: 0,
            width: upperDoorWidth,
            height: 2.1,
          },
        ],
      },
    ],
    stairs: [
      {
        id: "main",
        from: { level: "ground", room: "hall" },
        to: { level: "upper", room: stairTargetRoom },
        run: { type: "between", from: { x: 1, z: 1.5 }, to: { x: 5, z: 1.5 } },
        width: 1.0,
        steps: { count: 20 },
      },
    ],
  };
}

test("reuses an opening in independent rooms", () => {
  const compiler = new AutoMovieCompiler();
  try {
    // 1. Register one shared AC32 frameless two-leaf door and one user-provided slider.
    const doubleDoorModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "shared-two-leaf-door",
      AutoMovieArchetypePart.use(
        AutoMovieArchetypePanel.doubleSwing({
          openingWidth: 1.2,
          leafHeight: 1.4,
          bottomGap: 0.5,
          thickness: 0.04,
        }),
      ),
    );
    const sliderModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "user-slider",
      AutoMovieArchetypePart.use(userSlidingOpening(1.4, 2.1, 0.04)),
    );
    const groundLampModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "ground-lamp",
      AutoMovieArchetypePart.use(ceilingLamp("groundLight")),
    );
    const upperLampModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "upper-lamp",
      AutoMovieArchetypePart.use(ceilingLamp("upperLight")),
    );
    for (const model of [
      doubleDoorModel,
      sliderModel,
      groundLampModel,
      upperLampModel,
    ])
      requireFixture(compiler.add(model));

    const doubleDoorRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: doubleDoorModel.id,
    };
    const sliderRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: sliderModel.id,
    };

    const buildFloorSpace = (upperDoorWidth = 1.2): IAutoMoviePartSpace =>
      AutoMovieEnvironmentStructure.building({
        id: "duplex",
        buildingId: "house",
        seed: 7,
        building: twoFloorBuildingProps({ upperDoorWidth }),
        openings: [
          AutoMovieEnvironmentSite.opening({
            path: ["house", "ground", "doorway"],
            use: doubleDoorRef,
            mount: "mount",
            width: 1.2,
            height: 2.1,
            passage: "passage",
            controls: ["leftSwing", "rightSwing"],
          }),
          AutoMovieEnvironmentSite.opening({
            path: ["house", "upper", "doorway"],
            use: doubleDoorRef,
            mount: "mount",
            width: upperDoorWidth,
            height: 2.1,
            passage: "passage",
            controls: ["leftSwing", "rightSwing"],
          }),
          AutoMovieEnvironmentSite.opening({
            path: ["house", "ground", "serviceSlider"],
            use: sliderRef,
            mount: "mount",
            width: 1.4,
            height: 2.1,
            passage: "passage",
            controls: ["open"],
          }),
        ],
        places: [
          AutoMovieEnvironmentSite.placement({ name: "groundLamp", use: { type: "reference", target: "part-model", id: groundLampModel.id }, frame: frame(3, 2.75, 2) }),
          AutoMovieEnvironmentSite.placement({ name: "upperLamp", use: { type: "reference", target: "part-model", id: upperLampModel.id }, frame: frame(3, 6.15, 2) }),
        ],
      });

    // 2. Compose the two-floor building into an outer campus space with independent west & east buildings.
    const westBuilding: IAutoMoviePartSpace = buildFloorSpace(1.2);
    const eastBuilding: IAutoMoviePartSpace = buildFloorSpace(1.5);
    const campus: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "campus",
      places: [],
      children: [
        { name: "west", frame: frame(-12, 0, 0), space: westBuilding },
        { name: "east", frame: frame(12, 0, 0), space: eastBuilding },
      ],
    });
    assert.equal(campus.children?.length, 2);

    // 3. Compile both layouts through the public environment compiler and verify wall cuts, sills,
    //    stair connectors and single-floor isolation when only the upper floor changes.
    const compiledWest = requireFixture(
      compiler.environment.compile(layoutAlone(westBuilding)),
    );
    const compiledEast = requireFixture(
      compiler.environment.compile(layoutAlone(eastBuilding)),
    );

    const westGroundDoor = requireFixture(
      compiler.environment.anchor({
        environment: compiledWest,
        path: ["house", "ground", "doorway"],
      }),
    );
    const westUpperDoor = requireFixture(
      compiler.environment.anchor({
        environment: compiledWest,
        path: ["house", "upper", "doorway"],
      }),
    );
    const westSlider = requireFixture(
      compiler.environment.anchor({
        environment: compiledWest,
        path: ["house", "ground", "serviceSlider"],
      }),
    );
    const westWindow = requireFixture(
      compiler.environment.anchor({
        environment: compiledWest,
        path: ["house", "ground", "view"],
      }),
    );
    assert.equal(nclose(westGroundDoor.frame.position.x, 6, 1e-9), true);
    assert.equal(nclose(westGroundDoor.frame.position.y, 0, 1e-9), true);
    assert.equal(nclose(westUpperDoor.frame.position.y, 3.4, 1e-9), true);
    assert.equal(nclose(westSlider.frame.position.x, 8, 1e-9), true);
    assert.equal(nclose(westSlider.frame.position.z, 0, 1e-9), true);
    assert.equal(nclose(westWindow.frame.position.y, 0.9, 1e-9), true);

    const westLayer = requireFixture(
      compiler.environment.spaceLayers(compiledWest),
    )[0]!;
    const eastLayer = requireFixture(
      compiler.environment.spaceLayers(compiledEast),
    )[0]!;

    const openingWidthOf = (
      layer: typeof westLayer,
      id: string,
    ): number => {
      const opening = layer.openings.find((entry) => entry.id === id);
      assert.ok(opening?.profile !== undefined, `Missing opening ${id}`);
      const xs: number[] = opening.profile.outline.map(({ x }) => x);
      return Math.max(...xs) - Math.min(...xs);
    };
    const openingSillOf = (
      layer: typeof westLayer,
      id: string,
    ): number => {
      const opening = layer.openings.find((entry) => entry.id === id);
      assert.ok(opening?.profile !== undefined, `Missing opening ${id}`);
      return Math.min(...opening.profile.outline.map(({ y }) => y));
    };
    const openingHeadroomOf = (
      layer: typeof westLayer,
      id: string,
    ): number => {
      const opening = layer.openings.find((entry) => entry.id === id);
      assert.ok(opening?.profile !== undefined, `Missing opening ${id}`);
      const ys: number[] = opening.profile.outline.map(({ y }) => y);
      return Math.max(...ys) - Math.min(...ys);
    };

    // Changing only east's upper floor doorway width leaves east's ground floor and west's upper floor unchanged.
    assert.equal(
      nclose(openingWidthOf(westLayer, "ground/doorway"), 1.2, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingWidthOf(eastLayer, "ground/doorway"), 1.2, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingWidthOf(westLayer, "upper/doorway"), 1.2, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingWidthOf(eastLayer, "upper/doorway"), 1.5, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingWidthOf(westLayer, "ground/serviceSlider"), 1.4, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingSillOf(westLayer, "ground/view"), 0.9, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingSillOf(westLayer, "ground/doorway"), 0, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingHeadroomOf(westLayer, "ground/doorway"), 2.1, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingHeadroomOf(westLayer, "upper/doorway"), 2.1, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingHeadroomOf(westLayer, "ground/serviceSlider"), 2.1, 1e-9),
      true,
    );
    assert.equal(
      nclose(openingHeadroomOf(westLayer, "ground/view"), 1.2, 1e-9),
      true,
    );

    // Both floors keep their own support surfaces and stair connection.
    const groundSupport = westLayer.spaces.find((s) => s.id === "ground/hall");
    const upperSupport = westLayer.spaces.find((s) => s.id === "upper/hall");
    assert.ok(groundSupport !== undefined && upperSupport !== undefined);
    assert.ok((groundSupport.surfaces?.length ?? 0) > 0);
    assert.ok((upperSupport.surfaces?.length ?? 0) > 0);
    assert.notDeepEqual(groundSupport.surfaces, upperSupport.surfaces);
    assert.ok(
      westLayer.connectors.some(
        ({ id, spaces }) =>
          id === "stairs/main" &&
          spaces.includes("ground/hall") &&
          spaces.includes("upper/hall"),
      ),
    );
    // Verify signed swing on shared AC32 doubleSwing, linear travel on user-provided slider,
    // and independent lighting dimmer channels for ground vs upper floor via compiler.parts.
    requireFixture(
      compiler.parts.replace([
        doubleDoorModel,
        sliderModel,
        groundLampModel,
        upperLampModel,
      ]),
    );
    const installed = (space: IAutoMoviePartSpace) => {
      const environment = requireFixture(compiler.environment.compile(
        AutoMovieEnvironmentLayout.create({ id: "site", entries: [], space }),
      ));
      const layers = requireFixture(compiler.environment.spaceLayers(environment));
      const drawings = requireFixture(compiler.environment.display(environment));
      const wing = (side: "west" | "east") => {
        const matches = layers.filter(({ id }) => id === `site/${side}/house`);
        assert.equal(matches.length, 1);
        const layer = matches[0]!;
        assert.deepEqual(layer.openings.map(({ id, fill }) => [id, fill]), [
          ["ground/doorway", "ground/doorway"], ["ground/serviceSlider", "ground/serviceSlider"],
          ["ground/view", null], ["upper/doorway", "upper/doorway"],
        ]);
        const placements = environment.placements.filter(({ path }) => path[0] === side);
        const item = (path: readonly string[]) => {
          const selected = placements.filter((one) => one.path.length === path.length &&
            path.every((key, i) => one.path[i] === key));
          assert.equal(selected.length, 1, JSON.stringify(path));
          const { id, frame, bounds } = selected[0]!;
          assert.equal(drawings.filter(({ placement }) => placement === id).length, 1);
          return { id, frame, bounds };
        };
        assert.equal(placements.filter(({ path }) => path.at(-1) === "view").length, 0);
        const fixtures = ([
          ["ground", "doorway", 2], ["upper", "doorway", 2], ["ground", "serviceSlider", 1],
        ] as const).map(([floor, name, drives]) => {
          const path = [side, "house", floor, name] as const;
          const placed = item(path);
          const fixture = requireFixture(compiler.environment.fixture({ environment, path }));
          assert.equal(fixture.entryId, placed.id);
          assert.equal(new Set(fixture.jointIds).size, drives);
          return { placed, mount: fixture.frame };
        });
        assert.ok(nclose(fixtures[0]!.mount.position.x, side === "west" ? -6 : 18, 1e-9));
        assert.ok(nclose(fixtures[0]!.mount.position.y, 0, 1e-9));
        assert.ok(nclose(fixtures[1]!.mount.position.y, 3.4, 1e-9));
        const lamps = [item([side, "groundLamp"]), item([side, "upperLamp"])];
        assert.ok(nclose(lamps[1]!.frame.position.y - lamps[0]!.frame.position.y, 3.4, 1e-9));
        return {
          fixtures, lamps, ground: openingWidthOf(layer, "ground/doorway"),
          upper: openingWidthOf(layer, "upper/doorway"),
        };
      };
      return { west: wing("west"), east: wing("east") };
    };
    const shared = { ...campus, children: campus.children!.map((child) => ({ ...child, space: westBuilding })) };
    const initial = installed(shared);
    const widened = installed(campus);
    assert.deepEqual(widened.west, initial.west);
    assert.deepEqual(widened.east.fixtures, initial.east.fixtures);
    assert.deepEqual(widened.east.lamps, initial.east.lamps);
    assert.equal(widened.east.ground, initial.east.ground);
    assert.ok(nclose(initial.east.upper, 1.2, 1e-9));
    assert.ok(nclose(widened.east.upper, 1.5, 1e-9));
    assert.deepEqual(installed(shared), initial);
    const doorReader = requireFixture(
      compiler.parts.prepare(doubleDoorModel.id, {
        ports: ["mount"],
        controls: ["leftSwing", "rightSwing"],
      }),
    );
    const sliderReader = requireFixture(
      compiler.parts.prepare(sliderModel.id, {
        ports: ["mount"],
        controls: ["open"],
      }),
    );
    const groundLampReader = requireFixture(
      compiler.parts.prepare(groundLampModel.id, {
        ports: ["mount"],
        controls: ["dimmer"],
      }),
    );
    const upperLampReader = requireFixture(
      compiler.parts.prepare(upperLampModel.id, {
        ports: ["mount"],
        controls: ["dimmer"],
      }),
    );
    try {
      const swung = requireFixture(
        doorReader.pose({ leftSwing: 90, rightSwing: 0 }),
      );
      assert.equal(nclose(swung.values.leftSwing!, 90, 1e-9), true);
      assert.equal(nclose(swung.values.rightSwing!, 0, 1e-9), true);
      const reverseSwung = requireFixture(
        doorReader.pose({ leftSwing: -90, rightSwing: 45 }),
      );
      assert.equal(nclose(reverseSwung.values.leftSwing!, -90, 1e-9), true);
      assert.equal(nclose(reverseSwung.values.rightSwing!, 45, 1e-9), true);
      const slid = requireFixture(sliderReader.pose({ open: 1.0 }));
      assert.equal(nclose(slid.values.open!, 1.0, 1e-9), true);
      const dimGround = requireFixture(
        groundLampReader.pose({ dimmer: 0.25 }),
      );
      const brightUpper = requireFixture(
        upperLampReader.pose({ dimmer: 0.85 }),
      );
      assert.equal(nclose(dimGround.values.dimmer!, 0.25, 1e-9), true);
      assert.equal(nclose(brightUpper.values.dimmer!, 0.85, 1e-9), true);
    } finally {
      doorReader.close();
      sliderReader.close();
      groundLampReader.close();
      upperLampReader.close();
    }

    const groundLamp = westBuilding.places.find(
      ({ name }) => name === "groundLamp",
    );
    const upperLamp = westBuilding.places.find(
      ({ name }) => name === "upperLamp",
    );
    assert.ok(groundLamp?.frame !== undefined && upperLamp?.frame !== undefined);
    assert.notEqual(groundLamp.frame.xyz[1], upperLamp.frame.xyz[1]);
  } finally {
    compiler.close();
  }
});

/** A flap in a wall that turns up about its upper edge, as of a serving hatch, metres. */
function servingHatch(width: number, height: number): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "install",
    uses: {
      install: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          { mount: port(0, 0, 0, "base"), lintel: { frame: { xyz: [0, height, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] }, accepts: "support" } },
          { mouth: { frame: frame(0, 0, 0), surface: { type: "rectangle", width, depth: 0.04 }, width, height } },
        ),
      ),
      flap: AutoMovieArchetypePart.use(
        block(width, height, 0.04, {
          edge: { frame: { xyz: [0, height / 2, 0], xyzw: [0, 0, -Math.SQRT1_2, Math.SQRT1_2] }, accepts: "base" },
        }),
      ),
    },
    joins: { raise: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("install", "lintel"), AutoMovieArchetypePart.ref("flap", "edge"), [0, 90]) },
    ports: { mount: AutoMovieArchetypePart.ref("install", "mount") },
    sites: { mouth: AutoMovieArchetypePart.ref("install", "mouth") },
    controls: { raise: { joint: "raise" } },
  });
}

test("binds an unlisted fill by its public names", () => {
  const work: Map<string, number> = new Map();
  const compiler = new AutoMovieCompiler({
    capacity: 64 * 1024 * 1024,
    brands: types,
    observe: ({ type, name }) => {
      if (type === "execute") work.set(name, (work.get(name) ?? 0) + 1);
    },
  });
  type Fill = AutoMovieEnvironmentLayout.IBuildingFilledOpening["fill"];
  type Opening = Pick<
    AutoMovieEnvironmentLayout.IBuildingFilledOpening,
    "id" | "fill" | "offset" | "sill" | "outline"
  >;
  try {
    // A hall of 40 m whose openings lie in its one wall along z = 0.
    const compile = (openings: readonly Opening[]) =>
      compiler.environment.compile({
        type: "environment",
        id: "inn",
        entries: [{
          type: "place",
          id: "house",
          content: AutoMovieEnvironmentLayout.building({
            color: "#c1b7a5",
            finish: { roughness: 1 },
            floor: { color: "#8b8378", roughness: 1 },
            wallThickness: 0.15,
            slabThickness: 0.18,
            levels: [{
              id: "ground",
              height: 2.8,
              rooms: { hall: { type: "rectangle", value: { x: 0, z: 0, width: 40, depth: 4 } } },
              openings: openings.map((opening) => ({
                ...opening,
                kind: "way",
                between: { from: "hall", to: null },
                edge: { from: { x: 0, z: 0 }, to: { x: 40, z: 0 } },
              })),
            }],
          }),
        }],
      });
    const saloon: Fill = {
      type: "model",
      model: AutoMovieArchetypePart.use(framelessDoubleOpening(1.2, 2.1, 0.04)),
      aperture: "passage",
      joints: ["leftSwing", "rightSwing"],
      values: { leftSwing: 90, rightSwing: -90 },
    };
    const hatch: Fill = {
      type: "model",
      model: AutoMovieArchetypePart.use(servingHatch(0.9, 0.7)),
      aperture: "mouth",
      joints: ["raise"],
    };

    // Neither is of a listed family. Each hangs in a hole of its own size and names its own joints.
    const place = requireFixture(
      compile([
        { id: "bar", fill: saloon, offset: -3 },
        { id: "kitchen", fill: hatch, offset: 3, sill: 1 },
      ]),
    );
    const layer = requireFixture(compiler.environment.spaceLayers(place))[0]!;
    for (const [id, joints, width, height, sill] of [
      ["bar", ["leftSwing", "rightSwing"], 1.2, 2.1, 0],
      ["kitchen", ["raise"], 0.9, 0.7, 1],
    ] as const) {
      const fixture = requireFixture(
        compiler.environment.fixture({ environment: place, path: ["house", "ground", id] }),
      );
      assert.deepEqual([...fixture.jointIds].sort(), joints);
      const hole = layer.openings.find((one) => one.id === `ground/${id}`)!.profile!.outline;
      const across = hole.map(({ x }) => x);
      const up = hole.map(({ y }) => y);
      for (const [actual, expected] of [
        [Math.max(...across) - Math.min(...across), width],
        [Math.max(...up) - Math.min(...up), height],
        [Math.min(...up), sill],
      ] as const)
        assert.ok(nclose(actual, expected, 1e-9), `${id}: ${actual} for ${expected}`);
    }

    // A part that calls its mount otherwise is mapped by its use.
    const own: IAutoMoviePartAssembly = servingHatch(0.9, 0.7);
    const foreign: IAutoMoviePartAssembly = { ...own, ports: { foot: own.ports!.mount! } };
    requireFixture(
      compile([{
        id: "kitchen", offset: 0, sill: 1,
        fill: { ...hatch, model: AutoMovieArchetypePart.use(foreign, { slot: { names: { ports: { mount: "foot" } } } }) },
      }]),
    );

    // An unknown name is told where it is bound, with the names that the part publishes.
    const at = "$.entries.house.content.levels.ground.openings.kitchen.fill.model.slot.demand.";
    for (const [fill, path, asked, published] of [
      [{ ...hatch, model: AutoMovieArchetypePart.use(foreign) }, "mount", "mount", ["foot"]],
      [{ ...hatch, aperture: "passage" }, "sites.passage", "passage", ["mouth"]],
      [{ ...hatch, joints: ["rise"] }, "controls.rise", "rise", ["raise"]],
    ] as const) {
      const told = compile([{ id: "kitchen", fill, offset: 0, sill: 1 }]);
      assert.ok(!told.success && told.value !== null, asked);
      const [cause, ...others] = told.errors
        .filter((error) => error.path === at + path)
        .flatMap(({ causes }) => causes ?? []);
      assert.ok(cause !== undefined && others.length === 0, JSON.stringify(told.errors));
      assert.deepEqual(
        [cause.kind, cause.value, cause.feasible],
        ["reference", asked, { kind: "alternatives", values: published }],
      );
    }

    // A leaf of 1.2 m in a cut of 0.9 m: both widths are told, and neither changes.
    const outline = [
      { x: -0.45, y: 0 }, { x: 0.45, y: 0 }, { x: 0.45, y: 2.1 }, { x: -0.45, y: 2.1 },
    ];
    const tight = compile([{ id: "kitchen", offset: 0, outline, fill: { ...hatch, model: AutoMovieArchetypePart.use(servingHatch(1.2, 2.1)) } }]);
    assert.ok(!tight.success && tight.value !== null);
    assert.deepEqual(tight.errors.map(({ path }) => path), [at + "maxSize.x"]);
    assert.equal(tight.errors[0]!.causes![0]!.value, 1.2);
    assert.match(tight.errors[0]!.reason, /1\.2 m.*0\.9 m/);
    const cut = requireFixture(compiler.environment.spaceLayers(tight.value))[0]!
      .openings[0]!.profile!.outline.map(({ x }) => x);
    assert.ok(nclose(Math.max(...cut) - Math.min(...cut), 0.9, 1e-9), `${cut}`);
    const flap = tight.value.placements.find(({ id }) => id === "inn/house/ground/kitchen")!.bounds!;
    assert.ok(nclose(flap.max.x - flap.min.x, 1.2, 1e-9), JSON.stringify(flap));

    // What the caller demands holds beside what the hole does. The flap is 0.9 m wide, which
    // the hole admits and the caller's 0.8 m does not, and 0.04 m thick.
    for (const [x, given] of [
      [0.8, {}],
      [
        { dimension: "limit" },
        { values: { limit: 0.8 }, draw: { family: "hatch", units: { limit: "m" } } },
      ],
    ] as const) {
      const strict = compile([{
        id: "kitchen", offset: 0, outline,
        fill: {
          ...hatch,
          model: AutoMovieArchetypePart.use(servingHatch(0.9, 2.1), {
            ...given,
            slot: {
              demand: {
                sites: { sill: {} },
                controls: { lock: {}, raise: { unit: "m" } },
                maxSize: { x, z: 0.03 },
              },
            },
          }),
        },
      }]);
      assert.ok(!strict.success && strict.value !== null);
      assert.deepEqual(
        strict.errors.map(({ path }) => path).sort(),
        ["controls.lock", "controls.raise.unit", "maxSize.x", "maxSize.z", "sites.sill"].map((name) => at + name),
      );
      const size = strict.errors.find(({ path }) => path === at + "maxSize.x")!;
      assert.equal(size.kind, "dependency");
      assert.deepEqual(size.causes?.map(({ kind, value }) => [kind, value]), [["range", 0.9]]);
      assert.match(size.reason, /0\.9 m.*0\.8 m/);
      const frames = strict.value.placements.filter(({ path }) => path.at(-1) === "kitchen");
      assert.deepEqual(frames.map(({ path }) => path), [["house", "ground", "kitchen"]]);
      const bounds = frames[0]!.bounds!;
      assert.ok(nclose(bounds.max.x - bounds.min.x, 0.9, 1e-9));
    }

    // A wider bound of the caller leaves that of the hole, and a mount that it names is the one used.
    const wide = compile([{
      id: "kitchen", offset: 0, outline,
      fill: {
        ...hatch,
        model: AutoMovieArchetypePart.use(servingHatch(1.2, 2.1), { slot: { demand: { maxSize: { x: 1.5 } } } }),
      },
    }]);
    assert.ok(!wide.success && wide.value !== null);
    assert.deepEqual(wide.errors.map(({ path }) => path), [at + "maxSize.x"]);
    assert.deepEqual(wide.errors[0]!.causes?.map(({ kind, value }) => [kind, value]), [["range", 1.2]]);
    assert.match(wide.errors[0]!.reason, /1\.2 m.*0\.9 m/);
    requireFixture(
      compile([{
        id: "kitchen", offset: 0, sill: 1,
        fill: { ...hatch, model: AutoMovieArchetypePart.use(foreign, { slot: { demand: { mount: "foot" } } }) },
      }]),
    );

    // One definition is assembled once, however many openings it fills.
    for (const count of [8, 16]) {
      work.clear();
      requireFixture(
        compile(Array.from({ length: count }, (_, index) => ({
          id: `way${index}`,
          fill: { ...saloon, model: AutoMovieArchetypePart.use(framelessDoubleOpening(1.2, 2.1, count / 1000)) },
          offset: (index - (count - 1) / 2) * 2,
        }))),
      );
      assert.equal(work.get("partModel.partUse"), 1, `${count}`);
    }
  } finally {
    compiler.close();
  }
});

/** An open goods platform whose floor lies at `y = 0`, with one gate of 1.1 m that swings in, metres. */
function openPlatform(): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "deck",
    uses: {
      deck: AutoMovieArchetypePart.use({
        ...block(1.4, 0.1, 1.6, { post: port(-0.66, 0.6, 0.77, "support") }),
        sites: { floor: { frame: frame(0, 0.05, 0), surface: { type: "rectangle", width: 1.4, depth: 1.6 } } },
      }),
      gate: AutoMovieArchetypePart.use(block(1.32, 1.1, 0.04, { hinge: port(-0.66, 0, 0, "base") })),
    },
    joins: { gate: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("deck", "post"), AutoMovieArchetypePart.ref("gate", "hinge"), [0, 90]) },
    ports: {},
    sites: { floor: AutoMovieArchetypePart.ref("deck", "floor") },
    controls: { gate: { joint: "gate" } },
  });
}

/** A gate of 1.1 m before a way of 1.4 m by 2 m that swings out to the landing, metres. */
function landingGate(): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "install",
    uses: {
      install: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          { mount: port(0, 0, 0, "base"), post: port(0.66, 0.55, 0, "support") },
          { way: { frame: frame(0, 0, 0), surface: { type: "rectangle", width: 1.4, depth: 0.04 }, width: 1.4, height: 2 } },
        ),
      ),
      gate: AutoMovieArchetypePart.use(block(1.32, 1.1, 0.04, { hinge: port(0.66, 0, 0, "base") })),
    },
    joins: { wicket: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("install", "post"), AutoMovieArchetypePart.ref("gate", "hinge"), [0, 90]) },
    ports: { mount: AutoMovieArchetypePart.ref("install", "mount") },
    sites: { way: AutoMovieArchetypePart.ref("install", "way") },
    controls: { wicket: { joint: "wicket" } },
  });
}

test("runs a lift with a supplied platform", () => {
  const compiler = new AutoMovieCompiler();
  try {
    type Lift = AutoMovieEnvironmentLayout.ILiftProps;
    const hoist: Lift = {
      car: AutoMovieArchetypePart.use(openPlatform()),
      entrances: {
        yard: {
          site: "floor",
          joints: ["gate"],
          doors: { type: "model", model: AutoMovieArchetypePart.use(landingGate()), aperture: "way", joints: ["wicket"] },
        },
      },
      call: {
        model: AutoMovieArchetypePart.use({
          ...block(0.1, 0.1, 0.02, { mount: port(0, 0, -0.01, "base") }),
          sites: { press: { frame: frame(0, 0, 0.01), surface: { type: "round", radius: 0.02 } } },
        }),
        site: "press",
        y: 1.2,
      },
      stops: { lower: 0, upper: 3 },
      rest: { stop: "lower", doors: "open" },
      gap: 0.05,
      landingDepth: 1.5,
      unlocking: 0.35,
      build: { wall: 0.1, slab: 0.2, pit: 0.3, overhead: 1.2 },
    };
    const declare = (lift: Lift) => AutoMovieEnvironmentLayout.lift(lift);
    const compile = (lift: Lift) =>
      compiler.environment.compile({
        type: "environment",
        id: "store",
        entries: [{ id: "hoist", type: "place", content: declare(lift) }],
      });
    const place = requireFixture(compile(hoist));

    // One gate is open where the platform stands, and the other one shut.
    const { stops, jointIds } = requireFixture(
      compiler.environment.fixture({ environment: place, path: ["hoist"] }),
    );
    assert.deepEqual(jointIds, ["gate"]);
    assert.deepEqual(stops?.map(({ id, open }) => [id, open]), [["lower", true], ["upper", false]]);
    const size = (path: string, axis: "x" | "y" | "z"): number => {
      const box = place.placements.find(({ id }) => id === `store/hoist/${path}`)?.bounds;
      assert.ok(box, path);
      return box.max[axis] - box.min[axis];
    };
    // The deck keeps 1.4 m by 1.6 m, with 1.1 m of gate over 0.1 m of deck, and the landing 0.2 m.
    for (const [path, axis, expected] of [
      ["cab", "x", 1.4], ["cab", "y", 1.2], ["cab", "z", 1.6],
      ["stops/lower/landing", "y", 0.2], ["stops/upper/landing", "y", 0.2],
      // A leaf of 1.32 m by 0.04 m that has turned about the middle of its edge.
      ["stops/lower/doors", "z", 1.32], ["stops/upper/doors", "z", 0.04],
    ] as const)
      assert.ok(nclose(size(path, axis), expected, 1e-9), `${path} ${axis}: ${size(path, axis)}`);

    // Each sill lies at the edge of the deck, 0.8 m before the axis, and the button 1.2 m over it.
    for (const [stop, height] of [["lower", 0], ["upper", 3]] as const) {
      const anchor = (...path: readonly string[]) =>
        requireFixture(
          compiler.environment.anchor({ environment: place, path: ["hoist", "stops", stop, ...path] }),
        ).frame.position;
      const sill = anchor();
      for (const [actual, expected] of [
        [sill.x, 0], [sill.y, height], [sill.z, 0.8], [anchor("call").y, height + 1.2],
      ] as const)
        assert.ok(nclose(actual, expected, 1e-9), `${stop}: ${actual} for ${expected}`);
    }

    // The gate of each landing follows the one of the platform at its own stop.
    assert.deepEqual(
      declare(hoist).couplings?.map((coupling) =>
        coupling.type === "sum" &&
        [coupling.terms[0]!.coordinate, coupling.terms[1]!.coordinate, coupling.terms[1]!.times]),
      ["lower", "upper"].map((stop) => [
        { thing: ["stops", stop, "doors"], joint: "wicket" },
        { thing: ["stops", stop], joint: "cab" },
        { thing: ["cab"], joint: "gate" },
      ]),
    );

    // Names that the caller's things do not publish are told where they are bound.
    const { yard } = hoist.entrances;
    const at = "$.entries.hoist.content.";
    for (const [wrong, path, asked, published] of [
      [{ entrances: { yard: { ...yard!, joints: ["door"] } } }, "cars.cab.model.slot.demand.controls.door", "door", ["gate"]],
      [{ runs: "floor", entrances: { yard: { ...yard!, site: "street" } } }, "cars.cab.model.slot.demand.sites.street", "street", ["floor"]],
      [{ runs: "origin" }, "cars.cab.model.slot.demand.sites.origin", "origin", ["floor"]],
      [{ call: { ...hoist.call!, site: "bell" } }, "stops.lower.fittings.call.model.slot.demand.sites.bell", "bell", ["press"]],
    ] as const) {
      const told = compile({ ...hoist, ...wrong });
      assert.ok(!told.success && told.value !== null, asked);
      const cause = told.errors.find((error) => error.path === at + path)?.causes?.[0];
      assert.deepEqual(
        [cause?.kind, cause?.value, cause?.feasible],
        ["reference", asked, { kind: "alternatives", values: published }],
        JSON.stringify(told.errors),
      );
    }
    // A stop names an entrance. Only that entrance names the platform site.
    const lost = compile({ ...hoist, stops: { lower: 0, upper: { type: "height", height: 3, entrance: "street" } } });
    assert.ok(!lost.success && lost.value !== null);
    assert.deepEqual(
      lost.errors.map(({ kind, path, value, feasible }) => [kind, path, value, feasible]),
      [["placement", at + "stops.upper.entrance", "street", { kind: "alternatives", values: ["yard"] }]],
      JSON.stringify(lost.errors),
    );
  } finally {
    compiler.close();
  }
});

test("reports an inconsistent stair connection and compiles after repair", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const broken: IAutoMoviePartSpace = AutoMovieEnvironmentStructure.building({
      id: "broken-duplex",
      buildingId: "house",
      building: twoFloorBuildingProps({ stairTargetRoom: "missingRoom" }),
    });
    const brokenResult = compiler.environment.compile(layoutAlone(broken));
    assert.equal(brokenResult.success, false);
    assert.ok(
      brokenResult.errors.some(({ path }) =>
        path.includes("entries.house.content.stairs.main"),
      ),
      JSON.stringify(brokenResult.errors),
    );

    const repaired: IAutoMoviePartSpace = AutoMovieEnvironmentStructure.building({
      id: "repaired-duplex",
      buildingId: "house",
      building: twoFloorBuildingProps({ stairTargetRoom: "hall" }),
    });
    const repairedCompiled = requireFixture(
      compiler.environment.compile(layoutAlone(repaired)),
    );
    const layer = requireFixture(
      compiler.environment.spaceLayers(repairedCompiled),
    )[0]!;
    assert.ok(
      layer.connectors.some(
        ({ id, spaces }) =>
          id === "stairs/main" &&
          spaces.includes("ground/hall") &&
          spaces.includes("upper/hall"),
      ),
    );
  } finally {
    compiler.close();
  }
});

function boardingRide(route: "along" | "across" | "bend", gap: number, supplied: boolean) {
  const car = AutoMovieArchetypePart.leaf({
    ...block(1, 0.5, 2, {}),
    sites: {
      running: { frame: frame(0, -0.25, 0), surface: { type: "point" } },
      boarding: { frame: frame(0.5, 0, 0), surface: { type: "point" } },
    },
  });
  const deck = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: 3, height: 0.25, depth: 3 },
      weight: { type: "drawing" }, material: "steel", color: "#882244", roughness: 0.25,
    },
    ports: {
      edge: { accepts: "base", frame: { xyz: [-1.5, 0.125, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] } },
    },
    sites: { top: { frame: frame(0, 0.125, 0), surface: { type: "rectangle", width: 3, depth: 3 } } },
  });
  const origin = { x: 0, y: 0, z: 0 };
  const ride = AutoMovieEnvironmentRide.trackedRideSpace({
    id: "line",
    path: {
      join: "straight",
      points: route === "bend"
        ? [origin, { x: 0, y: 0, z: 8 }, { x: 8, y: 0, z: 8 }]
        : [origin, route === "along" ? { x: 0, y: 0, z: 16 } : { x: 16, y: 0, z: 0 }],
    },
    rail: { gauge: 1.25, width: 0.125, height: 0.25, segments: 4 },
    platform: supplied ? { part: deck, gap } : {
      width: 2, length: 3, thickness: 0.25, gap,
      finish: { color: "#bb8899", roughness: 0.75, material: "wood" },
    },
    stations: [
      { id: "start", at: 4, car: "first", boarding: "boarding", side: "+x", edge: "edge" },
      { id: "end", at: 12, car: "second", boarding: "boarding", side: "+x", edge: "edge", gap: 0.2 },
      { id: "fixed", frame: frame(-4, 1, 2) },
    ],
    cars: [
      { id: "first", part: car, running: "running", rest: 4 },
      { id: "second", part: car, running: "running", rest: 12 },
    ],
  });
  return ride;
}

function rideInPark(ride: IAutoMoviePartSpace): IAutoMoviePartSpace {
  return AutoMovieEnvironmentSpace.compose({
    id: "grounds", places: [], children: [{
      name: "line", frame: { xyz: [5, 3, 20], xyzw: [0, 1, 0, 0] }, space: ride,
    }],
  });
}

test("keeps a nested ride route and its stops aligned with each boarding edge through turns, edits and undo", () => {
  const read = (session: AutoMovieCompiler, route: "along" | "across" | "bend", gap: number, supplied: boolean) => {
    const ride = boardingRide(route, gap, supplied);
    for (const place of ride.places.slice(2, 4)) assert.equal("frame" in place, false);
    const env = session.environment;
    const environment = requireFixture(env.compile({
      type: "environment", id: "park", entries: [], space: rideInPark(ride),
    }));
    const track = requireFixture(env.track({ environment, path: ["line", "track"] }));
    assert.deepEqual({ ...track.stops }, { start: 4, end: 12 });
    const drawings = requireFixture(env.display(environment));
    const fixed = requireFixture(env.anchor({ environment, path: ["line", "stops/fixed"] }));
    assert.deepEqual(fixed.frame.position, { x: 9, y: 4, z: 18 });
    const width = supplied ? 3 : 2;
    return ["start", "end"].map((id, index) => {
      const path = ["line", "stops/" + id] as const;
      const place = environment.placements.find((one) => one.path[0] === "line" && one.path[1] === path[1]);
      assert.ok(place?.bounds);
      const draw = drawings.find((one) => one.placement === place.id);
      assert.ok(draw);
      assert.equal(draw.model.materials[0]!.roughness, supplied ? 0.25 : 0.75);
      const top = requireFixture(env.anchor({ environment, path: [...path, "top"] })).frame;
      const boarding = requireFixture(env.anchor({
        environment, path: ["line", index ? "second" : "first", "boarding"],
      })).frame.position;
      const across = route === "across" || (route === "bend" && index === 1);
      const expectedGap = index ? 0.2 : gap;
      const offset = 0.5 + expectedGap + width / 2;
      const x = across ? (route === "bend" || index === 0 ? 1 : -7) : 5 - offset;
      const z = across ? (route === "bend" ? 12 : 20) + offset : index ? 8 : 16;
      for (const [actual, expected] of [
        [place.frame.position.x, x], [place.frame.position.y, 3.125], [place.frame.position.z, z],
        [top.position.x, x], [top.position.y, 3.25], [top.position.z, z],
        [place.bounds.max.y, boarding.y], [place.bounds.max.y, top.position.y],
        [across ? place.bounds.min.z - boarding.z : boarding.x - place.bounds.max.x, expectedGap],
        [across ? boarding.x : boarding.z, across ? x : z],
        [across ? place.bounds.max.z - place.bounds.min.z : place.bounds.max.x - place.bounds.min.x, width],
      ] as const) assert.ok(nclose(actual, expected, 1e-9), route + " " + id + ": " + actual + " vs " + expected);
      return { top, bounds: place.bounds, material: draw.model.materials[0]!.baseColor };
    });
  };
  const compiler = new AutoMovieCompiler();
  const fresh = new AutoMovieCompiler();
  try {
    const original = read(compiler, "along", 0.1, false);
    const moved = read(compiler, "along", 0.3, false);
    assert.deepEqual(original[1], moved[1]);
    read(compiler, "across", 0.1, false);
    const bent = read(compiler, "bend", 0.1, false);
    const edited = read(compiler, "bend", 0.1, true);
    assert.notDeepEqual(bent[0]!.material, edited[0]!.material);
    assert.deepEqual(edited, read(fresh, "bend", 0.1, true));
    assert.deepEqual(read(compiler, "along", 0.1, false), original);
  } finally {
    fresh.close();
    compiler.close();
  }
});

test("keeps a nested ride route and its stops when a car moves and locates a missing stop without losing its sibling", () => {
  const ride = boardingRide("bend", 0.1, true);
  const space = rideInPark(ride);
  const staged = requireFixture(AutoMovieGeometryModel.resolvePartSpace({
    space, replacedPaths: [["line", "first"]],
  }));
  assert.deepEqual(staged.replacedPaths, [["line", "first"]]);
  assert.deepEqual(staged.occurrences.map(({ activeStatic }) => activeStatic), [false, true, true, true, true]);
  const way = ride.ways![0]!;
  const missing = rideInPark({ ...ride, ways: [{ ...way, stops: way.stops!.slice(1) }] });
  const result = AutoMovieGeometryModel.resolvePartSpace({ space: missing });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["reference", "children", 0, "space", "places", 2, "atStop", "stop"],
  ]);
  assert.ok(result.value?.occurrences.some(({ path, activeStatic }) => activeStatic && path[1] === "stops/end"));
});

function stationRide(length: number, gauge: number, rest: number, count = 2) {
  const car = AutoMovieArchetypeCoasterCar.part();
  return AutoMovieEnvironmentRide.trackedRideSpace({
    id: "line",
    path: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: length }] },
    rail: { gauge, width: 0.125, height: 0.25, segments: 4 },
    platform: {
      width: 2, length: 3, thickness: 0.25,
      finish: { color: "#bb8899", roughness: 0.75, material: "wood" },
    },
    stations: [
      { id: "start", frame: frame(2, 0, 4), at: 4 },
      { id: "end", frame: frame(2, 0, 12), at: 12 },
    ],
    cars: Array.from({ length: count }, (_, i) => ({
      id: `car-${i}`, part: car, running: "running", rest: i === 0 ? rest : 4 + 8 * i,
      location: { file: "ride.ts", line: 10 + i, column: 1 },
    })),
  });
}

for (const count of [8, 16])
  test(`keeps a nested ride route and its stops with one supplied assembly for ${count} cars`, () => {
    const ride = stationRide(8 * count, 1.25, 4, count);
    assert.equal(ride.places.length, count + 2);
    assert.equal(new Set(ride.places.slice(0, count).map(({ use }) => use.part)).size, 1);
    assert.equal(ride.places[count]!.use, ride.places[count + 1]!.use);
  });

for (const [name, length, gauge, rest] of [
  ["path", 24, 1.25, 4], ["gauge", 16, 1.5, 4], ["rest", 16, 1.25, 5],
] as const)
  test(`keeps a nested ride route and its stops after changing only ${name}`, () => {
    const before = stationRide(16, 1.25, 4);
    const after = stationRide(length, gauge, rest);
    assert.deepEqual(after.places.map((p) => p.frame), before.places.map((p) => p.frame));
    if (name === "rest")
      assert.notDeepEqual(after.places[0]!.along, before.places[0]!.along);
    else assert.notDeepEqual(after.ways, before.ways);
  });

test("keeps a nested ride route and its stops when each track parameter changes independently", () => {
  const ride = stationRide(16, 1.25, 4);
  const way = ride.ways?.[0];
  assert.deepEqual([
    way?.way !== undefined && "points" in way.way ? way.way.points[1]!.z : undefined,
    ride.places[0]!.along?.rest,
    way?.stops,
  ], [16, 4, [
    { id: "start", place: "stops/start", at: 4 },
    { id: "end", place: "stops/end", at: 12 },
  ]]);
  const extended = stationRide(24, 1.25, 4);
  const wider = stationRide(16, 1.5, 4);
  const moved = stationRide(16, 1.25, 5);
  assert.notDeepEqual(extended.ways?.[0]?.way, way?.way);
  assert.deepEqual(extended.ways?.[0]?.sections, way?.sections);
  assert.notDeepEqual(wider.ways?.[0]?.sections, way?.sections);
  assert.deepEqual(wider.ways![0]!.way, way?.way);
  assert.deepEqual(moved.places[0]!.along, { way: "track", rest: 5, site: "running" });
  assert.equal("frame" in moved.places[0]!, false);
  const deck = ride.places[2]!.use.part;
  assert.ok(deck.type === "leaf");
  assert.equal(deck.element.color, "#bb8899");
  assert.equal(deck.element.roughness, 0.75);
});

test("keeps a nested ride route and its stops through public placement edits and undo", () => {
  const compiler = new AutoMovieCompiler();
  const read = (session: AutoMovieCompiler, length: number, gauge: number, layout: boolean) => {
    const ride = stationRide(length, gauge, 4);
    const space = AutoMovieEnvironmentSpace.compose({
      id: "grounds", places: [], children: [{
        name: "line", frame: { xyz: [5, 3, 20], xyzw: [0, 1, 0, 0] },
        space: layout ? { ...ride, layout: twoRoomLayout(2, 2.1) } : ride,
      }],
    });
    const env = session.environment;
    const environment = requireFixture(env.compile({
      type: "environment", id: "park", entries: [], space,
    }));
    const track = requireFixture(env.track({ environment, path: ["line", "track"] }));
    assert.equal(track.length, length);
    const section = track.sections?.[0];
    assert.ok(section);
    assert.equal(section.id, "track");
    const [inner, outer] = gauge === 1.25 ? [0.5625, 0.6875] as const : [0.6875, 0.8125] as const;
    assert.deepEqual(section.outlines, [
      [{ x: -outer, y: -0.25 }, { x: -inner, y: -0.25 }, { x: -inner, y: 0 }, { x: -outer, y: 0 }],
      [{ x: inner, y: -0.25 }, { x: outer, y: -0.25 }, { x: outer, y: 0 }, { x: inner, y: 0 }],
    ]);
    assert.deepEqual({ ...track.rest }, { "car-0": 4, "car-1": 12 });
    assert.deepEqual({ ...track.stops }, { start: 4, end: 12 });
    assert.deepEqual(track.frame.position, { x: 5, y: 3, z: 20 });
    const placements = new Map(environment.placements.map((p) => [JSON.stringify(p.path), p]));
    const rails = placements.get(JSON.stringify(["line", "track", "track"]))?.bounds;
    assert.ok(rails);
    // World rotation reverses the local X and Z axes. The outer span is the gauge plus one rail width.
    for (const [actual, expected] of [
      [rails.min.x, 5 - (gauge + 0.125) / 2], [rails.max.x, 5 + (gauge + 0.125) / 2],
      [rails.min.y, 2.75], [rails.max.y, 3], [rails.min.z, 20 - length], [rails.max.z, 20],
    ] as const) assert.ok(nclose(actual, expected, 1e-9), `${actual} versus ${expected}`);
    for (const [id, x, z] of [
      ["car-0", 5, 16], ["car-1", 5, 8], ["stops/start", 3, 16], ["stops/end", 3, 8],
    ] as const) {
      const platform = placements.get(JSON.stringify(["line", id]));
      assert.ok(platform?.model);
      assert.deepEqual(platform.frame.position, { x, y: 3, z });
    }
    return { track, rails };
  };
  try {
    const cold = read(compiler, 16, 1.25, false);
    read(compiler, 24, 1.25, false);
    const widened = read(compiler, 16, 1.5, true);
    const fresh = new AutoMovieCompiler();
    try {
      assert.deepEqual(widened, read(fresh, 16, 1.5, true));
    } finally {
      fresh.close();
    }
    assert.deepEqual(read(compiler, 16, 1.25, false), cold);
  } finally {
    compiler.close();
  }
});

test("keeps a nested ride route and its stops when only the lead car moves", () => {
  const space = stationRide(16, 1.25, 4);
  const parked = requireFixture(AutoMovieGeometryModel.resolvePartSpace({ space }));
  const staged = requireFixture(AutoMovieGeometryModel.resolvePartSpace({
    space, replacedPaths: [["car-0"]],
  }));
  assert.deepEqual(staged.replacedPaths, [["car-0"]]);
  const [lead, other, start, end] = staged.occurrences;
  assert.ok(lead?.replaced && other?.activeStatic && start?.activeStatic && end?.activeStatic);
  assert.ok(start.compiled.sites.top && end.compiled.sites.top);
  const remaining = parked.staticParts.filter(({ id }) => !id.startsWith('["car-0"]:'));
  assert.equal(parked.staticParts.length - remaining.length, lead.compiled.scene.parts.length);
  assert.deepEqual(staged.staticParts, remaining);
  assert.deepEqual(staged.ways?.[0]?.track, parked.ways?.[0]?.track);
});

test("stands the running sites of a mine cart and a monorail cabin at the same stop", () => {
  const cars = [3, 5].map((length) => {
    const part = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: 1, height: 1, depth: length },
        material: "steel", weight: { type: "measured", kg: 320 },
      },
      ports: {},
      sites: {
        runner: { frame: frame(0, -0.5, 1 - length / 2), surface: { type: "point" } },
      },
    });
    return { id: length === 3 ? "mineCart" : "monorail", part, rest: 12, running: "runner" };
  });
  for (const car of cars) {
    const space = AutoMovieEnvironmentRide.trackedRideSpace({
      id: "line",
      path: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }] },
      rail: { gauge: 1.25, width: 0.125, height: 0.25, segments: 4 },
      platform: { width: 2, length: 3, thickness: 0.25 },
      cars: [car],
    });
    const resolved = requireFixture(AutoMovieGeometryModel.resolvePartSpace({ space }));
    const centre = resolved.occurrences[0]!.worldFrame.translation;
    assert.ok(Math.abs(centre.y - 0.5) < 1e-9);
    const half = car.id === "mineCart" ? 1.5 : 2.5;
    assert.ok(Math.abs(centre.z + half - (car.id === "mineCart" ? 14 : 16)) < 1e-9);
  }
});

test("keeps a nested ride route and its stops and names a rest beyond the track", () => {
  const source = stationRide(16, 1.25, 17);
  const result = AutoMovieGeometryModel.resolvePartSpace({ space: source });
  assert.equal(result.success, false);
  const outside = result.errors.find((error) => error.kind === "range");
  assert.deepEqual(outside?.segments, ["places", 0, "along", "rest"]);
  const compiler = new AutoMovieCompiler();
  try {
    const compiled = compiler.environment.compile({
      type: "environment", id: "park", entries: [], space: source,
    });
    assert.equal(compiled.success, false);
    const reported = compiled.errors.flatMap((error) => [error, ...(error.causes ?? [])])
      .find((error) => error.kind === "range" && error.segments.at(-1) === "rest");
    assert.deepEqual(reported?.sources, [{ file: "ride.ts", line: 10, column: 1 }]);
  } finally {
    compiler.close();
  }
});

test("declares coasterCarPart and single-ownership trackedRideSpace inside a terrain space", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const bareCar: IAutoMoviePartAssembly =
      AutoMovieArchetypeCoasterCar.part();
    const restrainedCar: IAutoMoviePartAssembly =
      AutoMovieArchetypeCoasterCar.part({
        mass: 320,
        restraint: true,
        width: 1.3,
      });
    const customWheel: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: -0.03, outer: 0.12, inner: 0.02 },
            { y: 0.03, outer: 0.12, inner: 0.02 },
          ],
        },
        material: "steel",
        weight: { type: "measured", kg: 4 },
      },
      ports: {
        hub: port(0, 0, 0, "base"),
        tread: port(0, 0, 0, "both"),
      },
    });
    const customCar: IAutoMoviePartAssembly =
      AutoMovieArchetypeCoasterCar.part({
        mass: 340,
        wheel: customWheel,
        wheelDiameter: 0.24,
        wheelWidth: 0.06,
      });

    const carModel: IAutoMoviePartModel = AutoMovieArchetypePart.model("coaster-car", AutoMovieArchetypePart.use(bareCar));
    requireFixture(compiler.add(carModel));
    assert.equal(
      requireFixture(
        compiler.update(AutoMovieArchetypePart.model("coaster-car", AutoMovieArchetypePart.use(bareCar))),
      ),
      false,
    );
    assert.equal(
      requireFixture(
        compiler.update(AutoMovieArchetypePart.model("coaster-car", AutoMovieArchetypePart.use(restrainedCar))),
      ),
      true,
    );
    assert.equal(
      requireFixture(
        compiler.update(AutoMovieArchetypePart.model("coaster-car", AutoMovieArchetypePart.use(customCar))),
      ),
      true,
    );

    // Compile restrained and custom-wheel coaster cars through compiler.parts and verify mass & controls.
    requireFixture(
      compiler.parts.replace([
        AutoMovieArchetypePart.model("coaster-restrained", AutoMovieArchetypePart.use(restrainedCar)),
        AutoMovieArchetypePart.model("coaster-custom", AutoMovieArchetypePart.use(customCar)),
      ]),
    );
    const restrainedProps = requireFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "coaster-restrained" },
        { type: "properties" },
      ),
    );
    const customProps = requireFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "coaster-custom" },
        { type: "properties" },
      ),
    );
    assert.ok(restrainedProps !== null && customProps !== null);
    assert.equal(nclose(restrainedProps.mass, 320, 1e-6), true);
    assert.equal(nclose(customProps.mass, 340, 1e-6), true);

    const carReader = requireFixture(
      compiler.parts.prepare("coaster-restrained", {
        ports: ["base"],
        controls: ["frontLeftSpin", "restraint", "restraintRelease"],
      }),
    );
    try {
      // Lap bar is locked by `restraintLatch` while `restraintRelease` stays at rest (0).
      const locked = carReader.pose({ restraint: 45 }, {});
      assert.equal(locked.success, false);
      assert.match(locked.errors[0]?.reason ?? "", /restraintLatch/);

      // Releasing `restraintRelease` unlocks the lap bar while wheel spin stays independent.
      const posed = requireFixture(
        carReader.pose({
          frontLeftSpin: 90,
          restraintRelease: 1,
          restraint: 45,
        }),
      );
      assert.equal(nclose(posed.values.frontLeftSpin!, 90, 1e-9), true);
      assert.equal(nclose(posed.values.restraint!, 45, 1e-9), true);
    } finally {
      carReader.close();
    }

    const carRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: carModel.id,
    };
    const rideSpace: IAutoMoviePartSpace =
      AutoMovieEnvironmentRide.trackedRideSpace({
        id: "coaster",
        path: {
          points: [
            { x: 0, y: 0, z: 0 },
            { x: 0, y: 0, z: 20 },
          ],
          join: "straight",
        },
        rail: { gauge: 1.2, width: 0.1, height: 0.12 },
        platform: { length: 3, width: 1.5, thickness: 0.18 },
        cars: [
          { id: "lead", part: carRef, running: "running", rest: 4 },
          { id: "tail", part: carRef, rest: 2 },
        ],
        stations: [{ id: "platform", frame: frame(1.4, 0, 5) }],
      });

    // Each car appears exactly once in places so a staged replacement never coexists with a duplicate static obstacle.
    assert.deepEqual(
      rideSpace.places.map(({ name }) => name),
      ["lead", "tail", "stops/platform"],
    );
    assert.equal(rideSpace.layout, undefined);

    // Nest the ride space and a tree part placement inside a terrain space and compile the terrain layout.
    const parkTree: IAutoMoviePartLeaf = block(0.4, 4.0, 0.4, {
      base: port(0, -2.0, 0, "base"),
    });
    const parkSpace: IAutoMoviePartSpace = AutoMovieEnvironmentSite.terrain({
      id: "amusement-park",
      terrainId: "ground",
      terrain: {
        width: 40,
        depth: 40,
        tolerance: 0.01,
        finish: { color: "#5f7d4c", material: "grass" },
        relief: { type: "plane" },
        amenities: [{ id: "ridePad", at: { x: 10, z: 10 } }],
      },
      places: [
        AutoMovieEnvironmentSite.placement({ name: "oak-1", use: parkTree, frame: frame(4, 0, 6) }),
      ],
      children: [{ name: "coaster", frame: frame(10, 0, 10), space: rideSpace }],
    });
    const compiledPark = requireFixture(
      compiler.environment.compile(layoutAlone(parkSpace)),
    );
    const padAnchor = requireFixture(
      compiler.environment.anchor({
        environment: compiledPark,
        path: ["ground", "amenities", "ridePad"],
      }),
    );
    assert.equal(nclose(padAnchor.frame.position.x, 10, 1e-9), true);
    assert.equal(nclose(padAnchor.frame.position.z, 10, 1e-9), true);

    const stagedLead: IAutoMovieStagingBody = {
      id: "leadCar",
      fixed: false,
      rig: carRef,
      replaces: { path: ["coaster", "lead"], iterations: [] },
    };
    assert.deepEqual(stagedLead.replaces?.path, ["coaster", "lead"]);
  } finally {
    compiler.close();
  }
});

for (const count of [8, 16])
  test(`resolves each keyed room placement without copying ${count} authored entries`, () => {
    let reads = 0;
    const copies = Array.from({ length: count }, (_, i) => ({
      get key() { ++reads; return `case/${i}`; },
      frame: frame(i, 0, 0), seed: 42 + i, detail: "low" as const,
    }));
    const part = block(0.25, 0.25, 0.25, { base: port(0, 0, 0, "base") });
    const group = { name: "crate", frame: frame(3, 0, 1), part: { part, copies } };
    const set = AutoMovieEnvironmentFixture.placementSet({ pieces: [group] });
    const room = AutoMovieEnvironmentRoom.roomSpace({
      id: "store", pieces: [
        { name: "west", part, frame: frame(-3, 0, 1) },
        group,
        { name: "east", part, frame: frame(3, 0, -1) },
      ],
    });
    assert.equal(reads, 0);
    assert.equal(set[0]!.use.copies, copies);
    assert.equal(room.places[1]!.use.copies, copies);
    const made = requireFixture(AutoMovieGeometryModel.resolvePartSpace({ space: room }));
    assert.equal(made.occurrences.length, count + 2);
    assert.deepEqual(made.occurrences[0]!.path, ["west"]);
    assert.deepEqual(made.occurrences[count + 1]!.path, ["east"]);
    for (let i = 0; i < count; ++i) {
      const item = made.occurrences[i + 1]!;
      assert.deepEqual(item.path, ["crate", `case/${i}`]);
      assert.deepEqual(item.partFrame.xyz, [3 + i, 0, 1]);
    }
  });

test("resolves each keyed room placement once and reports duplicate and missing keys", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const part = block(0.5, 0.5, 0.5, { base: port(0, 0, 0, "base") });
    const rig = { type: "reference", target: "part-model", id: "crate" } as const;
    requireFixture(compiler.parts.replace([AutoMovieArchetypePart.model(rig.id, AutoMovieArchetypePart.use(part))]));
    const room = (right: string) => AutoMovieEnvironmentRoom.roomSpace({
      id: "room", pieces: [{
        name: "stock", frame: frame(0, 0, 0), part: { part,
        copies: [{ key: "left", frame: frame(-1, 0, 0) }, { key: right, frame: frame(1, 0, 0) }],
        },
      }],
    });
    const doubled = AutoMovieGeometryModel.resolvePartSpace({ space: room("left") });
    assert.equal(doubled.success, false);
    assert.deepEqual(doubled.errors.map(({ kind, segments }) => [kind, ...segments]), [
      ["duplicate", "places", 0, "use", "copies", 1, "key"],
    ]);
    const stand = ({ value }: ReturnType<typeof AutoMovieGeometryModel.resolvePartSpace>) =>
      value?.occurrences.map((one) => [
        one.path, one.partFrame.xyz, one.partFrame.xyzw, one.activeStatic,
      ]);
    const left = [["stock", "left"], [-1, 0, 0], [0, 0, 0, 1], true];
    assert.deepEqual(stand(doubled), [left]);
    assert.equal(doubled.value?.staticParts.length, 1);
    const missing = compiler.parts.scene({
      space: room("right"), body: "stock", seconds: 1, statements: [], bindings: [], attachments: [],
      bodies: [{ id: "stock", fixed: true, rig, replaces: { path: ["stock", "centre"], iterations: [] } }],
      request: { ports: ["base"], controls: [] },
    });
    if (missing.success) {
      missing.value.close();
      assert.fail("the centre key was never placed");
    }
    assert.deepEqual(missing.errors.map(({ kind, path, value }) => [kind, path, value]), [
      ["reference", "$.bodies[0].replaces.path", "stock/centre"],
    ]);
    assert.equal(missing.value, null);
    const kept = AutoMovieGeometryModel.resolvePartSpace({
      space: room("right"), replacedPaths: [["stock", "centre"]],
    });
    assert.deepEqual(stand(kept), [left, [["stock", "right"], [1, 0, 0], [0, 0, 0, 1], true]]);
    assert.equal(kept.value?.staticParts.length, 2);
  } finally {
    compiler.close();
  }
});

function weightStation(
  bench: AutoMovieEnvironmentFixture.Source,
  dumbbell: AutoMovieEnvironmentFixture.Source,
  offset: number,
): IAutoMoviePartSpace {
  return AutoMovieEnvironmentRoom.roomSpace({
    id: "weights",
    pieces: [
      { name: "bench", part: bench, frame: frame(0, 0, 0) },
      { name: "dumbbell-left", part: dumbbell, frame: frame(offset, 0, 0) },
      { name: "dumbbell-right", part: dumbbell, frame: frame(-offset, 0, 0) },
    ],
  });
}

function weightsRoom(
  repeat: IAutoMoviePartSpace.IChildRepeat,
  bench: AutoMovieEnvironmentFixture.Source,
  dumbbell: AutoMovieEnvironmentFixture.Source,
  offset: number,
): IAutoMoviePartSpace {
  const station = weightStation(bench, dumbbell, offset);
  return AutoMovieEnvironmentRoom.roomSpace({
    id: "gym", pieces: [],
    children: [{ name: "stations", space: station, repeat }],
  });
}

function kitchenRun(
  width: number,
  refrigerator: IAutoMoviePartUse,
  counter: IAutoMoviePartUse,
  range: IAutoMoviePartUse,
  sink?: IAutoMoviePartUse,
): IAutoMovieEnvironmentDeclaration {
  const pieces: AutoMovieEnvironmentFixture.IProps[] = [
    { id: "refrigerator", model: refrigerator, relation: { type: "wall", wall: "-z", along: { align: "start" } } },
    { id: "counter-1", model: counter, relation: { type: "next", piece: "refrigerator" } },
    { id: "range", model: range, relation: { type: "next", piece: "counter-1" } },
    { id: "counter-2", model: counter, relation: { type: "next", piece: "range" } },
  ];
  if (sink) pieces.push({ id: "sink", model: sink, relation: { type: "next", piece: "counter-2" } });
  return {
    type: "environment", id: "kitchen",
    entries: [{
      type: "place", id: "run",
      content: AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width, depth: 4 }, pieces,
      }),
    }],
  };
}

function finishedBlock(width: number, height: number, depth: number): IAutoMoviePartLeaf {
  const leaf = block(width, height, depth, { base: port(0, -height / 2, 0, "base") });
  return { ...leaf, element: { ...leaf.element, color: "#867a69", roughness: 0.6 } };
}

function appliance(width: number): IAutoMoviePartUse {
  return AutoMovieArchetypePart.use(finishedBlock(width, 1, 0.5), {
    slot: { demand: { mount: "base" } },
  });
}

test("resolves each keyed room placement after rotating, editing, replacing and restoring a gym", () => {
  const piece = AutoMovieArchetypePart.leaf({
    ...block(0.25, 0.5, 0.125, { base: port(0, 0, 0, "base") }),
    sites: { grip: { frame: frame(0, 0.25, 0), surface: { type: "round", radius: 0.05 } } },
  });
  const build = (stations: number, reversed: boolean, replace: boolean) => {
    const keys = Array.from({ length: stations }, (_, i) => `station-${i + 1}`);
    const room = weightsRoom({
      keys: reversed ? keys.reverse() : keys,
      relation: { type: "chain", first: frame(-1.5 * (stations - 1), 0, 0), step: frame(3, 0, 0) },
    }, piece, piece, 0.75);
    const space = AutoMovieEnvironmentSpace.compose({
      id: "club", places: [], children: [{
        name: "weights", frame: { xyz: [7, 2, 3], xyzw: [0, 1, 0, 0] },
        space: room,
      }],
    });
    let visits = 0;
    const taken = ["weights", "stations", "station-2", "dumbbell-left"];
    const made = requireFixture(AutoMovieGeometryModel.resolvePartSpace({
      space, replacedPaths: replace ? [taken] : [],
      assembleUse: () => { ++visits; return undefined; },
    }));
    assert.equal(visits, stations * 3);
    assert.equal(made.occurrences.length, stations * 3);
    assert.deepEqual(made.replacedPaths, replace ? [taken] : []);
    const obstacles = new Map(made.staticParts.map((part) => [part.id, part]));
    assert.equal(obstacles.size, stations * 3 - Number(replace));
    const paths = new Map(made.occurrences.map((one) => [JSON.stringify(one.path), one]));
    for (let i = 1; i <= stations; ++i) {
      for (const [group, offset] of [["bench", 0], ["dumbbell-left", 0.75], ["dumbbell-right", -0.75]] as const) {
        const key = JSON.stringify(["weights", "stations", `station-${i}`, group]);
        const item = paths.get(key)!;
        const x = 7 - (reversed ? -3 : 3) * (i - (stations + 1) / 2) - offset;
        assert.deepEqual(item.partFrame.xyz, [x, 2, 3]);
        assert.ok(item.compiled.sites.grip);
        const active = !replace || group !== "dumbbell-left" || i !== 2;
        assert.equal(item.activeStatic, active);
        const obstacle = obstacles.get(`${key}:${item.compiled.scene.parts[0]!.id}`);
        assert.equal(obstacle !== undefined, active);
        if (active) assert.deepEqual(obstacle!.transform!.translation, { x, y: 2, z: 3 });
      }
    }
    return made.staticParts;
  };
  for (const count of [2, 8, 16]) {
    const cold = build(count, false, false);
    build(count, true, true);
    assert.deepEqual(build(count, false, false), cold);
  }
});

test("resolves each keyed room placement with independent sites, drawings and world bounds", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const cube = AutoMovieArchetypePart.leaf({
      ...block(0.25, 0.25, 0.25, { base: port(0, 0, 0, "base") }),
      sites: { top: { frame: frame(0, 0.125, 0), surface: { type: "round", radius: 0.1 } } },
    });
    const gym = weightsRoom({
      keys: ["station-1", "station-2"],
      relation: { type: "chain", first: frame(-2, 0, 0), step: frame(4, 0, 0) },
    }, cube, cube, 1);
    const row = (name: string, key: string, x: number, z: number) => ({
      name, frame: frame(x, 0, z),
      part: { part: cube, copies: [-2, 2].map((at, i) => ({
        key: key + "-" + (i + 1),
        frame: key === "table" ? frame(at, 0, 0) : frame(0, 0, at),
      })) },
    });
    const cafe = AutoMovieEnvironmentRoom.roomSpace({
      id: "cafe", pieces: [
        { name: "counter", part: cube, frame: frame(0, 0, -3) },
        row("tables", "table", 0, 0), row("chairs-near", "table", 0, 1),
        row("chairs-far", "table", 0, -1), row("chairs-left", "table", 1, 0),
        row("chairs-right", "table", -1, 0),
      ],
    });
    const office = AutoMovieEnvironmentRoom.roomSpace({
      id: "office", pieces: [
        { name: "filing", part: cube, frame: frame(-3, 0, 0) },
        { name: "bookcase", part: cube, frame: frame(3, 0, 0) },
        row("desks", "desk", 0, 0), row("chairs", "desk", 0, 1),
      ],
    });
    const space = AutoMovieEnvironmentSpace.compose({
      id: "complex", places: [],
      children: [gym, cafe, office].map((room, i) => ({
        name: room.id, space: room, frame: { xyz: [20 * i, 3, 5], xyzw: [0, 1, 0, 0] },
      })),
    });
    const env = compiler.environment;
    const environment = requireFixture(env.compile({
      type: "environment", id: "rooms", entries: [], space,
    }));
    const drawings = requireFixture(env.display(environment));
    const drawn = new Set(drawings.map(({ placement }) => placement));
    const placed = new Map(environment.placements.map((p) => [JSON.stringify(p.path), p]));
    assert.equal(placed.size, 23);
    assert.equal(drawn.size, 23);
    for (const i of [1, 2]) {
      const axis = i === 1 ? -2 : 2;
      for (const [room, group, key, x, z] of [
        ["gym", "bench", "station", -axis, 5],
        ["gym", "dumbbell-left", "station", -axis - 1, 5],
        ["gym", "dumbbell-right", "station", -axis + 1, 5],
        ["cafe", "tables", "table", 20 - axis, 5],
        ["cafe", "chairs-near", "table", 20 - axis, 4],
        ["cafe", "chairs-far", "table", 20 - axis, 6],
        ["cafe", "chairs-left", "table", 19 - axis, 5],
        ["cafe", "chairs-right", "table", 21 - axis, 5],
        ["office", "desks", "desk", 40, 5 - axis],
        ["office", "chairs", "desk", 40, 4 - axis],
      ] as const) {
        const path = room === "gym"
          ? [room, "stations", `${key}-${i}`, group] as const
          : [room, group, `${key}-${i}`] as const;
        const item = placed.get(JSON.stringify(path));
        assert.ok(item?.bounds && drawn.has(item.id));
        assert.deepEqual(item.bounds.min, { x: x - 0.125, y: 2.875, z: z - 0.125 });
        assert.deepEqual(item.bounds.max, { x: x + 0.125, y: 3.125, z: z + 0.125 });
        const top = requireFixture(env.anchor({ environment, path: [...path, "top"] }));
        assert.deepEqual(top.frame.position, { x, y: 3.125, z });
      }
    }
  } finally {
    compiler.close();
  }
});

test("lays a kitchen by the size of supplied parts", () => {
  using compiler = new AutoMovieCompiler();
  const names = ["refrigerator", "counter-1", "range", "counter-2", "sink"];
  const read = (
    wall: number, fridge: number, range: number, edges: readonly number[],
    first?: "sink" | "counter-2", missing?: number,
  ) => {
    const declaration = kitchenRun(
      wall, appliance(fridge), appliance(0.9), appliance(range),
      edges.length === 6 ? appliance(0.8) : undefined,
    );
    const result = compiler.environment.compile(declaration);
    assert.deepEqual(result.warnings ?? [], []);
    if (first === undefined) requireFixture(result);
    else {
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ kind, path, severity }) => [kind, path, severity]), [
        ["placement", first === "sink"
          ? "$.entries.run.content.pieces.sink"
          : '$.entries.run.content.pieces["counter-2"]', "error"],
      ]);
      const [error] = result.errors;
      assert.ok(error!.reason.includes('Wall "-z"'));
      assert.ok(error!.reason.includes(`first nonfitting piece "${first}"`));
      assert.ok(typeof error!.value === "number" && missing !== undefined);
      assert.ok(nclose(error!.value, missing, 0.005 * missing));
    }
    assert.ok(result.value);
    const { placements } = result.value;
    const drawn = requireFixture(compiler.environment.display(result.value));
    assert.deepEqual(drawn.map(({ placement }) => placement).sort(), placements.map(({ id }) => id).sort());
    assert.deepEqual(placements.map(({ path }) => path), names.slice(0, edges.length - 1).map((id) => ["run", id]));
    for (const [i, { bounds }] of placements.entries()) {
      assert.ok(bounds);
      const allowance = 0.005 * (edges[i + 1]! - edges[i]!);
      assert.ok(nclose(bounds.min.x, edges[i]!, allowance));
      assert.ok(nclose(bounds.max.x, edges[i + 1]!, allowance));
      assert.ok(nclose(bounds.min.z, -2, 0.005 * 0.5));
      assert.equal(bounds.min.y, 0);
      if (i > 0) assert.ok(nclose(bounds.min.x, placements[i - 1]!.bounds!.max.x, allowance));
    }
    return placements.map(({ frame }) => frame);
  };
  const original = read(4, 0.8, 0.76, [-2, -1.2, -0.3, 0.46, 1.36, 2.16], "sink", 0.16);
  read(4, 1.5, 0.76, [-2, -0.5, 0.4, 1.16, 2.06, 2.86], "counter-2", 0.86);
  const wider = read(4, 0.8, 1, [-2, -1.2, -0.3, 0.7, 1.6, 2.4], "sink", 0.4);
  assert.deepEqual(wider.slice(0, 2), original.slice(0, 2));
  assert.deepEqual(read(4, 0.8, 0.76, [-2, -1.2, -0.3, 0.46, 1.36, 2.16], "sink", 0.16), original);
  assert.deepEqual(read(4, 0.8, 0.76, [-2, -1.2, -0.3, 0.46, 1.36]), original.slice(0, 4));
  read(5, 1.5, 0.76, [-2.5, -1, -0.1, 0.66, 1.56, 2.36]);
});

test("binds a replacement kitchen appliance and both counters to their explicit widths", () => {
  using compiler = new AutoMovieCompiler();
  for (const scale of [1, 2, 1]) {
    const room = requireFixture(compiler.environment.compile(kitchenRun(
      8 * scale, appliance(1.5 * scale), appliance(scale), appliance(0.75 * scale), appliance(1.25 * scale),
    )));
    const edges = [-4, -2.5, -1.5, -0.75, 0.25, 1.5];
    assert.deepEqual(room.placements.map(({ path }) => path[1]),
      ["refrigerator", "counter-1", "range", "counter-2", "sink"]);
    for (const [i, { bounds }] of room.placements.entries()) {
      const allowance = 0.005 * (edges[i + 1]! - edges[i]!);
      assert.ok(nclose(bounds!.min.x / scale, edges[i]!, allowance));
      assert.ok(nclose(bounds!.max.x / scale, edges[i + 1]!, allowance));
    }
  }
});

test("keeps the keys of lockers along a wall when a middle group goes", () => {
  using compiler = new AutoMovieCompiler();
  const locker = appliance(0.75);
  const tall = AutoMovieArchetypePart.use(finishedBlock(0.75, 1.5, 0.5), { slot: { demand: { mount: "base" } } });
  const layout = (keys: readonly string[], replace = false, owner = compiler) => {
    const room = requireFixture(owner.environment.compile({
      type: "environment", id: "corridor",
      entries: [{
        type: "place", id: "row",
        content: AutoMovieEnvironmentRoom.furnishedRoom({
          room: { type: "size", width: 4, depth: 2 },
          rows: [{
            id: "locker", keys, wall: "-z", along: { align: "start" }, lead: "case",
            ...(replace && { byKey: { b: { case: tall } } }),
            pieces: [{ id: "case", model: locker, relation: { type: "at", at: { x: 0, z: 0 } } }],
          }],
        }),
      }],
    }));
    const edges = [-2, -1.25, -0.5, 0.25];
    const ids = keys.map((key) => `corridor/row/locker-${key}`);
    assert.deepEqual(room.placements.map(({ id }) => id), ids);
    const drawings = requireFixture(owner.environment.display(room));
    assert.deepEqual(drawings.map(({ placement }) => placement).sort(), [...ids].sort());
    for (const [i, { bounds }] of room.placements.entries()) {
      assert.ok(nclose(bounds!.min.x, edges[i]!, 0.005 * 0.75));
      assert.ok(nclose(bounds!.max.x, edges[i + 1]!, 0.005 * 0.75));
      assert.ok(nclose(bounds!.max.y - bounds!.min.y, replace && keys[i] === "b" ? 1.5 : 1, 1e-9));
    }
    return room.placements.map(({ path, frame, bounds }) => ({ path, frame, bounds }));
  };
  const a = ["row", "locker-a"];
  const b = ["row", "locker-b"];
  const c = ["row", "locker-c"];
  const all = ["a", "b", "c"];
  const original = layout(all);
  assert.deepEqual(original.map(({ path }) => path), [a, b, c]);
  const changed = layout(all, true);
  assert.deepEqual(changed[0], original[0]);
  assert.deepEqual(changed[2], original[2]);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(layout(all, true, fresh), changed);
  assert.deepEqual(layout(["a", "c"]).map(({ path }) => path), [a, c]);
  assert.deepEqual(layout(["c", "a"]).map(({ path }) => path), [c, a]);
  assert.deepEqual(layout(["c", "b", "a"], true).map(({ path }) => path), [c, b, a]);
  assert.deepEqual(layout([]), []);
  assert.deepEqual(layout(["a"]).map(({ path }) => path), [a]);
  assert.deepEqual(layout(all), original);
});

for (const count of [8, 16])
  test(`assembles each definition once for ${count} keyed gym stations`, () => {
    const keys = Array.from({ length: count }, (_, i) => "bay-" + i);
    const bench = finishedBlock(0.5, 0.5, 1);
    const weight = finishedBlock(0.25, 0.25, 0.25);
    const larger = finishedBlock(0.75, 0.5, 1);
    const replacement = weightStation(larger, weight, 0.75);
    let assemblies = 0;
    let requests = 0;
    let layouts = 0;
    const session = () => new AutoMovieCompiler({
      observe({ name, type }) {
        if (name === "partModel.space" && type === "execute") ++layouts;
        if (name !== "partModel.assembleUse") return;
        if (type === "execute") ++assemblies;
        if (type === "execute" || type === "reuse") ++requests;
      },
    });
    const run = (compiler: AutoMovieCompiler, members: readonly string[], start: number, edit: boolean) => {
      const space = weightsRoom({
        keys: members,
        relation: { type: "chain", first: frame(start, 0, 0), step: frame(2, 0, 0) },
        ...(edit && { byKey: { "bay-1": { space: replacement } } }),
      }, bench, weight, 0.75);
      const result = compiler.environment.compile({ type: "environment", id: "club", entries: [], space });
      const room = requireFixture(result);
      assert.deepEqual(result.warnings ?? [], []);
      const actual = room.placements.map(({ path, bounds }) => [path, bounds!.min.x, bounds!.max.x]);
      assert.deepEqual(actual, members.flatMap((key, index) => {
        const x = start + index * 2;
        const half = edit && key === "bay-1" ? 0.375 : 0.25;
        return [
          [["stations", key, "bench"], x - half, x + half],
          [["stations", key, "dumbbell-left"], x + 0.625, x + 0.875],
          [["stations", key, "dumbbell-right"], x - 0.875, x - 0.625],
        ];
      }));
      return actual;
    };
    using compiler = session();
    const original = run(compiler, keys, 0, false);
    assert.equal(assemblies, 2);
    assert.equal(layouts, 1);
    assert.ok(requests <= 3 * count);
    requests = 0;
    assert.deepEqual(run(compiler, keys, 0, false), original);
    assert.deepEqual([assemblies, layouts, requests], [2, 1, 0]);
    run(compiler, keys, 0, true);
    assert.equal(assemblies, 3);
    assert.equal(layouts, 2);
    assert.ok(requests <= 3 * count);
    assert.deepEqual(run(compiler, keys, 0, false), original);
    assert.equal(assemblies, 3);
    // Each separate session must assemble the very same definitions again.
    assemblies = 0;
    assert.deepEqual(keys.flatMap((key, i) => {
      using cold = session();
      return run(cold, [key], i * 2, false);
    }), original);
    assert.ok(assemblies > 2);
  });

test("an invalid station count leaves the independent lamp standing", () => {
  using compiler = new AutoMovieCompiler();
  const unit = block(0.25, 0.25, 0.25, {});
  const lamp = AutoMovieEnvironmentSite.placement({ name: "lamp", use: unit, frame: frame(3, 0, 3) });
  for (const count of [1.5, -1, 4_294_967_296, 0, 1]) {
    const space = weightsRoom({ count, relation: { type: "chain", step: frame(2, 0, 0) } }, unit, unit, 0.75);
    const result = compiler.environment.compile({
      type: "environment", id: "club", entries: [], space: { ...space, places: [lamp] },
    });
    if (count === 0 || count === 1) requireFixture(result);
    else {
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map(({ kind, path, value }) => [kind, path, value]), [
        ["range", "$.space.children[0].repeat.count", count],
      ]);
    }
    assert.ok(result.value);
    const { placements } = result.value;
    assert.equal(placements.length, count === 1 ? 4 : 1);
    assert.deepEqual(placements[0]!.path, ["lamp"]);
    assert.equal(requireFixture(compiler.environment.display(result.value)).length, placements.length);
  }
});

/** Carry a body from one place to another at an even speed, without turning it. */
function carry(
  body: string,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  seconds: number,
  [x, y, z, w]: readonly [number, number, number, number] = IDENTITY_QUAT,
): IAutoMovieStagingGroup {
  const [vx, vy, vz] = to.map((one, i) => (one - from[i]!) / seconds);
  return {
    type: "group",
    id: `carry-${body}`,
    statements: [
      { type: "instant", id: "begin", at: { type: "second", second: 0 } },
      { type: "instant", id: "finish", at: { type: "second", second: seconds } },
      {
        type: "path",
        id: "way",
        during: {
          type: "interval",
          from: { type: "instant", id: "begin" },
          to: { type: "instant", id: "finish" },
        },
        pace: { type: "keyed" },
        course: {
          type: "points",
          in: { type: "world" },
          frame: { type: "body", body },
          attitude: {
            type: "keyed",
            keys: ["begin", "finish"].map((id) => ({
              at: { type: "instant", id },
              rotation: { x, y, z, w },
            })),
          },
          points: ([["begin", from], ["finish", to]] as const).map(
            ([id, place]) => ({
              at: { type: "instant", id },
              place: { x: place[0], y: place[1], z: place[2] },
              velocity: { x: vx!, y: vy!, z: vz! },
            }),
          ),
        },
      },
    ],
  };
}

test("checks signed leaf swing, changing clear passage polygon and blocked carried-object clearance across adjacent floors", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const cube = (size: number): IAutoMoviePartLeaf =>
      block(size, size, size, {
        middle: port(0, 0, 0),
        side: port(0, 0, -size / 2, "support"),
        back: port(0, 0, size / 2, "base"),
      });
    const models: readonly IAutoMoviePartModel[] = [
      AutoMovieArchetypePart.model(
        "two-leaf-door",
        AutoMovieArchetypePart.use(
          AutoMovieArchetypePanel.doubleSwing({
            openingWidth: 1.2,
            leafHeight: 1.4,
            bottomGap: 0.5,
            thickness: 0.04,
          }),
        ),
      ),
      AutoMovieArchetypePart.model("porter", AutoMovieArchetypePart.use(cube(0.36))),
      AutoMovieArchetypePart.model("cargo", AutoMovieArchetypePart.use(cube(0.4))),
      AutoMovieArchetypePart.model("post", AutoMovieArchetypePart.use(cube(0.2))),
    ];
    requireFixture(compiler.parts.replace(models));
    const ref = (id: string): IAutoMovieCompilerReference<"part-model"> => ({
      type: "reference",
      target: "part-model",
      id,
    });
    const GROUND = ["house", "ground", "doorway"] as const;
    const UPPER = ["house", "upper", "doorway"] as const;
    const space: IAutoMoviePartSpace = AutoMovieEnvironmentStructure.building({
      id: "duplex",
      buildingId: "house",
      seed: 7,
      building: twoFloorBuildingProps(),
      openings: [GROUND, UPPER].map((path) =>
        AutoMovieEnvironmentSite.opening({
          path,
          use: ref("two-leaf-door"),
          mount: "mount",
          width: 1.2,
          height: 2.1,
          passage: "passage",
          controls: ["leftSwing", "rightSwing"],
        }),
      ),
    });

    // The way below the leaves is 0.5 m high. Over it the closed leaves of 0.593 m leave 0.014 m in
    // the 1.2 m, and an open one covers its 0.04 m.
    for (const path of [GROUND, UPPER])
      for (const [state, width] of [
        [{}, 0.014],
        [{ leftSwing: 90 }, 0.567],
        [{ leftSwing: -90 }, 0.567],
        [{ leftSwing: 90, rightSwing: -90 }, 1.12],
      ] as const) {
        const read: number = passageArea(
          requireFixture(compiler.parts.passage(space, path, state)),
        );
        assert.ok(
          nclose(read, 1.2 * 0.5 + width * 1.4, 1e-9),
          `${path[1]} ${JSON.stringify(state)}: ${read}`,
        );
      }

    // The upper door opens in half a second, and its left leaf goes to the other side after 1.5 s.
    // The porter passes it at 1 s with the cargo at its side, and the stray passes the door below.
    const turns: readonly (readonly [string, number, number, number])[] = [
      ["shut", 0, 0, 0],
      ["open", 0.5, 90, -90],
      ["passed", 1.5, 90, -90],
      ["turned", 2, -90, -90],
      ["last", 2.5, -90, -90],
    ];
    const standing = (
      id: string,
      model: string,
      at: readonly [number, number, number],
    ): IAutoMovieStagingBody => ({
      id,
      fixed: true,
      rig: ref(model),
      start: {
        in: { type: "world" },
        place: {
          position: { x: at[0], y: at[1], z: at[2] },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    });
    const play = requireFixture(
      compiler.parts.scene({
        space,
        bodies: [
          {
            id: "door",
            fixed: true,
            rig: ref("two-leaf-door"),
            replaces: { path: UPPER, iterations: [] },
          },
          standing("porter", "porter", [4, 4.6, 2]),
          standing("stray", "porter", [4, 1.2, 2]),
          // Beyond the wall, where the left leaf stands when it is open to +90 degrees.
          standing("post", "post", [6.3, 4.6, 1.424]),
          { id: "cargo", fixed: false, rig: ref("cargo") },
        ],
        bindings: [],
        attachments: [
          {
            during: {
              type: "interval",
              from: { type: "instant", id: "carry-porter/begin" },
              to: { type: "instant", id: "carry-porter/finish" },
            },
            support: { body: "porter", port: "side" },
            base: { body: "cargo", port: "back" },
          },
        ],
        statements: [
          {
            type: "group",
            id: "leaves",
            statements: [
              ...turns.map(([id, second]) => ({
                type: "instant" as const,
                id,
                at: { type: "second" as const, second },
              })),
              {
                type: "keys",
                id: "turn",
                body: "door",
                pace: { type: "keyed" },
                keys: turns.map(([id, , left, right]) => ({
                  at: { type: "instant", id },
                  values: [
                    { of: "leftSwing", value: left },
                    { of: "rightSwing", value: right },
                  ],
                })),
              },
            ],
          },
          carry("porter", [4, 4.6, 2], [9, 4.6, 2], 2.5),
          carry("stray", [4, 1.2, 2], [9, 1.2, 2], 2.5),
        ],
        seconds: 2.5,
        body: "door",
        request: { ports: [], controls: ["leftSwing", "rightSwing"] },
      }),
    );
    try {
      const verdict = (
        path: readonly string[],
        bodies: readonly string[],
        gap: number,
        [from, to]: readonly [number, number] = [0, 2.5],
      ) =>
        requireFixture(
          play.clearance({ path, bodies, from, to, gap }),
        );
      // The porter keeps 0.376 m from each open leaf, whose near face is 0.556 m off the middle.
      assert.equal(verdict(UPPER, ["porter"], 0.3).type, "clear");
      const near = verdict(UPPER, ["porter"], 0.4);
      assert.ok(near.type === "blocked", JSON.stringify(near));
      assert.ok(nclose(near.gapUpperBound, 0.376, 1e-3), `${near.gapUpperBound}`);
      // The cargo reaches 0.58 m off the middle, into the left leaf.
      const loaded = verdict(UPPER, ["porter", "cargo"], 0);
      assert.ok(loaded.type === "blocked", JSON.stringify(loaded));
      assert.deepEqual(loaded.pair, ["cargo", "door"]);
      assert.ok(loaded.gapUpperBound < 0);
      // The door of the other floor is shut.
      const below = verdict(GROUND, ["stray"], 0);
      assert.ok(below.type === "blocked", JSON.stringify(below));
      assert.deepEqual(below.pair, ["stray", GROUND.join("/")]);
      // +90 degrees swing the left leaf through the wall to the post, and -90 to the other room.
      assert.equal(verdict(UPPER, ["post"], 0, [0.5, 1.5]).type, "blocked");
      assert.equal(verdict(UPPER, ["post"], 0.05, [2, 2.5]).type, "clear");
    } finally {
      play.close();
    }
  } finally {
    compiler.close();
  }
});

test("verifies staged ride car replacement removes its static obstacle during scene playback", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const carRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: "coaster-car",
    };
    requireFixture(
      compiler.parts.replace([
        AutoMovieArchetypePart.model(
          "coaster-car",
          AutoMovieArchetypePart.use(AutoMovieArchetypeCoasterCar.part({ mass: 320 })),
        ),
        AutoMovieArchetypePart.model(
          "gate",
          AutoMovieArchetypePart.use(
            AutoMovieArchetypePart.frame(
              { mount: port(0, 0, 0, "base") },
              {
                passage: {
                  frame: frame(0, 0, 0),
                  surface: { type: "rectangle", width: 2, depth: 0.15 },
                  width: 2,
                  height: 2.1,
                },
              },
            ),
          ),
        ),
        AutoMovieArchetypePart.model(
          "inspector",
          AutoMovieArchetypePart.use(block(0.2, 0.2, 0.2, { middle: port(0, 0, 0) })),
        ),
      ]),
    );
    // The car stands in the open gate of its station and faces +X, a quarter turn about +Y.
    const facing = [0, Math.SQRT1_2, 0, Math.SQRT1_2] as const;
    const park: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "park",
      places: [],
      children: [
        {
          name: "coaster",
          frame: frame(10, 0, 0),
          space: AutoMovieEnvironmentRide.trackedRideSpace({
            id: "coaster",
            path: {
              points: [
                { x: 0, y: 0, z: 2 },
                { x: 8, y: 0, z: 2 },
              ],
              join: "straight",
            },
            rail: { gauge: 1.2, width: 0.1, height: 0.12 },
            platform: { length: 3, width: 1.5, thickness: 0.18 },
            layout: twoRoomLayout(2, 2.1),
            openings: [
              AutoMovieEnvironmentSite.opening({
                path: ["house", "ground", "doorway"],
                use: { type: "reference", target: "part-model", id: "gate" },
                mount: "mount",
                width: 2,
                height: 2.1,
                passage: "passage",
                controls: [],
              }),
            ],
            cars: [
              {
                id: "lead",
                part: carRef,
                rest: 4,
              },
            ],
          }),
        },
      ],
    });
    const verdict = (staged: boolean) => {
      const play = requireFixture(
        compiler.parts.scene({
          space: park,
          bodies: [
            {
              id: "inspector",
              fixed: true,
              rig: { type: "reference", target: "part-model", id: "inspector" },
              start: {
                in: { type: "world" },
                place: {
                  position: { x: 11, y: 0.6, z: 2 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
            },
            ...(staged
              ? [
                  {
                    id: "leadCar",
                    fixed: true,
                    rig: carRef,
                    replaces: { path: ["coaster", "lead"], iterations: [] },
                  } satisfies IAutoMovieStagingBody,
                ]
              : []),
          ],
          bindings: [],
          attachments: [],
          statements: [
            carry("inspector", [11, 0.6, 2], [16, 0.6, 2], 2.5),
            ...(staged
              ? [carry("leadCar", [14, 0, 2], [17, 0, 2], 2.5, facing)]
              : []),
          ],
          seconds: 2.5,
          body: "inspector",
          request: { ports: ["middle"], controls: [] },
        }),
      );
      try {
        return requireFixture(
          play.clearance({
            path: ["coaster", "house", "ground", "doorway"],
            bodies: ["inspector"],
            from: 0,
            to: 2.5,
            gap: 0.3,
          }),
        );
      } finally {
        play.close();
      }
    };
    // The inspector follows through the gate at the height of the seat.
    const resting = verdict(false);
    assert.ok(resting.type === "blocked", JSON.stringify(resting));
    assert.deepEqual(resting.pair, ["inspector", "coaster/lead"]);
    const away = verdict(true);
    assert.equal(away.type, "clear", JSON.stringify(away));
  } finally {
    compiler.close();
  }
});

test("keeps a nested ride route and its stops through a missing stop report and its repair", () => {
  const ride = boardingRide("bend", 0.1, true);
  const space = rideInPark(ride);
  const way = ride.ways![0]!;
  const missing = rideInPark({ ...ride, ways: [{ ...way, stops: way.stops!.slice(1) }] });
  const read = (compiler: AutoMovieCompiler, edited: boolean) => {
    const built = compiler.environment.compile({
      type: "environment", id: "park", entries: [], space: edited ? missing : space,
    });
    const errors = built.success ? [] : built.errors;
    assert.equal(built.success, !edited, JSON.stringify(errors));
    if (edited) {
      const locations = errors.flatMap((error) => [error, ...(error.causes ?? [])])
        .filter(({ kind }) => kind === "reference").map(({ path }) => path);
      assert.deepEqual(locations, ["$.space.children[0].space.places[2].atStop.stop"]);
    }
    assert.ok(built.value);
    const sibling = requireFixture(compiler.environment.anchor({
      environment: built.value, path: ["line", "stops/end", "top"],
    }));
    return { sibling: sibling.frame, errors, warnings: built.warnings };
  };
  const compiler = new AutoMovieCompiler();
  const fresh = new AutoMovieCompiler();
  try {
    const before = read(compiler, false);
    const changed = read(compiler, true);
    assert.deepEqual(changed.sibling, before.sibling);
    assert.deepEqual(changed, read(fresh, true));
    assert.deepEqual(read(compiler, false), before);
  } finally {
    fresh.close();
    compiler.close();
  }
});

test("reports signed doorway dimensions before cutting", () => {
  const path = ["house", "ground", "doorway"] as const;
  const installation = {
    path, use: framelessDoubleOpening(1.2, 2.1, 0.04), mount: "mount",
    passage: "passage", controls: ["leftSwing", "rightSwing"],
  };
  const room = (width: number, height: number, polygon = false) =>
    AutoMovieEnvironmentSpace.compose({
      id: "room", layout: twoRoomLayout(1.2, 2.1), places: [],
      openings: [polygon
        ? AutoMovieEnvironmentSite.opening({
            ...installation, cut: [[-0.6, 0], [-0.6, 2.1], [0.6, 2.1], [0.6, 0]],
          })
        : AutoMovieEnvironmentSite.opening({ ...installation, width, height })],
    });
  const neighbor = room(1.2, 2.1, true);
  const wing = (width: number, height: number) => AutoMovieEnvironmentSpace.compose({
    id: "wing", places: [], children: [
      { name: "west", frame: frame(-5, 0, 0), space: room(width, height) },
      { name: "east", frame: frame(5, 0, 0), space: neighbor },
    ],
  });
  const compiler = new AutoMovieCompiler();
  try {
    const valid = wing(1.2, 2.1);
    const open = { leftSwing: 90, rightSwing: -90 };
    const read = (space: IAutoMoviePartSpace, side: string) =>
      compiler.parts.passage(space, [side, ...path], open);
    const initial = read(valid, "west");
    assert.ok(nclose(passageArea(requireFixture(initial)), 1.16 * 2.1, 1e-9));

    const east = read(valid, "east");
    assert.ok(nclose(passageArea(requireFixture(east)), 1.16 * 2.1, 1e-9));
    for (const width of [1.2, 0, -1.2]) for (const height of [2.1, 0, -2.1]) {
      if (width > 0 && height > 0) continue;
      const space = wing(width, height);
      const resolved = AutoMovieGeometryModel.resolvePartSpace({ space });
      assert.ok(!resolved.success && resolved.value);
      const cut = ["children", 0, "space", "openings", 0, "cut"];
      assert.deepEqual(resolved.errors.map(({ kind, segments }) => [kind, ...segments]), [
        ...(width <= 0 ? [["range", ...cut, "width"]] : []),
        ...(height <= 0 ? [["range", ...cut, "height"]] : []),
      ]);
      const refused = read(space, "west");
      assert.ok(!refused.success && refused.value === null);
      const retained = read(space, "east");
      assert.ok(!retained.success);
      assert.deepEqual(retained.value, east.value);
      assert.deepEqual(read(valid, "west"), initial);
      assert.deepEqual(read(valid, "east"), east);
    }
  } finally {
    compiler.close();
  }
});
