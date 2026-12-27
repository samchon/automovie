import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeWeaponRack } from "./AutoMovieArchetypeWeaponRack";

function build(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { publication, model, reader };
}

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-12,
    `${label}: ${got}, ${wanted} expected`,
  );
}

function out(
  built: ReturnType<typeof build>,
  site: AutoMovieArchetypeWeaponRack.Affordance,
): IAutoMovieVector3 {
  const affordance = built.model.affordances.find(({ id }) => id === site)!;
  return AutoMovieGeometryQuaternion.rotateVector(affordance.frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
}

describe("AutoMovieArchetypeWeaponRack", (): void => {
  test("builds each read stand whole to its maker's width, depth and height on the floor", (): void => {
    for (const [model, width, depth, height, inputs] of [
      // Medieval Extreme: a 66 x 23 cm base (3 cm high), 84 cm tall.
      ["medievalExtreme", 0.66, 0.23, 0.84, COSTUME_INPUTS.weaponRack],
      // Gladney: 69.5 x 22 x 66 cm, authored base height.
      ["gladney", 0.695, 0.22, 0.66, COSTUME_INPUTS.weaponRackGladney],
    ] as const) {
      const built = build(
        AutoMovieArchetypeWeaponRack.create({ model, ...inputs }, 2),
      );
      near(archetypeExtent(built.reader, "x").size, width, `${model} width`);
      near(archetypeExtent(built.reader, "z").size, depth, `${model} depth`);
      near(archetypeExtent(built.reader, "y").low, 0, `${model} on the floor`);
      near(archetypeExtent(built.reader, "y").high, height, `${model} height`);
      near(built.model.properties!.mass, built.model.dimensions.mass!, `${model} mass`);
      assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
    }
  });

  test("spaces six slots evenly between the posts, each under a notch in the rail's front", (): void => {
    for (const [model, inputs] of [
      ["medievalExtreme", COSTUME_INPUTS.weaponRack],
      ["gladney", COSTUME_INPUTS.weaponRackGladney],
    ] as const) {
      const built = build(
        AutoMovieArchetypeWeaponRack.create({ model, ...inputs }, 4),
      );
      const left: number = archetypeExtent(built.reader, "x", ["leftPost"]).high;
      const pitch: number =
        (archetypeExtent(built.reader, "x", ["rightPost"]).low - left) / 6;
      const base = {
        y: archetypeExtent(built.reader, "y", ["base"]),
        z: archetypeExtent(built.reader, "z", ["base"]),
      };
      const rail = {
        y: archetypeExtent(built.reader, "y", ["rail"]),
        z: archetypeExtent(built.reader, "z", ["rail"]),
      };
      for (const k of [1, 2, 3, 4, 5, 6] as const) {
        const x: number = left + (k - 0.5) * pitch;
        const slot = built.model.affordances.find(
          ({ id }) => id === `slot${k}`,
        )!;
        near(slot.frame.translation.x, x, `${model} slot${k} x`);
        near(
          slot.frame.translation.y,
          base.y.high,
          `${model} slot${k} on the base's top`,
        );
        near(
          slot.frame.translation.z,
          (base.z.low + base.z.high) / 2,
          `${model} slot${k} z`,
        );
        near(out(built, `slot${k}`).y, 1, `${model} slot${k} faces up`);
        const notch = built.model.affordances.find(
          ({ id }) => id === `rail${k}`,
        )!;
        near(notch.frame.translation.x, x, `${model} rail${k} over its slot`);
        near(
          notch.frame.translation.y,
          (rail.y.low + rail.y.high) / 2,
          `${model} rail${k} y`,
        );
        near(
          notch.frame.translation.z,
          rail.z.high,
          `${model} rail${k} on the rail's front`,
        );
        near(out(built, `rail${k}`).z, 1, `${model} rail${k} faces forward`);
      }
    }
  });

  test("stands as many slots as its author states, and reports more than fit", (): void => {
    const rack = (slots: number): IAutoMovieModelDeclaration =>
      AutoMovieArchetypeWeaponRack.create({
        sizes: "specimen", width: 1.08, depth: 0.25, height: 0.9, base: 0.04,
        ...COSTUME_INPUTS.weaponRack, slots,
      });
    const { model } = build(rack(10));
    const x = (id: string): number =>
      model.affordances.find((site) => site.id === id)!.frame.translation.x;
    // Ten bays of 0.1 m between posts of 0.04 m.
    near(x("slot1"), -0.45, "slot1");
    near(x("slot10"), 0.45, "slot10");
    near(x("rail10"), 0.45, "rail10");
    for (const slots of [2.5, 15])
      assert.ok(!compiler.model.compile(rack(slots)).success, `${slots} slots`);
  });

  test("takes its author's color for the whole rack", (): void => {
    const { parts } = AutoMovieArchetypeWeaponRack.create({
      model: "medievalExtreme",
      ...COSTUME_INPUTS.weaponRack,
      color: "#010203",
    });
    for (const { id, color } of parts) assert.equal(color, "#010203", id);
  });

  test("reports omitted unmeasured dimensions and impossible post or base sizes", (): void => {
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeWeaponRack.create({
          model: "gladney",
          ...COSTUME_INPUTS.weaponRack,
        }),
      ).success,
      "gladney requires explicit base height",
    );
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeWeaponRack.create({
          model: "medievalExtreme",
        }),
      ).success,
      "medievalExtreme requires explicit post and mass",
    );
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeWeaponRack.create({
          model: "gladney",
          base: 0.66,
          post: 0.04,
          mass: 14,
        }),
      ).success,
      "base reaching rack height is reported",
    );
  });

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(A.model("weaponrack-part", root)));
    const make = (params?: AutoMovieArchetypeWeaponRack.IPartParams): IAutoMoviePartUse =>
      A.use(AutoMovieArchetypeWeaponRack.part(params));
    try {
      requireArchetypeFixture(session.add(A.model("weaponrack-part", make())));
      assert.equal(changes(make()), false);
      for (const next of [
        () => make({ model: "gladney", slots: 6 }),
        () => make({ model: "specimen", slots: 4, width: 0.5 }),
      ]) {
        assert.equal(changes(next()), true);
        assert.equal(changes(next()), false);
      }
    } finally {
      session.close();
    }
  });
});
