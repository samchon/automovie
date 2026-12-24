import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { stateLeggedRig } from "./stateLeggedRig";

const FILE = "src/internal/entity-rigs/stateLeggedRig.test.ts";

const animals: Readonly<Record<string, IAutoMovieModelDeclaration>> = {
  dog: AutoMovieArchetypeDog.create({ location: { file: FILE, line: 13, column: 8 }, mass: 22, cohort: "pet" }, 43),
  horse: AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.saddle }, 1),
};

describe.each(Object.entries(animals))("the rig that a %s states", (_, animal) => {
  const { rig } = animal.entity!;
  const mirror = rig!.symmetries![0]!;

  test("stands on its four feet, the trunk before the hindquarters", (): void => {
    assert.deepEqual(rig!.carriers, [
      { link: "trunk", ends: ["leftFore", "rightFore"] },
      { link: "hindquarters", ends: ["leftHind", "rightHind"] },
    ]);
    assert.ok(rig!.ends!.length === 4 && rig!.ends!.every(({ hangs }) => hangs));
  });

  test("changes every joint of one side with that of the other, both ways", (): void => {
    const images = new Map(mirror.parts.map(({ from, to }) => [from, to]));
    for (const { id } of animal.joints!)
      if (/^(left|right)/u.test(id)) {
        const image = images.get(id);
        assert.ok(image !== undefined && image !== id && images.get(image) === id, id);
      } else assert.equal(images.has(id), false, id);
  });

  test("states the counterpart of every site and foot of one side", (): void => {
    const images = new Map(mirror.parts.map(({ from, to }) => [from, to]));
    for (const { id } of [...(animal.sites ?? []), ...animal.entity!.effectors, ...rig!.sites!])
      if (id.startsWith("left")) assert.equal(images.get(id), id.replace("left", "right"));
      else if (id.endsWith("Left")) assert.equal(images.get(id), id.replace(/Left$/u, "Right"));
  });

  test("rests on its breastbone and on the flank, stifle, hock and carpus of either side", (): void => {
    const images = new Map(mirror.parts.map(({ from, to }) => [from, to]));
    assert.deepEqual(rig!.sites!.map(({ id }) => id).sort(), [
      "leftCarpus", "leftFlank", "leftHock", "leftStifle",
      "rightCarpus", "rightFlank", "rightHock", "rightStifle", "sternum",
    ]);
    assert.equal(images.get("leftHock"), "rightHock");
    assert.equal(images.has("sternum"), false);
  });

  test("turns the neck the other way and bends it alike", (): void => {
    const turned = mirror.values.filter(({ coordinate }) => coordinate.of === "neck");
    assert.deepEqual(turned.map(({ coordinate, factor }) => [coordinate.axis, factor]), [["abduction", -1], ["twist", -1]]);
    // Hinges have no other axis to turn about.
    assert.equal(mirror.values.some(({ coordinate }) => coordinate.of === "leftForeCannon"), false);
  });
});

test("a body in the middle turns the other way on the hinge that is named, and no foot need hang", (): void => {
  const { rig } = stateLeggedRig({
    entity: { effectors: [{ id: "Foot", kind: "foot", at: { part: null }, chain: ["knee"] }] },
    joints: [{ id: "tail", kind: "hinge", rides: null }, { id: "knee", kind: "hinge", rides: null }],
    sites: [], feet: ["Foot"], paired: [["leftFoot", "rightFoot"]], hangs: false, turned: ["tail"],
  });
  assert.deepEqual(rig!.ends, [{ id: "Foot", from: "root", site: "Foot" }]);
  assert.deepEqual(rig!.symmetries![0]!.values, [{ coordinate: { of: "tail" }, factor: -1, offset: 0 }]);
  assert.deepEqual(rig!.symmetries![0]!.parts, []);
});
