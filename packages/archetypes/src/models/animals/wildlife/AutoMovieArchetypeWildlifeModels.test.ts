import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeFrog } from "./AutoMovieArchetypeFrog";
import { AutoMovieArchetypeInsect } from "./AutoMovieArchetypeInsect";
import { AutoMovieArchetypeSnake } from "./AutoMovieArchetypeSnake";
import { AutoMovieArchetypeSpider } from "./AutoMovieArchetypeSpider";

function specimen(declaration: IAutoMovieModelDeclaration, id: string, mass: number) {
  const { model, reader } = prepareArchetype(declaration, { tables: ["extent", "pose"] });
  assert.equal(model.id, id);
  assertNear(model.properties!.mass, mass, id);
  const paint = (name: string, color: string, opacity: number = 1) => {
    const parts = model.parts.filter((part) => part.name === name);
    assert.ok(parts.length, name);
    // A drawing across several cells leaves the other colliders transparent.
    // Check every visible piece and keep every collider for the size reading.
    let shown = 0;
    for (const part of parts) {
      const material = model.materials.find(({ id }) => id === part.material);
      assert.ok(material, name);
      if (material.opacity === 0) continue;
      shown++;
      assert.equal(material.baseColor.hex, color, name);
      assert.equal(material.opacity, opacity, name);
    }
    assert.ok(shown > 0, name);
    return parts.map((part) => part.id);
  };
  const travel = (name: string, least: number, most: number) => {
    const joint = reader.joints.find(({ id }) => id === name);
    assert.deepEqual(joint?.axes.map(({ range }) => range), [[least, most]], name);
  };
  return { model, reader, paint, travel };
}

test("reports both missing carriers for paired eyes, legs and wing scales", () => {
  const eyes = AutoMovieArchetypeFrog.BUILD.bodies.map((body) =>
    body.id === "Eye" ? { ...body, rides: "HeadJoint1" } : body,
  );
  const legs = AutoMovieArchetypeSpider.BUILD.limbs.map((limb) =>
    limb.id === "Leg1" ? { ...limb, rides: "HipJoint1" } : limb,
  );
  const scales = AutoMovieArchetypeInsect.BUILD.bodies.map((body) =>
    body.id === "Tegula" ? { ...body, rides: "Wing" } : body,
  );
  const bee = { sizes: "specimen", length: 0.07, mass: 0.001 } as const;
  const flying = prepareArchetype(AutoMovieArchetypeInsect.create({ ...bee, build: { bodies: scales } }), {
    tables: ["pose"],
  });
  for (const side of ["left", "right"]) {
    const hinge = flying.reader.joints.find(({ id }) => id === side + "Wing");
    assert.ok(hinge);
    const cells = flying.model.parts.filter(({ name }) => name === side + "Tegula");
    assert.ok(cells.length > 0);
    for (const cell of cells) assert.ok(hinge.parts.includes(cell.id), cell.id);
  }
  for (const [model, part, joint, cell] of [
    [AutoMovieArchetypeFrog.create({ ...AutoMovieArchetypeFrog.REFERENCE, build: { bodies: eyes } }), "Eye", "HeadJoint1", "Eye"],
    [AutoMovieArchetypeSpider.create({ ...AutoMovieArchetypeSpider.REFERENCE, build: { limbs: legs } }), "Leg1", "HipJoint1", "Leg1Bone1"],
    [AutoMovieArchetypeInsect.create({ ...bee, build: { bodies: scales, wings: [] } }), "Tegula", "Wing", "Tegula"],
  ] as const) {
    const result = archetypeFamilyCompiler.model.compile(model);
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ producer, kind, segments, value, reason }) =>
        [producer, kind, segments, value, reason]),
      ["left", "right"].map((side, index) => [
        "model.bind", "reference", ["jointReferences", index, "joint"], joint,
        `${side}${part} rides ${joint}, which is no joint of the build.`,
      ]),
    );
    assert.ok(result.value);
    for (const side of ["left", "right"])
      assert.ok(result.value.model.parts.some(({ name }) => name === side + cell), side + cell);
  }
});

