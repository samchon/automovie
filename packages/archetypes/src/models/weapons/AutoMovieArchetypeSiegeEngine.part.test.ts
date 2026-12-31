import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { portSites } from "../../internal/test/parts/portSites";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSiegeEngine } from "./AutoMovieArchetypeSiegeEngine";

test("sizes the floor and usable pouch from a width drawn in metres", () => {
  const sizes = { armLength: 4, axleHeight: 2.5, tipDiameter: 0.08, sling: "folded" } as const;
  const engine = AutoMovieArchetypeSiegeEngine.part({ ...sizes, pouchWidth: { dimension: "width" } });
  for (const [width, wall, floor, clear] of [[0.24, 0.04, 2.58, 0.16], [0.36, 0.06, 2.6, 0.24]] as const) {
    const plain = AutoMovieArchetypeSiegeEngine.part({ ...sizes, pouchWidth: width });
    const draw = { family: "cradle", units: { width: "m" }, fixed: { width } } as const;
    readPart(AutoMovieArchetypePart.use(portSites(engine), { draw }), (part) => part.stands("site:pouch", [0, floor, 4]));
    readPartPieces(plain, (extent) => {
      assertNear(extent("pouch").x.size, width, "outer width");
      assertNear(extent("pouch-left").x.size, wall, "side thickness");
      assertNear(extent("pouch-back").x.size, clear, "between walls");
      assertNear(extent("pouch-back").y.low, floor, "floor");
    });
    readObjects({ plain }, ({ compiler }) => {
      const stated = readPartProducts(compiler, plain);
      const bound = readPartProducts(compiler, AutoMovieArchetypePart.use(engine, { draw }));
      assert.deepEqual(stated.errors, []);
      assert.deepEqual(bound.errors, []);
      assert.deepEqual(bound.solids, stated.solids);
      assert.ok(stated.weight!.mass > 0);
      assertNear(bound.weight!.mass, stated.weight!.mass, "mass from the same material");
      const surface = bound.sites!.find(({ id }) => id === "pouch")?.surface;
      assert.ok(surface?.type === "patch");
      assert.equal(surface.outline.length, 4);
      for (const { x, z } of surface.outline) {
        assertNear(Math.abs(x), clear / 2, "usable half width");
        assertNear(Math.abs(z), width / 2, "usable half depth");
      }
    });
  }
});

test("keeps a folded sling on the arm when its unused length is supplied", () => {
  const folded = AutoMovieArchetypeSiegeEngine.part({ sling: "folded", slingLength: 2.5 });
  readPart(folded, ({ omits }) => omits("sling"));
  readObjects({ folded, plain: AutoMovieArchetypeSiegeEngine.part() }, ({ site, weigh }) => {
    assert.deepEqual(site("folded", "pouch"), site("plain", "pouch"));
    assert.deepEqual(weigh("folded"), weigh("plain"));
  });
});

test("keeps the crew engine's measured mass when the unused box changes", () => {
  const crew = AutoMovieArchetypeSiegeEngine.part({ kind: "mangonel", pull: "crew" });
  const unused = AutoMovieArchetypeSiegeEngine.part({ kind: "mangonel", pull: "crew", counterweight: 600, boxSide: 1 });
  readObjects({ crew, unused }, ({ weigh }) => assert.deepEqual(weigh("unused"), weigh("crew")));
  readPart(unused, ({ omits }) => omits("counterweight"));
});

test("changes the arm and hanging box masses without changing the windlass ratio", () => {
  const engine = (armMass: number, counterweight: number) => AutoMovieArchetypeSiegeEngine.part({
    pull: "box", sling: "hung", armMass, counterweight, totalKg: 4000,
    winchRatio: 9, winchHeight: 0.7, winchRadius: 0.3, frameWidth: 1.8, post: 0.18,
    crankGrip: 0.2, cocked: 20, armLength: 4, axleHeight: 2.5, hookLength: 0.3,
    hookAngle: 0, cordDiameter: 0.02,
  });
  for (const [arm, box] of [[250, 1200], [300, 1200], [250, 1100]] as const) {
    const part = engine(arm, box);
    readObjects({ part }, ({ compiler, site, weigh }) => {
      assertNear(weigh("part").mass, 4000, "total");
      assertTriple(site("part", "winch", { arm: -10, winch: 90 }).at, [1.09, 0.7, 0.3], "winding");
      assertTriple(site("part", "winch", { arm: -20, winch: 180 }).at, [1.09, 0.4, 0], "cocked");
      const result = readPartProducts(compiler, part);
      assert.deepEqual(result.errors, []);
      const masses = Object.values(result.masses!);
      for (const kg of [arm, box])
        assert.ok(masses.some((mass) => Math.abs(mass - kg) <= 1e-9), `${kg} kg component`);
    });
  }
  readPartPieces(engine(250, 1200), (extent) => {
    assertNear(extent("hook").z.high, 4.3, "horizontal hook tip");
    assertNear(extent("hook").y.size, 0.02, "hook thickness");
  });
});

