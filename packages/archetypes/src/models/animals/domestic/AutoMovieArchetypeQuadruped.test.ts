import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeFoal } from "../equid/AutoMovieArchetypeFoal";
import { AutoMovieArchetypeHorse } from "../equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";

// Measure the head on a complete model. The motion contact belongs to the
// head link, while the picture and both rings are read in model metres.
function checkHead(
  declaration: IAutoMovieModelDeclaration,
  drop: number,
  ahead: number,
  radius: number,
  detail: "low" | "high",
  bittedHeight?: number,
): void {
  const { reader, publication } = prepareArchetype(declaration, { tables: ["pose", "extent"] });
  const rig = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "statedRig" }));
  const muzzle = rig?.sites?.find(({ id }) => id === "muzzle")?.on;
  assert.ok(muzzle?.type === "link" && muzzle.id === "head");
  const length = Math.hypot(drop, ahead);
  const tip = muzzle.frame.position;
  const near = (value: number, expected: number, what: string): void =>
    assert.ok(Math.abs(value - expected) < 1e-7, `${what}: ${value} vs ${expected}`);
  near(Math.hypot(tip.x, tip.y, tip.z), length + radius, "contact from poll");
  // Ball joints have no grasp frame. The neck stays at rest throughout
  // each nod, so the poll is the head pivot in the neck's rest frame.
  const neck = reader.joints.find(({ id }) => id === "neck");
  const joint = reader.joints.find(({ id }) => id === "head");
  assert.ok(neck && neck.parent === null && joint?.parent === neck.id);
  const offset = AutoMovieGeometryQuaternion.rotateVector(neck.rest.rotation, joint.rest.translation);
  const root = neck.rest.translation;
  const origin = { x: root.x + offset.x, y: root.y + offset.y, z: root.z + offset.z };
  for (const angle of [0, -20, 10]) {
    const state = { head: [angle, 0, 0] };
    const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
    const site = (name: string) => pose.affordances.find(({ id }) => id === name)!.frame;
    const head = pose.parts.find(({ id }) => id === "head");
    assert.ok(head?.transform);
    const axis = AutoMovieGeometryQuaternion.rotateVector(head.transform.rotation, { x: 0, y: 1, z: 0 });
    const pitch = Math.atan2(drop, ahead) + angle * Math.PI / 180;
    assertTriple([axis.x, axis.y, axis.z], [0, -Math.sin(pitch), Math.cos(pitch)], "head direction");
    const hit = AutoMovieGeometryQuaternion.rotateVector(head.transform.rotation, tip);
    assertTriple([hit.x, hit.y, hit.z], [0, axis.y * (length + radius), axis.z * (length + radius)], "muzzle");
    const at = head.transform.translation;
    assertTriple([at.x, at.y, at.z],
      [origin.x, origin.y + axis.y * length / 2, origin.z + axis.z * length / 2], "head center");
    const physical = requireArchetypeFixture(reader.read({ type: "extent", parts: ["head"], geometry: "solids", along: axis, state }));
    near(physical.max - physical.min, length + 2 * radius, "physical length");
    if (detail === "high") {
      assert.equal(head.geometry.type, "mesh");
      const ys = head.geometry.mesh.positions.filter((_, i) => i % 3 === 1);
      near(Math.max(...ys), length / 2 + radius, "visible nose");
      near(Math.min(...ys), -length / 2 - radius, "visible poll");
    }
    if (bittedHeight !== undefined) {
      const mouth = 0.03 * bittedHeight;
      const turn = angle * Math.PI / 180;
      for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
        const bit = site(side + "Bit").translation;
        assertTriple([bit.x - origin.x, bit.y - origin.y, bit.z - origin.z],
          [sign * 0.05 * bittedHeight, axis.y * length + mouth * (Math.cos(turn) + Math.sin(turn)),
            axis.z * length + mouth * (Math.sin(turn) - Math.cos(turn))], side + " bit");
      }
    }
  }
}

