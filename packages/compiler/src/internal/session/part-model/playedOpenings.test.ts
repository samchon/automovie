import type { IAutoMovieGeometryPartSpaceCompiled } from "@automovie/geometry";
import type {
  IAutoMoviePartSpace,
  IAutoMoviePhysicalShape,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";
import { playedOpenings } from "./playedOpenings";

const UNIT_SCALE = { x: 1, y: 1, z: 1 } as const;
const IDENTITY_TRANSFORM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: UNIT_SCALE,
};

describe("playedOpenings and lazy clearance setup (C-G)", (): void => {
  test("prepares each resting solid bounds once across multiple openings", (): void => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);

      const wallFrame = (x: number): IAutoMovieTransform => ({
        translation: { x, y: 0, z: 2 },
        rotation: { x: 0, y: 0.7071067811865475, z: 0, w: 0.7071067811865476 },
        scale: UNIT_SCALE,
      });

      const makeOpening = (id: string, x: number): IAutoMovieGeometryPartSpaceCompiled.IOpening => ({
        path: [id, ...SALOON],
        localPath: SALOON,
        spacePath: [id],
        worldFrame: wallFrame(x),
        mountWorldFrame: wallFrame(x),
        mount: "mount",
        wallThickness: 0.2,
        endpoints: [[id, "wing", "ground", "west"], [id, "wing", "ground", "east"]],
        cut: [[-0.45, 0], [0.45, 0], [0.45, 2], [-0.45, 2]],
        basePassage: [[-0.45, 0.4], [0.45, 0.4], [0.45, 1.6], [-0.45, 1.6]],
        passageSite: "way",
        mountFrameInModel: IDENTITY_TRANSFORM,
        modelWorldFrame: wallFrame(x),
        controls: [],
        replaced: false,
        compiled: {
          solids: {},
          joints: { root: "root", links: [{ id: "root", parent: null }], joints: [] },
        } as unknown as IAutoMovieGeometryPartSpaceCompiled.IOpening["compiled"],
      });

      let extentReads: number = 0;
      const countedSolid = (id: string, x: number): IAutoMoviePhysicalShape => {
        const box = { x: 0.1, y: 0.1, z: 0.1 };
        const shape: IAutoMoviePhysicalShape = {
          kind: "box",
          id,
          material: "wood",
          halfExtents: box,
          transform: { position: { x, y: 1, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        };
        Object.defineProperty(shape, "halfExtents", {
          enumerable: true,
          get() {
            ++extentReads;
            return box;
          },
        });
        return shape;
      };

      const makeOccurrence = (name: string, x: number): IAutoMovieGeometryPartSpaceCompiled.IOccurrence => ({
        path: [name],
        spacePath: [],
        activeStatic: true,
        replaced: false,
        worldFrame: IDENTITY_TRANSFORM,
        partFrame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
        compiled: {
          solids: { root: [countedSolid(name, x)] },
        } as unknown as IAutoMovieGeometryPartSpaceCompiled.IOccurrence["compiled"],
      });

      // 4 resting solids tested against 1 opening vs 3 openings: bounds preparation scales with solids (4), not O*S (12).
      const occurrences = [
        makeOccurrence("s0", 4),
        makeOccurrence("s1", 1),
        makeOccurrence("s2", 16),
        makeOccurrence("s3", 28),
      ];
      const oneOpening = [makeOpening("r0", 4)];
      const threeOpenings = [makeOpening("r0", 4), makeOpening("r1", 16), makeOpening("r2", 28)];

      extentReads = 0;
      const once = playedOpenings({ occurrences, openings: oneOpening }, [], new Map());
      const readsForOne: number = extentReads;
      assert.equal(once.get(JSON.stringify(["r0", ...SALOON]))?.rests.length, 1);

      extentReads = 0;
      const three = playedOpenings({ occurrences, openings: threeOpenings }, [], new Map());
      assert.equal(extentReads, readsForOne);
      assert.equal(three.get(JSON.stringify(["r0", ...SALOON]))?.rests.length, 1);
      assert.equal(three.get(JSON.stringify(["r1", ...SALOON]))?.rests.length, 1);
      assert.equal(three.get(JSON.stringify(["r2", ...SALOON]))?.rests.length, 1);

      // Positive control: staging a scene with a broken wall environment reports the layout error without calling clearance().
      const space: IAutoMoviePartSpace = saloonRooms();
      const brokenSpace: IAutoMoviePartSpace = {
        ...space,
        children: space.children!.map((child, i) =>
          i === 0
            ? {
                ...child,
                space: {
                  ...child.space,
                  layout: {
                    type: "environment",
                    id: "broken-plan",
                    entries: [
                      {
                        type: "place",
                        id: "wing",
                        content: {
                          type: "building",
                          wallThickness: 0.2,
                          slabThickness: 0.1,
                          finish: { color: "#ffffff" },
                          levels: [
                            {
                              id: "ground",
                              height: 2.8,
                              rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } }],
                              openings: [
                                {
                                  id: "saloon",
                                  kind: "door",
                                  wall: { from: "hall", to: "missing-room" },
                                  fill: { type: "void", width: 0.9, height: 2 },
                                },
                              ],
                            },
                          ],
                        },
                      },
                    ],
                  },
                },
              }
            : child,
        ),
      };
      const staged = compiler.parts.scene({
        space: brokenSpace,
        bodies: [{ id: "walker", rig: { type: "reference", target: "part-model", id: "crate" }, fixed: true }],
        body: "walker",
        seconds: 1,
        request: { ports: ["middle"], controls: [] },
        statements: [],
        bindings: [],
        attachments: [],
      });
      assert.equal(staged.success, false);
      assert.ok(staged.errors.length > 0);
    } finally {
      compiler.close();
    }
  });
});