for (const detail of ["low", "high"] as const) {
  test(`a ${detail} frog's wider trunk keeps the eyes above its painted head`, () => {
    const colors = { skin: "#123456", eyes: "#654321" };
    for (const width of [0.22, 0.25]) {
      const bodies = AutoMovieArchetypeFrog.BUILD.bodies.map((body) =>
        body.id === "trunk" && body.shape.type === "ellipsoid"
          ? { ...body, shape: { ...body.shape, radii: [width, 0.17, 0.4] as const } }
          : body,
      );
      const params = { id: "pond", length: 0.12, mass: 0.18, colors, detail, build: { bodies } };
      const { model, reader, paint } = specimen(AutoMovieArchetypeFrog.create(params, 4), "pond", 0.18);
      assert.equal(model.entity?.root.id, "trunk");
      const trunk = paint("trunk", colors.skin);
      const head = paint("head", colors.skin);
      assertNear(archetypeExtent(reader, "x", trunk).size, 2 * width * 0.12, "trunk width");
      assertNear(archetypeExtent(reader, "z", [...head, ...trunk]).size, 0.12, "snout to vent");
      const top = archetypeExtent(reader, "y", head).high;
      for (const side of ["left", "right"]) {
        const eye = paint(side + "Eye", colors.eyes);
        assertNear(archetypeExtent(reader, "y", eye).high - top, 0.015 * 0.12, "eye above head");
        for (const limb of ["Fore", "Hind"]) {
          const foot = paint(side + limb + (limb === "Fore" ? "Bone2" : "Bone3"), colors.skin);
          assertNear(archetypeExtent(reader, "y", foot).low, 0, "foot on floor");
        }
      }
    }
  });

  test(`a ${detail} spider loses the last pair of feet with the last two legs`, () => {
    const colors = { foreBody: "#351402", abdomen: "#654507", legs: "#230106" };
    for (const pairs of [4, 3]) {
      const build = { limbs: AutoMovieArchetypeSpider.BUILD.limbs.slice(0, pairs) };
      const params = { id: "ground", mass: 0.014, length: 0.064, detail, colors, build };
      const { reader, paint } = specimen(AutoMovieArchetypeSpider.create(params, 7), "ground", 0.014);
      const body = [...paint("foreBody", colors.foreBody), ...paint("abdomen", colors.abdomen)];
      assertNear(archetypeExtent(reader, "z", body).size, 0.064, "fore body to abdomen");
      for (const side of ["left", "right"]) {
        const joints = reader.joints.filter(({ id }) => id.startsWith(side + "Leg"));
        assert.equal(joints.length, pairs * 2);
        for (let pair = 1; pair <= pairs; pair++) {
          const name = side + "Leg" + pair;
          paint(name + "Bone1", colors.legs);
          const foot = paint(name + "Bone2", colors.legs);
          assertNear(archetypeExtent(reader, "y", foot).low, 0, name);
        }
      }
    }
  });

  test(`a ${detail} specimen insect wears the stated wing blades and hinge travel`, () => {
    const colors = { body: "#183456", abdomen: "#782912", limbs: "#150711", wings: "#809020" };
    const wings = AutoMovieArchetypeInsect.BUILD.wings.map((wing) => ({ ...wing, back: 60, ahead: 25, opacity: 0.52 }));
    const own = { id: "hover", length: 0.07, mass: 0.001, detail, colors, build: { wings } };
    const { reader, paint, travel } = specimen(AutoMovieArchetypeInsect.create({ ...own, sizes: "specimen" }, 17), "hover", 0.001);
    paint("abdomen", colors.abdomen);
    assertNear(archetypeExtent(reader, "x", paint("thorax", colors.body)).size, 0.32 * 0.07, "thorax");
    for (const side of ["left", "right"]) {
      travel(side + "Wing", -25, 60);
      paint(side + "Antenna", colors.limbs);
      for (const blade of ["Forewing", "Hindwing"]) {
        const parts = paint(side + blade, colors.wings, 0.52);
        assertNear(archetypeExtent(reader, "y", parts).size, 0.004 * 0.07, "blade thickness");
      }
    }
    const faults = requireDrawnFaults(archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeInsect.create({ ...own, sizes: "published" }, 17),
    ));
    for (const field of ["length", "mass"])
      assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
  });

  test(`a ${detail} specimen snake carries each radius along its own length`, () => {
    const colors = { head: "#154500", body: "#804514" };
    const radii = [0.012, 0.014, 0.009, 0.005, 0.002];
    const own = { id: "coil", length: 1.4, mass: 0.52, detail, headRadius: 0.016, radii,
      colors, build: { bend: 23 } };
    const { reader, paint, travel } = specimen(AutoMovieArchetypeSnake.create({ ...own, sizes: "specimen" }, 1), "coil", 0.52);
    assertNear(archetypeExtent(reader, "x", paint("head", colors.head)).size, 0.032, "head diameter");
    for (let i = 0; i < 4; i++) {
      const link = paint("segment-" + i, colors.body);
      assertNear(archetypeExtent(reader, "x", link).size, radii[i]! + radii[i + 1]!, "body diameter");
      if (i === 0) continue;
      const joint = paint("joint-" + i, colors.body);
      const { low, high } = archetypeExtent(reader, "z", joint);
      assertTriple([low, high, archetypeExtent(reader, "y", joint).low],
        [-0.35 * i - radii[i]!, -0.35 * i + radii[i]!, 0], "joint against floor");
      travel("segment" + i, -23, 23);
    }
    const faults = requireDrawnFaults(archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeSnake.create({ ...own, sizes: "published" }, 1),
    ));
    assert.ok(faults.some(({ segments }) => segments.includes("length")));
  });
}