for (const detail of ["low", "high"] as const) {
  for (const [cohort, height, snout] of [
    ["pet", 0.5692, 0.0945], ["show", 0.5685, 0.0919], ["sled", 0.6022, 0.0942],
  ] as const)
    test(`the ${cohort} dog's ${detail} muzzle follows its measured snout`, () => {
      const dog = AutoMovieArchetypeDog.create({ cohort, mass: 23, detail }, 17);
      checkHead(dog, 0.0456 * height, 0.1493 * height + snout, 0.0789 * height, detail);
    });

  test(`a lead and collar stay on the neck through a ${detail} dog's nod`, () => {
    const collar = { width: 0.03, thickness: 0.005, leadLength: 1.2, leadRadius: 0.005 };
    const pet = AutoMovieArchetypeDog.create({ mass: 23, cohort: "pet", collar, detail }, 17);
    checkHead(pet, 0.0456 * 0.5692, 0.1493 * 0.5692 + 0.0945, 0.0789 * 0.5692, detail);
    const { site, model } = prepareArchetype(pet, { tables: ["pose"] });
    assert.ok(Math.abs(model.properties!.mass - 23) < 1e-9);
    for (const name of ["leadRing", "lead"] as const) {
      const rest = site(name);
      assert.deepEqual(site(name, { head: [10, 0, 0] }), rest);
      assert.notDeepEqual(site(name, { neck: [10, 0, 0] }), rest);
    }
  });

  test(`the ${detail} cat keeps the measured head length after allowing for its girth`, () => {
    const radius = 0.2304 / (2 * Math.PI);
    const length = 0.1258 - 2 * radius;
    const pitch = 12 * Math.PI / 180;
    checkHead(AutoMovieArchetypeCat.create({ detail }, 0),
      length * Math.sin(pitch), length * Math.cos(pitch), radius, detail);
  });

  for (const [cohort, face, width] of [
    ["boso-adult-male", 0.2669, 0.1219], ["boso-adult-female", 0.2441, 0.1037],
  ] as const)
    test(`the ${detail} ${cohort} deer turns its own measured skull`, () => {
      const animal = AutoMovieArchetypeDeer.create({ cohort, detail }, 1);
      const pitch = 35 * Math.PI / 180;
      checkHead(animal, (face - width) * Math.sin(pitch), (face - width) * Math.cos(pitch), width / 2, detail);
    });

  test(`the ${detail} ox keeps the measured face length on its pitched head`, () => {
    const length = 0.4292 - 0.1693;
    const pitch = 50 * Math.PI / 180;
    const ox = AutoMovieArchetypeOx.create({ ...AutoMovieArchetypeOx.REFERENCE, detail }, 17);
    checkHead(ox, length * Math.sin(pitch), length * Math.cos(pitch), 0.1693 / 2, detail);
  });

  test(`the ${detail} newborn keeps its muzzle at its own height`, () => {
    const { foal } = EQUID_INPUTS;
    const h = foal.withersHeight;
    checkHead(AutoMovieArchetypeFoal.create({ ...foal, detail }, 17), 0.31 * h, 0.18 * h, 0.06 * h, detail);
  });

  for (const [kind, create] of [
    ["horse", AutoMovieArchetypeHorse.create], ["pony", AutoMovieArchetypePony.create],
    ["donkey", AutoMovieArchetypeDonkey.create], ["mule", AutoMovieArchetypeMule.create],
  ] as const)
    test(`the ${detail} ${kind} carries the bit beside its own muzzle`, () => {
      const specimen = EQUID_INPUTS[kind];
      const h = specimen.withersHeight;
      const { body, ...sizes } = specimen;
      const bare = create({ ...specimen, detail }, 17);
      checkHead(bare, 0.31 * h, 0.18 * h, 0.06 * h, detail);
      const nose = { length: 0.4, pitch: -60 };
      const fitted = { ...sizes, detail, body: { ...body, head: { ...body.head, nose } },
        tack: EQUID_INPUTS.equipment.saddle };
      const animal = create(fitted, 17);
      assert.deepEqual(AutoMovieArchetypeQuadruped.create({ kind, ...fitted }, 17), animal);
      assert.deepEqual(AutoMovieArchetypeQuadruped.create({ kind, ...specimen, detail }, 17), bare);
      for (const key of ["noseDrop", "noseAhead", "noseLength"])
        assert.ok(!Object.hasOwn(animal.draw.laws ?? {}, key), key);
      checkHead(animal, 0.2 * Math.sqrt(3) * h, 0.2 * h, 0.06 * h, detail, h);
    });

  test(`the ${detail} equid moves both bit rings with an independently fitted nose`, () => {
    const { horse, equipment } = EQUID_INPUTS;
    const h = horse.withersHeight;
    for (const nose of [{ drop: 0.35, ahead: 0.18 }, { drop: 0.31, ahead: 0.22 }, { length: 0.36, pitch: -45 }]) {
      const body = { ...horse.body, head: { ...horse.body.head, nose } };
      const equid = AutoMovieArchetypeEquid.equid("equid", { ...horse, body, detail, tack: equipment.saddle }, 17);
      const drop = nose.drop ?? 0.36 / Math.SQRT2;
      const ahead = nose.ahead ?? 0.36 / Math.SQRT2;
      checkHead(equid, drop * h, ahead * h, 0.06 * h, detail, h);
    }
  });
}

const OWN = {
  horse: () => AutoMovieArchetypeHorse.part(),
  pony: () => AutoMovieArchetypePony.part(),
  donkey: () => AutoMovieArchetypeDonkey.part(),
  mule: () => AutoMovieArchetypeMule.part(),
  dog: () => AutoMovieArchetypeDog.part(),
  cat: () => AutoMovieArchetypeCat.part(),
  ox: () => AutoMovieArchetypeOx.part(),
  camel: () => AutoMovieArchetypeCamel.part(),
  deer: () => AutoMovieArchetypeDeer.part(),
};

for (const kind of ["horse", "dog", "cat", "camel"] as const)
  test(`keeps physical invariants and joint travel under the detailed ${kind} part`, () => {
    const animal = AutoMovieArchetypeQuadruped.part({ kind });
    assertPartDualDetail({ [kind]: animal });
    assertPartDetail(animal, {
      ports: ["poll"],
      state: { head: -20, neck: 15 },
      label: kind,
    });
  });

