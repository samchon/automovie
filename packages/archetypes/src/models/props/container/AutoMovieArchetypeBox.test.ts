import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBox } from "./AutoMovieArchetypeBox";

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

const SIDES = [
  ["left", 1],
  ["right", -1],
] as const;

const BASE = { width: 0.44, height: 0.4, depth: 0.4, kg: 0.6 } as const;

describe("AutoMovieArchetypeBox", (): void => {
test("leaves clearance between the inner flap edges of a deep carton", () => {
  const deep = { ...BASE, width: 0.16, depth: 0.5, board: 0.005 };
  readObjects({
    deep: AutoMovieArchetypeBox.part(deep),
    short: AutoMovieArchetypeBox.part({ ...deep, minorReach: 0.06 }),
    broad: AutoMovieArchetypeBox.part(BASE),
  }, ({ site }) => {
    for (const [id, gap] of [["deep", 0.01], ["short", 0.04], ["broad", 0.04]] as const)
      for (const [side, sign] of SIDES)
        near(site(id, `${side}FlapEdge`).at[0], sign * gap / 2, `${id} ${side}`);
  });
});

test("refuses overlapping inner flaps without shortening a stated reach", () => {
  const box = AutoMovieArchetypeBox.part({ ...BASE, width: 0.16, minorReach: 0.09 });
  assert.throws(() => readObjects({ box }, ({ extent }) => extent("box")), /inner flaps/);
});

test("honors authored carton mass and refuses impossible board or negative mass", (): void => {
  readObjects(
    {
      empty: AutoMovieArchetypeBox.part(BASE),
      loaded25: AutoMovieArchetypeBox.part({ ...BASE, kg: 25.6 }),
      loaded40: AutoMovieArchetypeBox.part({ ...BASE, kg: 40.6 }),
    },
    ({ weigh }) => {
      near(weigh("empty").mass, 0.6, "empty");
      near(weigh("loaded25").mass, 25.6, "25 kg added");
      near(weigh("loaded40").mass, 40.6, "40 kg added");
    },
  );
  assert.throws(() =>
    readObjects({ bad: AutoMovieArchetypeBox.part({ ...BASE, kg: -1 }) }, ({ weigh }) => weigh("bad")),
  );
  assert.throws(() =>
    readObjects({ bad: AutoMovieArchetypeBox.part({ ...BASE, board: 0.25 }) }, ({ weigh }) =>
      weigh("bad"),
    ),
  );
});

test("takes a plain carton two-handed at the middle of each side wall, palms facing in", (): void => {
  readObjects({ box: AutoMovieArchetypeBox.part(BASE) }, ({ compiler, extent, site }) => {
    const bounds = extent("box");
    const affordances = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "box" },
        { type: "affordances" },
      ),
    );
    const scene = requireArchetypeFixture(
      compiler.model.product(
        { type: "reference", target: "part-model", id: "box" },
        { type: "scene" },
      ),
    );
    for (const [id, sign] of SIDES) {
      const side = affordances.find((entry) => entry.id === `${id}Grip`)!;
      assert.ok(side.surface?.type === "patch", `${id} patch surface`);
      const sideXs = side.surface.outline.map((p) => p.x);
      near(side.frame.translation.x, sign > 0 ? bounds.max.x : bounds.min.x, `${id} on its wall`);
      near(side.frame.translation.y, (bounds.min.y + bounds.max.y) / 2, `${id} halfway up`);
      near(side.frame.translation.z, (bounds.min.z + bounds.max.z) / 2, `${id} halfway along`);
      near(site("box", `${id}Grip`).out[0], sign, `${id} faces out of its wall`);
      near(Math.max(...sideXs) - Math.min(...sideXs), bounds.max.z - bounds.min.z, `${id} spans the wall`);
    }
    assert.equal(scene.parts.some((part) => part.id.includes("Handle")), false);
  });
});

test("mounts a round side handle on each wall when asked, held at its bar's middle", (): void => {
  readObjects(
    { box: AutoMovieArchetypeBox.part({ ...BASE, sideHandles: true }) },
    ({ compiler, site }) => {
      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "box" },
          { type: "affordances" },
        ),
      );
      const scene = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "box" },
          { type: "scene" },
        ),
      );
      const { radius, length, stand } = AutoMovieArchetypeBox.BUILD.bar;
      const wallX = BASE.width / 2;
      for (const [id, sign] of SIDES) {
        const side = affordances.find((entry) => entry.id === `${id}Grip`)!;
        assert.ok(side.surface?.type === "line", `${id} line surface`);
        near(side.frame.translation.x, sign * (wallX + stand), `${id} at the bar`);
        near(side.frame.translation.y, BASE.height / 2, `${id} at the bar's height`);
        near(2 * (side.surface.radius ?? 0), 2 * radius, `${id} closes round the bar`);
        near(
          side.surface.points[1]!.x - side.surface.points[0]!.x,
          length - 4 * radius,
          `${id} clear length between mounts`,
        );
        near(site("box", `${id}Grip`).out[0], sign, `${id} faces out`);
        // The hand passes between the bar and the wall.
        assert.ok(stand - radius > 0, `${id} clear of the wall`);
        assert.ok(scene.parts.some((part) => part.id.includes(`${id}HandleBar`)), `${id} bar`);
        assert.ok(scene.parts.some((part) => part.id.includes(`${id}HandlePostA`)), `${id} mount A`);
        assert.ok(scene.parts.some((part) => part.id.includes(`${id}HandlePostB`)), `${id} mount B`);
      }
    },
  );
});

