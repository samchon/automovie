import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerReference,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartFrame,
  IAutoMoviePartModel,
  IAutoMoviePartOpening,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "../../../environments/AutoMovieArchetypeEnvironment";
import { AutoMovieArchetypeSpace } from "../../../environments/AutoMovieArchetypeSpace";
import { PART_FRAMES } from "../../../internal/part-templates/PART_FRAMES";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePanel as P } from "./AutoMovieArchetypePanel";

function bareRoomLayout(
  width: number,
  height: number,
): IAutoMovieEnvironmentDeclaration {
  return AutoMovieArchetypeEnvironment.create({
    id: "panel-room-layout",
    seed: 3,
    entries: [
      {
        id: "hallway",
        type: "place",
        content: AutoMovieArchetypeEnvironment.building(undefined, {
          color: "#c8bfb0",
          wallThickness: 0.15,
          slabThickness: 0.18,
          levels: [
            {
              id: "ground",
              height: 2.8,
              rooms: {
                west: {
                  type: "rectangle",
                  value: { x: 0, z: 0, width: 4, depth: 4 },
                },
                east: {
                  type: "rectangle",
                  value: { x: 4, z: 0, width: 4, depth: 4 },
                },
              },
              openings: [
                {
                  id: "portal",
                  kind: "passage",
                  between: { from: "west", to: "east" },
                  offset: 0,
                  width,
                  height,
                },
              ],
            },
          ],
        }),
      },
    ],
  });
}

test("preserves independent swing and passage", () => {
  const compiler = new AutoMovieCompiler();
  const changes = (id: string, root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(compiler.update(A.model(id, root)));

  try {
    // 1. Bare wall opening compiles through the public environment SDK at the shared partition plane.
    const layout: IAutoMovieEnvironmentDeclaration = bareRoomLayout(1.2, 2.1);
    const compiledLayout = requireArchetypeFixture(
      compiler.environment.compile(layout),
    );
    const portalAnchor = requireArchetypeFixture(
      compiler.environment.anchor({
        environment: compiledLayout,
        path: ["hallway", "ground", "portal"],
      }),
    );
    assert.equal(nclose(portalAnchor.frame.position.x, 4, 1e-9), true);
    assert.equal(nclose(portalAnchor.frame.position.y, 0, 1e-9), true);
    assert.equal(nclose(portalAnchor.frame.position.z, 2, 1e-9), true);

    // 2. Frameless double-swing, guided single pivot with return spring and sliding leaf register distinctly.
    const saloon = P.doubleSwing({
      openingWidth: 1.2,
      leafHeight: 1.2,
      bottomGap: 0.5,
      swing: 90,
      spring: { stiffness: 12, damping: 3 },
    });
    const saloonModel: IAutoMoviePartModel = A.model(
      "saloon-opening",
      A.use(saloon),
    );
    requireArchetypeFixture(compiler.add(saloonModel));
    assert.equal(changes("saloon-opening", A.use(saloon)), false);

    for (const next of [
      () =>
        A.use(
          P.doubleSwing({
            openingWidth: 1.2,
            leafHeight: 1.2,
            bottomGap: 0.5,
            swing: 105,
            spring: { stiffness: 12, damping: 3 },
          }),
        ),
      () =>
        A.use(
          P.doubleSwing({
            openingWidth: 1.2,
            leafHeight: 1.2,
            bottomGap: 0.5,
            swing: 90,
          }),
        ),
      () =>
        A.use(
          P.pivot({
            openingWidth: 0.9,
            openingHeight: 2.1,
            guideGap: 0.001,
            spring: { stiffness: 8, damping: 2 },
          }),
        ),
      () =>
        A.use(
          P.pivot({
            openingWidth: 0.9,
            openingHeight: 2.1,
            hingeSide: "right",
            guideGap: null,
          }),
        ),
      () =>
        A.use(P.slide({ openingWidth: 1.0, openingHeight: 2.1, travel: 1.0 })),
    ]) {
      assert.equal(changes("saloon-opening", next()), true);
      assert.equal(changes("saloon-opening", next()), false);
    }

    // 3. Place the frameless two-leaf opening into two reused room spaces with explicit cut profile and controls.
    const openingRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: saloonModel.id,
    };
    const opening: IAutoMoviePartOpening = {
      path: ["hallway", "ground", "portal"],
      use: A.use(openingRef),
      mount: "mount",
      cut: P.cutProfile(1.2, 2.1),
      passage: "passage",
      controls: ["leftSwing", "rightSwing"],
    };
    const unitRoom: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "unit-room",
      layout,
      places: [],
      openings: [opening],
    });
    const northFrame: IAutoMoviePartFrame = {
      xyz: [0, 0, -6],
      xyzw: PART_FRAMES.IDENTITY,
    };
    const southFrame: IAutoMoviePartFrame = {
      xyz: [0, 0, 6],
      xyzw: PART_FRAMES.IDENTITY,
    };
    const wing: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "double-wing",
      places: [],
      children: [
        { name: "north", frame: northFrame, space: unitRoom },
        { name: "south", frame: southFrame, space: unitRoom },
      ],
    });
    void wing;
  } finally {
    compiler.close();
  }
});