test("carries dual detail and ear/head pose invariance on a foal part", () => {
  const foal = AutoMovieArchetypeFoal.part();
  assertPartDualDetail({ foal });
  assertPartDetail(foal, {
    ports: ["poll"],
    state: { head: -30 },
    label: "Foal(-30)",
  });
  assertPartDetail(foal, {
    ports: ["poll"],
    state: { head: 15 },
    label: "Foal(+15)",
  });
});

test("declares each kind as that kind's own family does", (): void => {
  for (const kind of AutoMovieArchetypeQuadruped.KINDS) {
    const chosen = AutoMovieArchetypeQuadruped.part({ kind });
    const direct = OWN[kind]();
    assert.deepEqual(chosen, direct);
    const fixture = openPartFixture({ chosen, direct });
    try {
      assert.deepEqual(fixture.sites("chosen"), fixture.sites("direct"), kind);
      assert.deepEqual(fixture.weigh("chosen"), fixture.weigh("direct"), kind);
      for (const port of ["head", "poll", "leftFore", "rightHind", "saddle", "leftFlank"])
        for (const head of [-10, 0, 5]) {
          const expected = fixture.port("direct", port, { head });
          const actual = fixture.port("chosen", port, { head });
          assertTriple(actual.at, expected.at, kind + " " + port);
          assertTriple(actual.out, expected.out, kind + " " + port);
          assertTriple(actual.along, expected.along, kind + " " + port);
        }
    } finally {
      fixture.close();
    }
  }
});

test("keeps an unrecognised kind for the compiler without assigning another animal", () => {
  const kind = "unknown-animal" as AutoMovieArchetypeQuadruped.Kind;
  const whole = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeQuadruped.create({ kind } as AutoMovieArchetypeQuadruped.IParams));
  assert.ok(!whole.success);
  assert.ok(whole.errors.some(({ segments, reason, value }) =>
    segments.includes("kind") && (value === kind || reason.includes(kind))));
  assert.deepEqual(whole.value?.model.parts ?? [], []);
  assert.deepEqual(whole.value?.model.affordances ?? [], []);
  const fixture = openPartFixture({ unknown: AutoMovieArchetypeQuadruped.part({ kind }) });
  try {
    const result = fixture.compiler.model.compile({ target: "part-model", id: "unknown" });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ segments, reason, value }) =>
      segments.includes("kind") && (value === kind || reason.includes(kind))));
    assert.deepEqual(result.value?.model.parts ?? [], []);
    assert.deepEqual(result.value?.model.affordances ?? [], []);
  } finally {
    fixture.close();
  }
});

test("unregistered cohorts supply no anatomy or equipment to either consumer", () => {
  const cohort: string = "unknown-cohort";
  for (const kind of ["dog", "camel", "deer"] as const) {
    const whole = AutoMovieArchetypeQuadruped.create({ kind, cohort, mass: 50 } as AutoMovieArchetypeQuadruped.IParams);
    const piece = AutoMovieArchetypeQuadruped.part({ kind, cohort } as AutoMovieArchetypeQuadruped.IPartParams);
    const fixture = openPartFixture({ [kind]: piece });
    try {
      for (const result of [
        archetypeFamilyCompiler.model.compile(whole),
        fixture.compiler.model.compile({ target: "part-model", id: kind }),
      ]) {
        assert.ok(!result.success, kind);
        assert.ok(result.errors.some(({ segments, reason, value }) =>
          segments.includes("cohort") && (value === cohort || reason.includes(cohort))), kind);
        assert.deepEqual(result.value?.model.parts ?? [], [], kind);
        assert.deepEqual(result.value?.model.affordances ?? [], [], kind);
      }
    } finally {
      fixture.close();
    }
  }
});

test("only the selected antler option binds tine counts and carries branches", () => {
  for (const tines of [-1, 2.5, 0, 3]) {
    const animal = (antlers: boolean) => AutoMovieArchetypeDeer.create({
      cohort: "boso-adult-male", antlers, antlerForm: { tines },
    });
    const bare = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(animal(false))).model;
    assert.ok(!bare.parts.some(({ name }) => name?.includes("Antler")));
    assert.equal(bare.dimensions.tines, undefined);
    const result = archetypeFamilyCompiler.model.compile(animal(true));
    if (tines === 0 || tines === 3) assert.ok(result.success);
    else {
      assert.ok(!result.success);
      assert.ok(result.errors.some(({ segments, value }) => segments.includes("tines") && value === tines));
    }
    assert.ok(result.value);
    const model = result.value.model;
    assert.equal(model.dimensions.tines, tines === 3 ? 3 : 0);
    for (const side of ["left", "right"]) {
      const beam = side + "Antler";
      assert.ok(model.parts.some(({ name }) => name === beam));
      const branches = new Set(
        model.parts.map(({ name }) => name).filter((name) => name?.startsWith(beam + "Tine")),
      );
      const expected = tines === 3 ? [beam + "Tine1", beam + "Tine2", beam + "Tine3"] : [];
      assert.deepEqual(branches, new Set(expected));
    }
  }
});
