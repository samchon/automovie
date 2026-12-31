import { AutoMovieEnvironmentLayout, AutoMovieEnvironmentSpace } from "@automovie/environments";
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

import { requireFixture } from "./requireFixture";
import { AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieArchetypePanel } from "@automovie/archetypes";

function bareRoomLayout(
  width: number,
  height: number,
): IAutoMovieEnvironmentDeclaration {
  return AutoMovieEnvironmentLayout.create({
    id: "panel-room-layout",
    seed: 3,
    entries: [
      {
        id: "hallway",
        type: "place",
        content: AutoMovieEnvironmentLayout.building({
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
    requireFixture(compiler.update(AutoMovieArchetypePart.model(id, root)));

  try {
    // 1. Bare wall opening compiles through the public environment SDK at the shared partition plane.
    const layout: IAutoMovieEnvironmentDeclaration = bareRoomLayout(1.2, 2.1);
    const compiledLayout = requireFixture(
      compiler.environment.compile(layout),
    );
    const portalAnchor = requireFixture(
      compiler.environment.anchor({
        environment: compiledLayout,
        path: ["hallway", "ground", "portal"],
      }),
    );
    assert.equal(nclose(portalAnchor.frame.position.x, 4, 1e-9), true);
    assert.equal(nclose(portalAnchor.frame.position.y, 0, 1e-9), true);
    assert.equal(nclose(portalAnchor.frame.position.z, 2, 1e-9), true);
    const bare = requireFixture(compiler.environment.spaceLayers(compiledLayout));
    assert.deepEqual(bare.flatMap(({ openings }) => openings.map(({ id, fill }) => [id, fill])),
      [["ground/portal", null]]);
    assert.equal(compiledLayout.placements.filter(({ path }) => path.at(-1) === "portal").length, 0);

    // 2. Frameless double-swing, guided single pivot with return spring and sliding leaf register distinctly.
    const saloon = AutoMovieArchetypePanel.doubleSwing({
      openingWidth: 1.2,
      leafHeight: 1.2,
      bottomGap: 0.5,
      swing: 90,
      spring: { stiffness: 12, damping: 3 },
    });
    const saloonModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "saloon-opening",
      AutoMovieArchetypePart.use(saloon),
    );
    requireFixture(compiler.add(saloonModel));
    assert.equal(changes("saloon-opening", AutoMovieArchetypePart.use(saloon)), false);

    for (const next of [
      () =>
        AutoMovieArchetypePart.use(
          AutoMovieArchetypePanel.doubleSwing({
            openingWidth: 1.2,
            leafHeight: 1.2,
            bottomGap: 0.5,
            swing: 105,
            spring: { stiffness: 12, damping: 3 },
          }),
        ),
      () =>
        AutoMovieArchetypePart.use(
          AutoMovieArchetypePanel.doubleSwing({
            openingWidth: 1.2,
            leafHeight: 1.2,
            bottomGap: 0.5,
            swing: 90,
          }),
        ),
      () =>
        AutoMovieArchetypePart.use(
          AutoMovieArchetypePanel.pivot({
            openingWidth: 0.9,
            openingHeight: 2.1,
            guideGap: 0.001,
            spring: { stiffness: 8, damping: 2 },
          }),
        ),
      () =>
        AutoMovieArchetypePart.use(
          AutoMovieArchetypePanel.pivot({
            openingWidth: 0.9,
            openingHeight: 2.1,
            hingeSide: "right",
            guideGap: null,
          }),
        ),
      () =>
        AutoMovieArchetypePart.use(AutoMovieArchetypePanel.slide({ openingWidth: 1.0, openingHeight: 2.1, travel: 1.0 })),
    ]) {
      assert.equal(changes("saloon-opening", next()), true);
      assert.equal(changes("saloon-opening", next()), false);
    }

    // 3. Place the frameless two-leaf opening into two reused room spaces with explicit cut profile and controls.
    assert.equal(changes(saloonModel.id, AutoMovieArchetypePart.use(saloon)), true);
    const openingRef: IAutoMovieCompilerReference<"part-model"> = {
      type: "reference",
      target: "part-model",
      id: saloonModel.id,
    };
    const opening: IAutoMoviePartOpening = {
      path: ["hallway", "ground", "portal"],
      use: AutoMovieArchetypePart.use(openingRef),
      mount: "mount",
      cut: AutoMovieArchetypePanel.cutProfile(1.2, 2.1),
      passage: "passage",
      controls: ["leftSwing", "rightSwing"],
    };
    const unitRoom: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "unit-room",
      layout,
      places: [],
      openings: [opening],
    });
    const northFrame: IAutoMoviePartFrame = {
      xyz: [0, 0, -6],
      xyzw: [0, 0, 0, 1],
    };
    const southFrame: IAutoMoviePartFrame = {
      xyz: [0, 0, 6],
      xyzw: [0, 0, 0, 1],
    };
    const wing: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "double-wing",
      places: [],
      children: [
        { name: "north", frame: northFrame, space: unitRoom },
        { name: "south", frame: southFrame, space: unitRoom },
      ],
    });
    const read = (space: IAutoMoviePartSpace) => {
      const environment = requireFixture(compiler.environment.compile(
        AutoMovieEnvironmentLayout.create({ id: "inn", entries: [], space }),
      ));
      const layers = requireFixture(compiler.environment.spaceLayers(environment));
      const panels = environment.placements.filter(({ path }) => path.at(-1) === "portal");
      assert.equal(panels.length, 2);
      const display = requireFixture(compiler.environment.display(environment));
      return (["north", "south"] as const).map((side) => {
        const path = [side, "hallway", "ground", "portal"] as const;
        const fixture = requireFixture(compiler.environment.fixture({ environment, path }));
        const hits = panels.filter(({ id }) => id === fixture.entryId);
        assert.deepEqual(hits.map((item) => item.path), [path]);
        assert.equal(display.filter(({ placement }) => placement === fixture.entryId).length, 1);
        assert.equal(new Set(fixture.jointIds).size, 2);
        const layer = layers.filter(({ id }) => id === `inn/${side}/hallway`);
        assert.deepEqual(layer.flatMap(({ openings }) => openings.map(({ id, fill }) => [id, fill])),
          [["ground/portal", "ground/portal"]]);
        assert.ok(nclose(fixture.frame.position.x, 4, 1e-9));
        assert.ok(nclose(fixture.frame.position.z, side === "north" ? -4 : 8, 1e-9));
        return { id: fixture.entryId, frame: hits[0]!.frame, bounds: hits[0]!.bounds };
      });
    };
    const original = read(wing);
    assert.notEqual(original[0]!.id, original[1]!.id);
    assert.notDeepEqual(original[0]!.bounds, original[1]!.bounds);
    assert.deepEqual(read({ ...wing, children: [...wing.children!].reverse() }), original);
    assert.deepEqual(read(wing), original);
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
    const saloon = AutoMovieArchetypePanel.doubleSwing({
      openingWidth: 1.2,
      leafHeight: 1.2,
      bottomGap: 0.5,
      thickness: 0.036,
      jambGap: 0.004,
      meetingGap: 0.006,
      swing: 90,
      spring: { stiffness: 12, damping: 3 },
    });
    const saloonModel: IAutoMoviePartModel = AutoMovieArchetypePart.model(
      "saloon-opening",
      AutoMovieArchetypePart.use(saloon),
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
      use: AutoMovieArchetypePart.use(openingRef),
      mount: "mount",
      cut: AutoMovieArchetypePanel.cutProfile(1.2, 2.1),
      passage: "passage",
      controls: ["leftSwing", "rightSwing"],
    };
    const unitRoom: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "unit-room",
      layout,
      places: [],
      openings: [opening],
    });
    const wing: IAutoMoviePartSpace = AutoMovieEnvironmentSpace.compose({
      id: "double-wing",
      places: [],
      children: [
        {
          name: "north",
          frame: { xyz: [0, 0, -6], xyzw: [0, 0, 0, 1] },
          space: unitRoom,
        },
        {
          name: "south",
          frame: { xyz: [0, 0, 6], xyzw: [0, 0, 0, 1] },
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
    const northClosed = requireFixture(compiler.parts.passage(wing, northPath, {}));
    const sibling = requireFixture(compiler.parts.passage(wing, southPath, {}));
    const leftOpenArea = areaAt(northPath, { leftSwing: 90, rightSwing: 0 });
    assert.deepEqual(requireFixture(compiler.parts.passage(wing, southPath, {})), sibling);
    const bothOppositeOpenArea = areaAt(northPath, {
      leftSwing: 90,
      rightSwing: -90,
    });
    const southClosedArea = areaAt(southPath, { leftSwing: 0, rightSwing: 0 });
    assert.deepEqual(requireFixture(compiler.parts.passage(wing, southPath, {})), sibling);
    assert.deepEqual(requireFixture(compiler.parts.passage(wing, northPath, {})), northClosed);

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