function polygonArea(
  rings: readonly (readonly (readonly [number, number])[])[],
): number {
  return rings.reduce(
    (sum, ring) =>
      ring.reduce((own, [x, y], index) => {
        const [nextX, nextY] = ring[(index + 1) % ring.length]!;
        return own + (x * nextY - nextX * y) / 2;
      }, sum),
    0,
  );
}

test("evaluates opposite-signed saloon leaf swing, changing clear passage polygon and stationary sibling room", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const layout: IAutoMovieEnvironmentDeclaration = bareRoomLayout(1.2, 2.1);
    const saloon = P.doubleSwing({
      openingWidth: 1.2,
      leafHeight: 1.2,
      bottomGap: 0.5,
      thickness: 0.036,
      jambGap: 0.004,
      meetingGap: 0.006,
      swing: 90,
      spring: { stiffness: 12, damping: 3 },
    });
    const saloonModel: IAutoMoviePartModel = A.model(
      "saloon-opening",
      A.use(saloon),
    );
    const replaced = compiler.parts.replace([saloonModel]);
    assert.equal(
      replaced.success,
      true,
      JSON.stringify(replaced.success ? null : replaced.errors),
    );

    const openingRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: saloonModel.id,
    };
    const opening: IAutoMoviePartOpening = {
      path: ["hallway", "ground", "portal"],
      use: A.use(openingRef),
      mount: "mount",
      cut: P.cutProfile(1.2, 2.1),
      passage: "passage",
      controls: ["leftSwing", "rightSwing"],
    };
    const unitRoom: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "unit-room",
      layout,
      places: [],
      openings: [opening],
    });
    const wing: IAutoMoviePartSpace = AutoMovieArchetypeSpace.compose({
      id: "double-wing",
      places: [],
      children: [
        {
          name: "north",
          frame: { xyz: [0, 0, -6], xyzw: PART_FRAMES.IDENTITY },
          space: unitRoom,
        },
        {
          name: "south",
          frame: { xyz: [0, 0, 6], xyzw: PART_FRAMES.IDENTITY },
          space: unitRoom,
        },
      ],
    });

    const northPath = ["north", "hallway", "ground", "portal"] as const;
    const southPath = ["south", "hallway", "ground", "portal"] as const;
    const areaAt = (
      path: readonly string[],
      state: Readonly<Record<string, number>>,
    ): number => {
      const result = compiler.parts.passage(wing, path, state);
      assert.equal(
        result.success,
        true,
        JSON.stringify(result.success ? null : result.errors),
      );
      return polygonArea(result.value);
    };

    const closedArea = areaAt(northPath, { leftSwing: 0, rightSwing: 0 });
    const leftOpenArea = areaAt(northPath, { leftSwing: 90, rightSwing: 0 });
    const bothOppositeOpenArea = areaAt(northPath, {
      leftSwing: 90,
      rightSwing: -90,
    });
    const southClosedArea = areaAt(southPath, { leftSwing: 0, rightSwing: 0 });

    // Closed leaves leave the 0.5 m bottom gap clear inside the 1.7 m passage height.
    assert.ok(closedArea > 0.5 * 1.2 && closedArea < 0.7 * 1.2);
    // Opening one leaf increases the passable polygon area; opening both opposite-signed increases it further.
    assert.ok(leftOpenArea > closedArea + 0.5);
    assert.ok(bothOppositeOpenArea > leftOpenArea + 0.5);
    assert.ok(bothOppositeOpenArea < 1.2 * 1.7);
    // Sibling room remains independent and stationary at rest.
    assert.equal(nclose(southClosedArea, closedArea, 1e-9), true);
  } finally {
    compiler.close();
  }
});

test("preserves physics, sites, and joints while adding distinct high-detail panels", () => {
  assertPartDualDetail({
    pivot: P.pivot(),
    doubleSwing: P.doubleSwing(),
    slide: P.slide(),
  });
});
