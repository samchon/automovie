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
import { AutoMovieArchetypePart as A } from "../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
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
    const hubModel: IAutoMoviePartModel = A.model(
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
    const wheelModel: IAutoMoviePartModel = A.model(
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

// Open until AC24/AC26 land compiler.parts.scene, compiler.parts.passage and moving clearance.
test.todo("evaluates nested room opening passage polygons independently for west and east occurrences");
test.todo("attaches and releases the wheel on the hub interval while preserving spin and single ownership");
