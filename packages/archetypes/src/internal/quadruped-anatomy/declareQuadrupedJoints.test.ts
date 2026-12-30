import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EQUID_INPUTS } from "../../executable/cases/internal/EQUID_INPUTS";
import { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeHorse } from "../../models/animals/equid/AutoMovieArchetypeHorse";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";
import { QUADRUPED_SKELETON_BONES } from "./QUADRUPED_SKELETON_BONES";

const LOCKED = { least: 0, most: 0 } as const;
/**
 * The flexions that the acts of the face ask for, degrees: ears pinned flat back
 * and pricked flat ahead, a curled lip, a yawn and a chewing jaw, and a head
 * lowered in a threat. No act turns these joints about another axis. An ear that
 * stands is read from the line of the head carried on past the poll, which runs
 * against the head's own, and any other joint from its rest.
 */
const FACE: Readonly<Record<string, readonly number[]>> = {
  leftEar: [-90, 90],
  rightEar: [-90, 90],
  lip: [-45],
  jaw: [3, 18],
  head: [-5],
};

function bounds<T extends {
  readonly least: IAutoMovieModelDeclaration.IExpression<string>;
  readonly most: IAutoMovieModelDeclaration.IExpression<string>;
}>(axis: T | undefined) {
  if (!axis) return undefined;
  const degrees = (value: IAutoMovieModelDeclaration.IExpression<string>): number =>
    requireArchetypeFixture(AutoMovieGeometryModel.evaluatePartExpression(value, {}, {})) + 0;
  return { ...axis, least: degrees(axis.least), most: degrees(axis.most) };
}

const balls = (declaration: IAutoMovieModelDeclaration) =>
  new Map(
    (declaration.joints ?? []).flatMap((joint) =>
      joint.kind === "ball" ? [[joint.id as string, {
        ...joint,
        flexion: bounds(joint.flexion),
        twist: bounds(joint.twist),
        abduction: bounds(joint.abduction),
      }] as const] : [],
    ),
  );

/** The degrees of a range from rest, or of an ear's from the line of the head. */
const spanOf = (
  limit: NonNullable<ReturnType<typeof balls> extends Map<string, infer J> ? J : never>["flexion"],
): { least: number; most: number } => {
  assert.ok(limit !== undefined);
  const line: number = "from" in limit ? 180 : 0;
  return { least: Number(limit.least) + line, most: Number(limit.most) + line };
};

const declarations = {
  dog: AutoMovieArchetypeDog.create({ mass: 22, cohort: "pet" }, 43),
  horse: AutoMovieArchetypeHorse.create(EQUID_INPUTS.horse, 1),
};
const animals = {
  dog: balls(declarations.dog),
  horse: balls(declarations.horse),
};

for (const [name, declaration] of Object.entries(declarations))
  test(`the compiled ${name} exposes the measured stifle ranges in degrees`, () => {
    const { reader } = prepareArchetype(declaration, { tables: ["pose"] });
    for (const [id, twist, abduction] of [
      ["leftHindTibia", [0, 20.4], [-11.4, 0]],
      ["rightHindTibia", [-20.4, 0], [0, 11.4]],
    ] as const) {
      const joint = reader.joints.find((entry) => entry.id === id);
      assert.ok(joint && joint.kind === "ball", id);
      for (const [channel, expected] of Object.entries({ twist, abduction })) {
        const axis: IAutoMovieModelProducts.IAxis | undefined =
          joint.axes.find((entry) => entry.channel === channel);
        assert.ok(axis?.range, `${id} ${channel}`);
        assert.equal(axis.unit, "deg");
        assert.deepEqual(axis.range.map((limit) => limit + 0), expected, id);
      }
    }
  });

describe.each(Object.entries(animals))("the joints of a %s", (_, joints) => {
  test("leave no axis without a range", (): void => {
    assert.ok(joints.size > 20);
    for (const [id, { flexion, abduction, twist }] of joints) {
      assert.ok(QUADRUPED_SKELETON_BONES.some((bone) => bone === id), id);
      assert.ok(flexion !== undefined, `${id} flexes within a range`);
      assert.ok(abduction !== undefined, `${id} swings aside within a range`);
      assert.ok(twist !== undefined, `${id} twists within a range`);
    }
  });

  test("let the face do what its acts ask", (): void => {
    const face = Object.entries(FACE).filter(([id]) => joints.has(id));
    assert.ok(face.length >= 3);
    for (const [id, angles] of face) {
      const range = spanOf(joints.get(id)?.flexion);
      for (const angle of angles)
        assert.ok(range.least <= angle && angle <= range.most, `${id} at ${angle}`);
    }
  });

  test("take the ranges and angles an author states, axis by axis", (): void => {
    const stock = joints.get("neck")!;
    const twist = { least: -10, most: 10 };
    const elbow = { side: "cranial", flexion: 40, extension: 160 } as const;
    const ranges = { neck: { twist } } as const;
    const own = {
      "a dog": balls(AutoMovieArchetypeDog.create({
        mass: 22, cohort: "pet",
        build: { ranges, angles: { elbow } },
      })),
      "a horse": balls(AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, ranges, angles: { elbow } })),
    };
    for (const [name, changed] of Object.entries(own)) {
      assert.deepEqual(changed.get("neck")?.twist, twist, name);
      assert.deepEqual(changed.get("neck")?.flexion, stock.flexion, name);
      assert.deepEqual(changed.get("neck")?.abduction, stock.abduction, name);
      assert.deepEqual(changed.get("leftForeRadius")?.flexion, { from: "above", least: -140, most: -20 }, name);
    }
  });

  test("measure a standing ear against the head, not against its own lean", (): void => {
    const horse = animals.horse;
    for (const id of ["leftEar", "rightEar"]) {
      const flexion = horse.get(id)?.flexion;
      assert.deepEqual(flexion, { from: "above", least: -275, most: -85 }, id);
    }
  });

  test("bend the lower limbs in one plane", (): void => {
    for (const id of [
      "leftForeRadius",
      "rightForeCannon",
      "rightHindCannon",
      "leftHindPastern",
      "head",
    ]) {
      assert.deepEqual(joints.get(id)?.abduction, LOCKED, id);
      assert.deepEqual(joints.get(id)?.twist, LOCKED, id);
    }
  });

  test("turn both stifles by mirrored ranges", (): void => {
    const left = joints.get("leftHindTibia")!;
    const right = joints.get("rightHindTibia")!;
    const mirrored = (
      range: Readonly<{ least?: unknown; most?: unknown }> | undefined,
    ) => [-Number(range?.most), -Number(range?.least)];
    assert.deepEqual(
      [Number(left.twist?.least), Number(left.twist?.most)],
      mirrored(right.twist).map((value) => value + 0),
    );
    assert.deepEqual(
      [Number(left.abduction?.least), Number(left.abduction?.most)],
      mirrored(right.abduction).map((value) => value + 0),
    );
    assert.ok(Number(left.twist?.most) > 20 && Number(left.twist?.most) < 21);
  });
});
