import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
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
  IAutoMovieStagingBindings,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePanel } from "../models/architecture/building/AutoMovieArchetypePanel";
import { AutoMovieArchetypePart as A } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";
import { AutoMovieArchetypeEnvironmentRide } from "./AutoMovieArchetypeEnvironmentRide";
import { AutoMovieArchetypeSpace } from "./AutoMovieArchetypeSpace";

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
  return A.leaf({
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
  const installFrame = A.frame(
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
  return A.assemble({
    base: "install",
    uses: {
      install: A.use(installFrame),
      leftLeaf: A.use(leftLeaf),
      rightLeaf: A.use(rightLeaf),
    },
    joins: {
      leftSwing: A.hinge(
        A.ref("install", "leftJamb"),
        A.ref("leftLeaf", "hinge"),
        [-90, 90],
      ),
      rightSwing: A.hinge(
        A.ref("install", "rightJamb"),
        A.ref("rightLeaf", "hinge"),
        [-90, 90],
      ),
    },
    ports: { mount: A.ref("install", "mount") },
    sites: { passage: A.ref("install", "passage") },
    controls: {
      leftSwing: { joint: "leftSwing" },
      rightSwing: { joint: "rightSwing" },
    },
  });
}

/** A housing whose flange turns without end about +Y, with its mount 0.04 m above the middle of the housing. */
function serviceHub(): IAutoMoviePartModel {
  return A.model(
    "service-hub",
    A.use(
      A.assemble({
        base: "housing",
        uses: {
          housing: A.use(
            block(0.3, 0.04, 0.3, {
              foot: port(0, -0.02, 0, "base"),
              bearing: port(0, 0.02, 0, "support"),
            }),
          ),
          flange: A.use(
            block(0.12, 0.02, 0.12, {
              pivot: port(0, -0.01, 0, "base"),
              mount: port(0, 0.01, 0, "support"),
            }),
          ),
        },
        joins: {
          spin: A.hinge(
            A.ref("housing", "bearing"),
            A.ref("flange", "pivot"),
            "endless",
          ),
        },
        ports: {
          base: A.ref("housing", "foot"),
          mount: A.ref("flange", "mount"),
        },
        controls: { spin: { joint: "spin" } },
      }),
    ),
  );
}

/** A 2 kg wheel about +Y whose seat is the middle of its lower face. */
function detachableWheel(): IAutoMoviePartModel {
  return A.model(
    "detachable-wheel",
    A.use(
      A.leaf({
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

/** Two-room building layout reserving one bare wall opening between hall and study. */
function twoRoomLayout(
  openingWidth: number,
  openingHeight: number,
): IAutoMovieEnvironmentDeclaration {
  return AutoMovieArchetypeEnvironment.create({
    id: "room-layout",
    seed: 1,
    entries: [
      {
        id: "house",
        type: "place",
        content: AutoMovieArchetypeEnvironment.building(undefined, {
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
    const compiledLayout = requireArchetypeFixture(
      compiler.environment.compile(layout),
    );
    const doorwayAnchor = requireArchetypeFixture(
      compiler.environment.anchor({
        environment: compiledLayout,
        path: ["house", "ground", "doorway"],
      }),
    );
    assert.equal(nclose(doorwayAnchor.frame.position.x, 4, 1e-9), true);
    assert.equal(nclose(doorwayAnchor.frame.position.y, 0, 1e-9), true);
    assert.equal(nclose(doorwayAnchor.frame.position.z, 2, 1e-9), true);

    // 2. Frameless two-leaf opening assembly and independent hub/wheel models register with distinct identities.
    const doubleDoorModel: IAutoMoviePartModel = A.model(
      "frameless-double-door",
      A.use(framelessDoubleOpening(1.2, 2.1, 0.04)),
    );
    const hubModel: IAutoMoviePartModel = serviceHub();
    const wheelModel: IAutoMoviePartModel = detachableWheel();
    for (const model of [doubleDoorModel, hubModel, wheelModel])
      requireArchetypeFixture(compiler.add(model));

    assert.equal(
      requireArchetypeFixture(
        compiler.update(
          A.model(
            "frameless-double-door",
            A.use(framelessDoubleOpening(1.2, 2.1, 0.04)),
          ),
        ),
      ),
      false,
    );
    assert.equal(
      requireArchetypeFixture(
        compiler.update(
          A.model(
            "frameless-double-door",
            A.use(framelessDoubleOpening(1.4, 2.1, 0.04)),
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
      use: A.use(doorRef),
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
    const room: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "workshop-room",
      layout,
      places: [
        { name: "benchHub", frame: frame(1.5, 0, 2), use: A.use(hubRef) },
      ],
      openings: [opening],
    });
    const wing: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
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
      A.use(room);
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

// Open until AC26 lands compiler.parts.passage.
test.todo("evaluates nested room opening passage polygons independently for west and east occurrences");

test("attaches and releases the wheel on the hub interval while preserving spin and single ownership", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const hubModel: IAutoMoviePartModel = serviceHub();
    const wheelModel: IAutoMoviePartModel = detachableWheel();
    requireArchetypeFixture(compiler.parts.replace([hubModel, wheelModel]));
    const hubRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: hubModel.id,
    };

    // The hub hangs upside down, half a turn about +X, so that nothing is below the wheel it lets go.
    const bay: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "service-bay",
      places: [
        {
          name: "ceilingHub",
          frame: { xyz: [1.5, 2.5, 2], xyzw: [1, 0, 0, 0] },
          use: A.use(hubRef),
        },
      ],
    });
    const wing: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "twin-bay",
      places: [],
      children: [
        { name: "west", frame: frame(-5, 0, 0), space: bay },
        { name: "east", frame: frame(5, 0, 0), space: bay },
      ],
    });
    // The spin runs at 90 degrees per second through the release at 1 s.
    const play = requireArchetypeFixture(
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
        requireArchetypeFixture(play.world("serviceWheel", seconds, side));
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
      const hub = requireArchetypeFixture(play.world("westHub", 1.5));
      assert.equal(hub.support, undefined);
      near(hub.frame.xyz, [-3.5, 2.5, 2], 1e-6);
      const turned = requireArchetypeFixture(play.sample(1.5));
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
  const install = A.frame(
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
  const leaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth: thickness },
      material: "glass",
      weight: { type: "density", kgPerM3: 2500 },
    },
    ports: {
      carrier: { frame: { xyz: [0, 0, 0], xyzw: railQuat }, accepts: "base" },
    },
  });
  return A.assemble({
    base: "install",
    uses: { install: A.use(install), leaf: A.use(leaf) },
    joins: {
      open: A.slide(
        A.ref("install", "track"),
        A.ref("leaf", "carrier"),
        [0, width],
      ),
    },
    ports: { mount: A.ref("install", "mount") },
    sites: { passage: A.ref("install", "passage") },
    controls: { open: { joint: "open" } },
  });
}

/** Independent room ceiling fixture carrying a dimmable light output channel. */
function ceilingLamp(channelId: string): IAutoMoviePartAssembly {
  const lampBody: IAutoMoviePartLeaf = block(0.3, 0.08, 0.3, {
    mount: port(0, 0.04, 0, "base"),
  });
  return A.assemble({
    base: "body",
    uses: { body: A.use(lampBody) },
    joins: {},
    ports: { mount: A.ref("body", "mount") },
    controls: { dimmer: { channel: channelId } },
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
}): AutoMovieArchetypeEnvironment.IBuildingProps {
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
    const doubleDoorModel: IAutoMoviePartModel = A.model(
      "shared-two-leaf-door",
      A.use(
        AutoMovieArchetypePanel.doubleSwing({
          openingWidth: 1.2,
          leafHeight: 1.4,
          bottomGap: 0.5,
          thickness: 0.04,
        }),
      ),
    );
    const sliderModel: IAutoMoviePartModel = A.model(
      "user-slider",
      A.use(userSlidingOpening(1.4, 2.1, 0.04)),
    );
    const groundLampModel: IAutoMoviePartModel = A.model(
      "ground-lamp",
      A.use(ceilingLamp("groundLight")),
    );
    const upperLampModel: IAutoMoviePartModel = A.model(
      "upper-lamp",
      A.use(ceilingLamp("upperLight")),
    );
    for (const model of [
      doubleDoorModel,
      sliderModel,
      groundLampModel,
      upperLampModel,
    ])
      requireArchetypeFixture(compiler.add(model));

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
      AutoMovieArchetypeSpace.building({
        id: "duplex",
        buildingId: "house",
        seed: 7,
        building: twoFloorBuildingProps({ upperDoorWidth }),
        openings: [
          AutoMovieArchetypeSpace.opening({
            path: ["house", "ground", "doorway"],
            use: doubleDoorRef,
            mount: "mount",
            width: 1.2,
            height: 2.1,
            passage: "passage",
            controls: ["leftSwing", "rightSwing"],
          }),
          AutoMovieArchetypeSpace.opening({
            path: ["house", "upper", "doorway"],
            use: doubleDoorRef,
            mount: "mount",
            width: upperDoorWidth,
            height: 2.1,
            passage: "passage",
            controls: ["leftSwing", "rightSwing"],
          }),
          AutoMovieArchetypeSpace.opening({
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
          AutoMovieArchetypeSpace.placement(
            "groundLamp",
            { type: "reference", target: "part-model", id: groundLampModel.id },
            frame(3, 2.75, 2),
          ),
          AutoMovieArchetypeSpace.placement(
            "upperLamp",
            { type: "reference", target: "part-model", id: upperLampModel.id },
            frame(3, 6.15, 2),
          ),
        ],
      });

    // 2. Compose the two-floor building into an outer campus space with independent west & east buildings.
    const westBuilding: IAutoMoviePartSpace = buildFloorSpace(1.2);
    const eastBuilding: IAutoMoviePartSpace = buildFloorSpace(1.5);
    const campus: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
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
    assert.ok(westBuilding.layout !== undefined);
    assert.ok(eastBuilding.layout !== undefined);
    const compiledWest = requireArchetypeFixture(
      compiler.environment.compile(westBuilding.layout),
    );
    const compiledEast = requireArchetypeFixture(
      compiler.environment.compile(eastBuilding.layout),
    );

    const westGroundDoor = requireArchetypeFixture(
      compiler.environment.anchor({
        environment: compiledWest,
        path: ["house", "ground", "doorway"],
      }),
    );
    const westUpperDoor = requireArchetypeFixture(
      compiler.environment.anchor({
        environment: compiledWest,
        path: ["house", "upper", "doorway"],
      }),
    );
    const westSlider = requireArchetypeFixture(
      compiler.environment.anchor({
        environment: compiledWest,
        path: ["house", "ground", "serviceSlider"],
      }),
    );
    const westWindow = requireArchetypeFixture(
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

    const westLayer = requireArchetypeFixture(
      compiler.environment.spaceLayers(compiledWest),
    )[0]!;
    const eastLayer = requireArchetypeFixture(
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

    // Both floors are connected by the interior stair and keep distinct lighting placements.
    assert.ok(
      westLayer.connectors.some(
        ({ id, spaces }) =>
          id === "stairs/main" &&
          spaces.includes("ground/hall") &&
          spaces.includes("upper/hall"),
      ),
    );
    // Verify signed swing on shared AC32 doubleSwing and linear travel on user-provided slider via compiler.parts.
    requireArchetypeFixture(
      compiler.parts.replace([doubleDoorModel, sliderModel]),
    );
    const doorReader = requireArchetypeFixture(
      compiler.parts.prepare(doubleDoorModel.id, {
        ports: ["mount"],
        controls: ["leftSwing", "rightSwing"],
      }),
    );
    const sliderReader = requireArchetypeFixture(
      compiler.parts.prepare(sliderModel.id, {
        ports: ["mount"],
        controls: ["open"],
      }),
    );
    try {
      const swung = requireArchetypeFixture(
        doorReader.pose({ leftSwing: 90, rightSwing: 0 }),
      );
      assert.equal(nclose(swung.values.leftSwing!, 90, 1e-9), true);
      assert.equal(nclose(swung.values.rightSwing!, 0, 1e-9), true);
      const slid = requireArchetypeFixture(sliderReader.pose({ open: 1.0 }));
      assert.equal(nclose(slid.values.open!, 1.0, 1e-9), true);
    } finally {
      doorReader.close();
      sliderReader.close();
    }

    const groundLamp = westBuilding.places.find(
      ({ name }) => name === "groundLamp",
    );
    const upperLamp = westBuilding.places.find(
      ({ name }) => name === "upperLamp",
    );
    assert.ok(groundLamp !== undefined && upperLamp !== undefined);
    assert.notEqual(groundLamp.frame.xyz[1], upperLamp.frame.xyz[1]);
  } finally {
    compiler.close();
  }
});

test("reports an inconsistent stair connection and compiles after repair", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const broken: IAutoMoviePartSpace = AutoMovieArchetypeSpace.building({
      id: "broken-duplex",
      buildingId: "house",
      building: twoFloorBuildingProps({ stairTargetRoom: "missingRoom" }),
    });
    assert.ok(broken.layout !== undefined);
    const brokenResult = compiler.environment.compile(broken.layout);
    assert.equal(brokenResult.success, false);
    assert.ok(
      brokenResult.errors.some(({ path }) =>
        path.includes("entries.house.content.stairs.main"),
      ),
      JSON.stringify(brokenResult.errors),
    );

    const repaired: IAutoMoviePartSpace = AutoMovieArchetypeSpace.building({
      id: "repaired-duplex",
      buildingId: "house",
      building: twoFloorBuildingProps({ stairTargetRoom: "hall" }),
    });
    assert.ok(repaired.layout !== undefined);
    const repairedCompiled = requireArchetypeFixture(
      compiler.environment.compile(repaired.layout),
    );
    const layer = requireArchetypeFixture(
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

test("declares coasterCarPart and single-ownership trackedRideSpace inside a terrain space", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const bareCar: IAutoMoviePartAssembly =
      AutoMovieArchetypeEnvironmentRide.coasterCarPart();
    const restrainedCar: IAutoMoviePartAssembly =
      AutoMovieArchetypeEnvironmentRide.coasterCarPart({
        mass: 320,
        restraint: true,
        width: 1.3,
      });
    const customWheel: IAutoMoviePartLeaf = A.leaf({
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
      AutoMovieArchetypeEnvironmentRide.coasterCarPart({
        mass: 340,
        wheel: customWheel,
      });

    const carModel: IAutoMoviePartModel = A.model("coaster-car", A.use(bareCar));
    requireArchetypeFixture(compiler.add(carModel));
    assert.equal(
      requireArchetypeFixture(
        compiler.update(A.model("coaster-car", A.use(bareCar))),
      ),
      false,
    );
    assert.equal(
      requireArchetypeFixture(
        compiler.update(A.model("coaster-car", A.use(restrainedCar))),
      ),
      true,
    );
    assert.equal(
      requireArchetypeFixture(
        compiler.update(A.model("coaster-car", A.use(customCar))),
      ),
      true,
    );

    // Compile restrained and custom-wheel coaster cars through compiler.parts and verify mass & controls.
    requireArchetypeFixture(
      compiler.parts.replace([
        A.model("coaster-restrained", A.use(restrainedCar)),
        A.model("coaster-custom", A.use(customCar)),
      ]),
    );
    const restrainedProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "coaster-restrained" },
        { type: "properties" },
      ),
    );
    const customProps = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "coaster-custom" },
        { type: "properties" },
      ),
    );
    assert.ok(restrainedProps !== null && customProps !== null);
    assert.equal(nclose(restrainedProps.mass, 320, 1e-6), true);
    assert.equal(nclose(customProps.mass, 340, 1e-6), true);

    const carReader = requireArchetypeFixture(
      compiler.parts.prepare("coaster-restrained", {
        ports: ["base"],
        controls: ["frontLeftSpin", "restraint", "restraintRelease"],
      }),
    );
    try {
      // Lap bar is locked by `restraintLatch` while `restraintRelease` stays at rest (0).
      const locked = carReader.pose({ restraint: 45 });
      assert.equal(locked.success, false);
      assert.match(locked.errors[0]?.reason ?? "", /restraintLatch/);

      // Releasing `restraintRelease` unlocks the lap bar while wheel spin stays independent.
      const posed = requireArchetypeFixture(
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
      AutoMovieArchetypeEnvironmentRide.trackedRideSpace({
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
          { id: "lead", part: carRef, frame: frame(0, 0, 4), rest: 4 },
          { id: "tail", part: carRef, frame: frame(0, 0, 2), rest: 2 },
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
    const parkSpace: IAutoMoviePartSpace = AutoMovieArchetypeSpace.terrain({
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
        AutoMovieArchetypeSpace.placement("oak-1", parkTree, frame(4, 0, 6)),
      ],
      children: [{ name: "coaster", frame: frame(10, 0, 10), space: rideSpace }],
    });
    assert.ok(parkSpace.layout !== undefined);
    const compiledPark = requireArchetypeFixture(
      compiler.environment.compile(parkSpace.layout),
    );
    const padAnchor = requireArchetypeFixture(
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

test("composes all room-kit spaces, keyed repetitions, lift and passage spaces", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const customBench: IAutoMoviePartLeaf = block(0.4, 0.46, 1.3, {
      base: port(0, -0.23, 0, "base"),
    });
    const customDumbbell: IAutoMoviePartLeaf = block(0.3, 0.14, 0.14, {
      base: port(0, -0.07, 0, "base"),
    });

    const gym: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.gymSpace({
        id: "gym",
        bench: customBench,
        dumbbell: customDumbbell,
        stations: 3,
        aisle: 0.95,
        reach: 0.35,
      });
    const bedroom: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.bedroomSpace({
        id: "bedroom",
        width: 4.5,
        depth: 4.0,
        chestGap: 0.3,
      });
    const cafe: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.cafeSpace({
        id: "cafe",
        width: 6.0,
        depth: 5.0,
        tables: 2,
        aisle: 1.0,
        seats: ["front", "back", "left"],
      });
    const kitchenWithSink: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.kitchenSpace({
        id: "kitchen-sink",
        width: 5.0,
        depth: 3.5,
        counterHeight: 0.9,
        sink: block(0.8, 0.9, 0.65, { base: port(0, -0.45, 0, "base") }),
      });
    const kitchenNoSink: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.kitchenSpace({
        id: "kitchen-plain",
        width: 5.0,
        depth: 3.5,
        counterHeight: 0.9,
      });
    const living: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.livingRoomSpace({
        id: "living",
        width: 5.0,
        depth: 4.5,
        tableGap: 0.6,
      });
    const office: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.officeSpace({
        id: "office",
        width: 5.0,
        depth: 5.0,
        desks: 2,
        aisle: 1.0,
      });
    const customRoom: IAutoMoviePartSpace =
      AutoMovieArchetypeEnvironmentFurnishing.roomSpace({
        id: "gallery",
        pieces: [
          {
            name: "pedestal",
            part: block(0.6, 1.0, 0.6, { base: port(0, -0.5, 0, "base") }),
            frame: frame(0, 0, 0),
          },
        ],
        groups: [
          {
            name: "stools",
            part: block(0.4, 0.45, 0.4, { base: port(0, -0.225, 0, "base") }),
            frame: frame(0, 0, 1.5),
            copies: [
              { key: "west", frame: frame(-1, 0, 0) },
              { key: "east", frame: frame(1, 0, 0) },
            ],
          },
        ],
      });

    // Verify keyed copies & optional slot inclusion.
    const gymBench = gym.places.find(({ name }) => name === "bench");
    assert.deepEqual(
      gymBench?.use.copies?.map(({ key }) => key),
      ["station-1", "station-2", "station-3"],
    );
    assert.deepEqual(
      cafe.places.map(({ name }) => name),
      ["counter", "tables", "chairs-near", "chairs-far", "chairs-left"],
    );
    assert.equal(
      kitchenWithSink.places.some(({ name }) => name === "sink"),
      true,
    );
    assert.equal(
      kitchenNoSink.places.some(({ name }) => name === "sink"),
      false,
    );
    assert.deepEqual(
      bedroom.places.map(({ name }) => name),
      ["bed", "wardrobe", "chest"],
    );
    assert.deepEqual(
      living.places.map(({ name }) => name),
      ["sofa", "coffee", "armchair-left", "armchair-right", "bookcase"],
    );
    assert.deepEqual(
      office.places.map(({ name }) => name),
      ["filing", "bookcase", "desks", "chairs"],
    );
    assert.deepEqual(
      customRoom.places.map(({ name }) => name),
      ["pedestal", "stools"],
    );

    // Compose lift space and verify both stops compile cleanly.
    const liftSpace: IAutoMoviePartSpace = AutoMovieArchetypeSpace.lift({
      id: "core-lift",
      liftId: "shaft",
      seed: 3,
      lift: {
        stops: { ground: 0, upper: 4.0 },
        rest: { stop: "ground", doors: "closed" },
        gap: 0.05,
        landingDepth: 1.4,
        car: { mass: 750, wall: 0.05, leaf: 0.03 },
      },
    });
    assert.ok(liftSpace.layout !== undefined);
    const compiledLift = requireArchetypeFixture(
      compiler.environment.compile(liftSpace.layout),
    );
    const lowerStop = requireArchetypeFixture(
      compiler.environment.anchor({
        environment: compiledLift,
        path: ["shaft", "stops", "ground"],
      }),
    );
    const upperStop = requireArchetypeFixture(
      compiler.environment.anchor({
        environment: compiledLift,
        path: ["shaft", "stops", "upper"],
      }),
    );
    assert.equal(nclose(lowerStop.frame.position.y, 0, 1e-6), true);
    assert.equal(nclose(upperStop.frame.position.y, 4.0, 1e-6), true);

    // Compose a bridge passage space connecting two building openings with explicit headroom.
    const buildingA = AutoMovieArchetypeEnvironment.building(undefined, {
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
          },
          openings: [
            {
              id: "eastExit",
              kind: "passage",
              between: { from: "hall", to: null },
              edge: { from: { x: 4, z: 0 }, to: { x: 4, z: 4 } },
              offset: 0,
              width: 1.4,
              height: 2.3,
            },
          ],
        },
      ],
    });
    const buildingB = AutoMovieArchetypeEnvironment.building(undefined, {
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
          },
          openings: [
            {
              id: "westEntry",
              kind: "passage",
              between: { from: "hall", to: null },
              edge: { from: { x: 0, z: 0 }, to: { x: 0, z: 4 } },
              offset: 0,
              width: 1.4,
              height: 2.3,
            },
          ],
        },
      ],
    });
    const bridgeSpace: IAutoMoviePartSpace = AutoMovieArchetypeSpace.passage({
      id: "skybridge",
      entries: [
        { id: "westTower", type: "place", content: buildingA },
        {
          id: "eastTower",
          type: "place",
          place: { offset: { x: 8, y: 0, z: 0 } },
          content: buildingB,
        },
      ],
      passages: [
        {
          id: "walkway",
          passage: {
            from: { opening: ["westTower", "ground", "eastExit"] },
            to: { opening: ["eastTower", "ground", "westEntry"] },
            form: { type: "bridge", thickness: 0.2 },
            width: 1.2,
            clearHeight: 2.1,
            color: "#a89f91",
          },
        },
      ],
    });
    assert.ok(bridgeSpace.layout !== undefined);
    const compiledBridge = requireArchetypeFixture(
      compiler.environment.compile(bridgeSpace.layout),
    );
    assert.ok(
      compiledBridge.placements.some(({ id }) => id.includes("walkway")),
    );

    // Verify all composed room/lift/passage spaces nest cleanly inside one parent space.
    const complex: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "mixed-use-complex",
      places: [],
      children: [
        { name: "gym", frame: frame(0, 0, 0), space: gym },
        { name: "bedroom", frame: frame(10, 0, 0), space: bedroom },
        { name: "cafe", frame: frame(20, 0, 0), space: cafe },
        { name: "kitchen", frame: frame(30, 0, 0), space: kitchenWithSink },
        { name: "living", frame: frame(40, 0, 0), space: living },
        { name: "office", frame: frame(50, 0, 0), space: office },
        { name: "gallery", frame: frame(60, 0, 0), space: customRoom },
        { name: "lift", frame: frame(70, 0, 0), space: liftSpace },
        { name: "bridge", frame: frame(80, 0, 0), space: bridgeSpace },
      ],
    });
    assert.equal(complex.children?.length, 9);
  } finally {
    compiler.close();
  }
});

// Open until AC26 lands compiler.parts.passage and the moving clearance of a scene.
test.todo("checks signed leaf swing, changing clear passage polygon and blocked carried-object clearance across adjacent floors");
test.todo("verifies staged ride car replacement removes its static obstacle during scene playback");