test("stacks on its whole top and shows its front face", (): void => {
  readObjects(
    { box: AutoMovieArchetypeBox.part({ width: 0.44, height: 0.4, depth: 0.36, kg: 0.6 }) },
    ({ compiler, extent }) => {
      const bounds = extent("box");
      const affordances = requireArchetypeFixture(
        compiler.model.product(
          { type: "reference", target: "part-model", id: "box" },
          { type: "affordances" },
        ),
      );
      const top = affordances.find((entry) => entry.id === "top")!;
      assert.ok(top.surface?.type === "patch", "top patch surface");
      const topXs = top.surface.outline.map((p) => p.x);
      const topZs = top.surface.outline.map((p) => p.z);
      near(top.frame.translation.y, bounds.max.y, "top on the lid");
      near(Math.max(...topXs) - Math.min(...topXs), bounds.max.x - bounds.min.x, "top X span");
      near(Math.max(...topZs) - Math.min(...topZs), bounds.max.z - bounds.min.z, "top Z span");
      const front = affordances.find((entry) => entry.id === "face")!;
      assert.ok(front.surface?.type === "patch", "front patch surface");
      const frontZs = front.surface.outline.map((p) => p.z);
      near(front.frame.translation.z, bounds.max.z, "front on the face");
      near(front.frame.translation.y, (bounds.min.y + bounds.max.y) / 2, "front halfway up");
      near(Math.max(...frontZs) - Math.min(...frontZs), bounds.max.y - bounds.min.y, "front as tall as the box");
    },
  );
});

for (const params of [
  { width: 0.44, height: 0.4, depth: 0.4, kg: 0.6, sideHandles: true },
  { width: 0.62, height: 0.26, depth: 0.3, kg: 0.8, board: 0.005, minorReach: 0.12 },
] as const)
  test(`high detail shapes the boards and flaps of a ${params.width} m carton`, () => {
    const box = AutoMovieArchetypeBox.part(params);
    assertPartDualDetail({ box });
    for (const angle of [90, 180]) {
      assertPartDetail(box, {
        state: { frontFlap: angle, backFlap: angle, leftFlap: angle, rightFlap: angle },
        label: `box ${params.width} at ${angle}`,
      });
    }
    readObjects({ box }, ({ site }) => {
      near(site("box", "top").at[1], params.height, "closed height");
    });
  });
});

test("keeps the grips on the mounts and counts the contents once", () => {
  const bar = { radius: 0.009, stand: 0.045, length: 0.16, mount: 0.012 };
  const params = {
    width: 0.42, height: 0.3, depth: 0.32, mass: 0.74, rating: 3, load: 2,
    sideHandles: true, build: { bar },
  };
  const { model, affordance } = prepareArchetype(AutoMovieArchetypeBox.create(params));
  assert.ok(model.properties);
  near(model.properties.mass, 2.74, "carton and load");
  for (const [side, sign] of SIDES) {
    const grip = affordance(`${side}Grip`);
    near(grip.frame.translation.x, sign * 0.255, "bar stand");
    near(grip.frame.translation.y, 0.15, "bar height");
    near(grip.length!, 0.16, "usable length");
    near(grip.aperture!, 0.018, "bar diameter");
  }
  for (const [edge, value] of [["height", 0.024], ["depth", 0.184]] as const) {
    const narrow = { ...params, [edge]: value };
    const errors = requireDrawnFaults(archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeBox.create(narrow),
    ));
    assert.ok(errors.some(({ segments }) => segments.includes(edge)), edge);
    const plain = prepareArchetype(AutoMovieArchetypeBox.create({ ...narrow, sideHandles: false }));
    assert.equal(plain.model.dimensions[edge], value);
    assert.ok(plain.model.parts.every(({ id }) => !id.includes("handle")));
  }
});

test("retains physical panels and flap contacts at both ends and halfway through opening", () => {
  const { width, height, depth, mass } = AutoMovieArchetypeBox.REFERENCE;
  assertDetailSelection(
    (options) => AutoMovieArchetypePart.use(
      AutoMovieArchetypeBox.part({
        width, height, depth, board: 0.005, minorReach: 0.15, kg: mass,
      }),
      options,
    ),
    "box",
    [0, 90, 180].map((angle) => ({
      frontFlap: [angle], backFlap: [angle], leftFlap: [angle], rightFlap: [angle],
    })),
  );
});
