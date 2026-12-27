import { WEAPON_LOOP_MODELS } from "../../internal/costume-fittings/WEAPON_LOOP_MODELS";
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
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeWeaponLoop } from "./AutoMovieArchetypeWeaponLoop";

const WALLS: string[] = ["wallFront", "wallBack", "wallLeft", "wallRight"];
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
  site: "mount" | "belt",
): IAutoMovieVector3 {
  const affordance = built.model.affordances.find(({ id }) => id === site)!;
  return AutoMovieGeometryQuaternion.rotateVector(affordance.frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
}

/** The opening across between two opposite walls. */
function bore(built: ReturnType<typeof build>, axis: "x" | "z"): number {
  const [low, high] =
    axis === "x" ? ["wallRight", "wallLeft"] : ["wallBack", "wallFront"];
  return (
    archetypeExtent(built.reader, axis, [high!]).low -
    archetypeExtent(built.reader, axis, [low!]).high
  );
}

describe("AutoMovieArchetypeWeaponLoop", (): void => {
  test("rings a belt loop round its read opening, tangent to the strap behind it", (): void => {
    for (const [sizes, aperture] of [
      [{ model: "safariland692s" }, 0.035],
      [{ sizes: "specimen", aperture: 0.05 }, 0.05],
    ] as const) {
      const built = build(
        AutoMovieArchetypeWeaponLoop.create(
          { kind: "belt", ...sizes, ...COSTUME_INPUTS.beltLoop },
          3,
        ),
      );
      const { wall } = COSTUME_INPUTS.beltLoop;
      const ring = archetypeExtent(built.reader, "x", ["ring"]);
      const foot = archetypeExtent(built.reader, "x", ["strapFoot"]);
      near(ring.low, -(aperture / 2 + wall), "ring's face at the strap");
      near(foot.high, ring.low, "strap on the ring");
      near(archetypeExtent(built.reader, "y", ["strapFoot"]).low, 0, "strap from the ring's foot");
      assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
    }
  });

  test("rings a belt loop's read opening with four walls standing on the origin, under the strap to the belt", (): void => {
    // Rothco's two-ring baton holder: a 1.5 in ring.
    const built = build(
      AutoMovieArchetypeWeaponLoop.create(
        { kind: "belt", model: "rothco", section: "square", ...COSTUME_INPUTS.beltLoop },
        3,
      ),
    );
    near(bore(built, "x"), WEAPON_LOOP_MODELS.belt.rothco.aperture, "opening across X");
    near(bore(built, "z"), WEAPON_LOOP_MODELS.belt.rothco.aperture, "opening across Z");
    const walls = archetypeExtent(built.reader, "y", WALLS);
    near(walls.low, 0, "walls on the origin");
    near(walls.size, built.model.dimensions.length!, "walls' height");
    near(built.model.properties!.mass, built.model.dimensions.mass!, "mass");

    const socket = built.model.affordances.find(({ id }) => id === "mount")!
      .frame.translation;
    near(socket.x, 0, "socket x");
    near(socket.y, walls.high, "socket at the opening's top");
    near(socket.z, 0, "socket z");
    near(out(built, "mount").y, 1, "socket faces up");

    const strap = {
      x: archetypeExtent(built.reader, "x", ["strap"]),
      y: archetypeExtent(built.reader, "y", ["strap"]),
    };
    near(strap.y.low, walls.high, "strap rises from the walls' top");
    near(
      strap.x.high,
      archetypeExtent(built.reader, "x", ["wallRight"]).low,
      "strap on the wearer's side of the walls",
    );
    const belt = built.model.affordances.find(({ id }) => id === "belt")!;
    near(belt.frame.translation.x, strap.x.low, "belt on the strap's wearer face");
    near(belt.frame.translation.y, strap.y.high, "belt at the strap's top");
    near(out(built, "belt").x, -1, "belt faces the wearer");
    assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
  });

  test("leads the strap of a back sleeve up to the belt when its author says so", (): void => {
    const built = build(
      AutoMovieArchetypeWeaponLoop.create({
        kind: "back",
        strapAt: "above",
        ...COSTUME_INPUTS.backLoop,
        // Above the opening the strap may be longer than the sleeve.
        strap: COSTUME_INPUTS.backLoop.length + 0.02,
      }),
    );
    const walls = archetypeExtent(built.reader, "y", WALLS);
    near(archetypeExtent(built.reader, "y", ["strap"]).low, walls.high, "strap rises from the walls' top");
    assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
  });

  test("straps a back sleeve along its middle inside its length and lets through what it carries", (): void => {
    // Official Baseball Rules 2024, 3.02(a): a bat is at most 2.61 in across.
    const maxBatBarrel: number = 2.61 * AutoMovieArchetypeUnits.INCH;
    for (const [aperture, passes] of [
      [0.04, 0.035],
      [0.075, maxBatBarrel],
      [0.09, maxBatBarrel],
    ] as const) {
      const built = build(
        AutoMovieArchetypeWeaponLoop.create({
          kind: "back",
          ...COSTUME_INPUTS.backLoop,
          aperture,
          passes,
        }),
      );
      near(bore(built, "x"), aperture, `aperture ${aperture} across X`);
      near(bore(built, "z"), aperture, `aperture ${aperture} across Z`);
      assert.ok(bore(built, "x") >= passes);
      const walls = archetypeExtent(built.reader, "y", WALLS);
      const strap = archetypeExtent(built.reader, "y", ["strap"]);
      near(archetypeExtent(built.reader, "y").high, walls.high, "nothing above the sleeve");
      near((strap.low + strap.high) / 2, (walls.low + walls.high) / 2, "strap centred");
      assert.ok(strap.low >= walls.low && strap.high <= walls.high, "strap inside the sleeve");
      const belt = built.model.affordances.find(({ id }) => id === "belt")!;
      near(belt.frame.translation.y, (walls.low + walls.high) / 2, "belt at the middle");
      near(out(built, "belt").x, -1, "belt faces the wearer");
      assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
    }

    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeWeaponLoop.create({
          kind: "back",
          ...COSTUME_INPUTS.backLoop,
          aperture: 0.06,
          passes: maxBatBarrel,
        }),
      ).success,
      "a sleeve narrower than its bat is reported",
    );
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeWeaponLoop.create({
          kind: "back",
          ...COSTUME_INPUTS.backLoop,
          strap: COSTUME_INPUTS.backLoop.length + 0.02,
        }),
      ).success,
      "strap longer than back sleeve is reported",
    );
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeWeaponLoop.create({ kind: "belt" }, 1),
      ).success,
      "omitted unmeasured belt loop dimensions are reported",
    );
  });

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(A.model("weaponloop-part", root)));
    const make = (params?: AutoMovieArchetypeWeaponLoop.IPartParams): IAutoMoviePartUse =>
      A.use(AutoMovieArchetypeWeaponLoop.part(params));
    try {
      requireArchetypeFixture(session.add(A.model("weaponloop-part", make())));
      assert.equal(changes(make()), false);
      for (const next of [
        () => make({ kind: "back", section: "square", strapAt: "middle" }),
        () => make({ kind: "belt", section: "square", strapAt: "above" }),
      ]) {
        assert.equal(changes(next()), true);
        assert.equal(changes(next()), false);
      }
    } finally {
      session.close();
    }
  });
});