test("fits the hung cradle, arm and windlass to a resized stage engine", () => {
  const engine = AutoMovieArchetypeSiegeEngine.part({
    pull: "box", sling: "hung", armLength: 4, shortArm: 1, armMass: 300, counterweight: 1200,
    post: 0.18, beam: 0.2, frameWidth: 1.8, axleHeight: 2.5, boxSide: 0.8,
    buttDiameter: 0.22, tipDiameter: 0.08, axleDiameter: 0.12, drumDiameter: 0.16,
    hookLength: 0.3, hookAngle: 90, cordDiameter: 0.02, winchRatio: 10, cocked: 20,
    pinLength: 0.4, pinDiameter: 0.08, pinTravel: 0.24, winchHeight: 0.7, winchRadius: 0.3,
    crankGrip: 0.2, pouchWidth: 0.4, pouchDepth: 0.18, pouchWall: 0.04, totalKg: 4000,
    colors: { wood: "#453123", cord: "#dcba98", iron: "#657485" },
  });
  readObjects({ engine }, ({ site, weigh, compiler }) => {
    assertNear(weigh("engine").mass, 4000, "budget");
    assertTriple(site("engine", "pouch").at, [0, 2.58, 7], "hung cradle");
    assertTriple(site("engine", "winch").at, [1.09, 1, 0], "handle");
    assertTriple(site("engine", "pin", { pin: 0.24 }).at, [0, 0.2, 4.24], "released");
    const model = requireArchetypeFixture(compiler.parts.appearance("engine"));
    const colors = new Set(model.materials.map(({ baseColor }) => baseColor.hex));
    for (const color of ["#453123", "#dcba98", "#657485"])
      assert.ok(colors.has(color), color);
  });
  readPartPieces(engine, (extent) => {
    assertNear(extent("arm").z.size, 5, "arm");
    assertNear(extent("arm").x.size, 0.22, "butt");
    assertNear(extent("hook").y.high, 2.8, "vertical hook");
    assertNear(extent("hook").x.size, 0.02, "hook diameter");
    assertNear(extent("pouch-left").y.size, 0.18, "cradle depth");
    assertNear(extent("pouch").x.size, 0.4, "cradle width");
    assertNear(extent("release-pin").z.size, 0.4, "pin length");
    assertNear(extent("release-pin").x.size, 0.08, "pin diameter");
    assertNear(extent("winch-drum").z.size, 0.16, "drum");
    assertNear(extent("winch-drum").x.size, 1.44, "between posts");
  });
  readPart(engine, ({ refuses }) => refuses({ pin: 0.25 }, { arm: -21, pin: 0.24 }));
});

test.each(AutoMovieArchetypeSiegeEngine.KINDS)(
  "stands a %s siege engine on y = 0 at its reference mass with working controls",
  (kind) => {
    const part = AutoMovieArchetypeSiegeEngine.part({ kind });
    assertObjectPart(part, {
      kg: AutoMovieArchetypeSiegeEngine.REFERENCE[kind].mass!,
      tolerance: 5e-3,
    });
    assert.deepEqual(Object.keys(part.sites!).sort(), ["frame", "pin", "pouch", "winch"]);
  },
);

test("supports a hung sling whose pouch turns independently of the throwing arm", () => {
  const part = AutoMovieArchetypeSiegeEngine.part({ kind: "trebuchet", slingLength: 3 });
  assertObjectPart(part, {
    kg: AutoMovieArchetypeSiegeEngine.REFERENCE.trebuchet.mass!,
    tolerance: 5e-3,
  });
  return readObjects({ trebuchet: part }, ({ site }) => {
    const rest = site("trebuchet", "pouch").at;
    const swung = site("trebuchet", "pouch", { sling: 90 }).at;
    assert.ok(Math.abs(swung[1] - rest[1]) > 1, "sling swings pouch vertically");
  });
});
