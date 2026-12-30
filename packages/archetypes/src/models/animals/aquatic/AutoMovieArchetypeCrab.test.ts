import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeCrab as Crab } from "./AutoMovieArchetypeCrab";

test("a crab carries the stated shell, claws, legs and eyes at its measured width and mass", () => {
  const colors = { shell: "#893041", claws: "#ce6320", legs: "#a53447", eyes: "#241120" };
  const { model, reader } = prepareArchetype(
    Crab.create({ id: "shore", width: 0.12, mass: 0.18, colors }, 17),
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

test("Crab selects a detailed shell without changing physical parts", () => {
  const crab = Crab.part({ width: 0.15, massKg: Crab.REFERENCE.mass });
  assertPartDualDetail({ crab });
  assertPartDetail(crab, {
    ports: ["base"],
    state: { leftClawJoint3: 22.5, rightClawJoint3: 45 },
    label: "Crab",
  });
});
