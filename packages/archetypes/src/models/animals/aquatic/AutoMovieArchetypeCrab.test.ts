import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCrab } from "./AutoMovieArchetypeCrab";

test("a crab carries the stated shell, claws, legs and eyes at its measured width and mass", () => {
  const colors = { shell: "#893041", claws: "#ce6320", legs: "#a53447", eyes: "#241120" };
  const { model, reader } = prepareArchetype(
    AutoMovieArchetypeCrab.create({ id: "shore", width: 0.12, mass: 0.18, colors }, 17),
    { tables: ["extent"] },
  );
  assertNear(model.properties!.mass, 0.18, "crab mass");
  const paint = new Map(model.materials.map((material) => [material.id, material.baseColor.hex]));
  const pieces = (name: string, color: string) => {
    const parts = model.parts.filter((part) => part.name === name);
    assert.ok(parts.length > 0, name);
    for (const part of parts) assert.equal(paint.get(part.material ?? ""), color, name);
    return parts.map((part) => part.id);
  };
  const shell = pieces("shell", colors.shell);
  assertNear(archetypeExtent(reader, "x", shell).size, 0.12, "shell width");
  assertNear(archetypeExtent(reader, "z", shell).size, 0.0984, "shell length");
  for (const side of ["left", "right"]) {
    pieces(`${side}Eye`, colors.eyes);
    for (const finger of ["Claw", "ClawFinger", "ClawThumb"]) pieces(side + finger, colors.claws);
    for (let leg = 1; leg <= 4; leg++)
      for (const bone of [1, 2]) pieces(`${side}Leg${leg}Bone${bone}`, colors.legs);
  }
});

test("mirrors free hip axes on both sides and only a sideways tail swing", () => {
  for (const [axis, reverse] of [[[0, 1, 0], true], [[-1, 0, 0], false]] as const) {
    const tail: AutoMovieArchetypeCrab.IBuild["bodies"][number] = {
      id: "tail", color: "shell",
      shape: { type: "ellipsoid", radii: [0.1, 0.06, 0.15], at: [0, 0.28, -0.55] },
      joint: {
        type: "hinge", id: "tailJoint1", at: [0, 0.28, -0.41], axis,
        along: [0, 0, -1], travel: 30, reverse: 30,
      },
    };
    const { publication } = prepareArchetype(AutoMovieArchetypeCrab.create({
      ...AutoMovieArchetypeCrab.REFERENCE, build: { bodies: [...AutoMovieArchetypeCrab.BUILD.bodies, tail] },
    }));
    const rig = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, {
      type: "statedRig",
    }));
    const mirror = rig?.symmetries?.find(({ id }) => id === "mirror");
    assert.ok(mirror);
    const mapped = (id: string) => mirror.values
      .filter(({ coordinate }) => coordinate.of === id)
      .map(({ coordinate, factor }) => [coordinate.axis, factor]);
    for (const side of ["left", "right"]) {
      assert.deepEqual(mapped(side + "Leg1Joint1"), [["abduction", -1], ["twist", -1]]);
      assert.deepEqual(mapped(side + "Leg1Joint2"), []);
    }
    assert.deepEqual(mapped("tailJoint1"), reverse ? [[undefined, -1]] : []);
  }
});

test("Crab selects a detailed shell without changing physical parts", () => {
  const crab = AutoMovieArchetypeCrab.part({ width: 0.15, massKg: AutoMovieArchetypeCrab.REFERENCE.mass });
  assertPartDualDetail({ crab });
  assertPartDetail(crab, {
    ports: ["base", "leftClawTip", "rightClawTip", "leftFingerTip", "rightFingerTip", "leftLeg1", "rightLeg4"],
    state: { leftClawJoint3: 22.5, rightClawJoint3: 45 },
    label: "Crab",
  });
});
