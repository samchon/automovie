import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { readPartPieces } from "../../internal/test/archetypes/readPartPieces";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCannon } from "./AutoMovieArchetypeCannon";
import { AutoMovieArchetypeHandgun } from "./AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

test("keeps the prop sights with their chosen frame, height and spacing", () => {
  const compact = AutoMovieArchetypeHandgun.part({ frame: "compact", model: "g19", sights: "steel" });
  const full = AutoMovieArchetypeHandgun.part({ frame: "fullSize", model: "p320m17" });
  const custom = AutoMovieArchetypeHandgun.part({
    length: 0.22, height: 0.15, sightRadius: 0.18, triggerReach: 0.075,
    gripDepth: 0.055, build: { bore: 0.016 },
  });
  readObjects({ compact, full, custom }, ({ site, weigh }) => {
    assertNear(weigh("full").mass, 0.8391, "second model");
    for (const [name, space] of [["compact", 0.152], ["full", 0.168], ["custom", 0.18]] as const)
      assertNear(site(name, "frontSight").at[2] - site(name, "sight").at[2], space, name);
    assertTriple(site("custom", "mouth").at, [0, 0.134, 0.2], "front");
    assertNear(site("custom", "triggerFace").at[2], 0.075, "reach");
    assertNear(site("custom", "grip").at[2], 0.0275, "grip centre");
  });
  const antique = AutoMovieArchetypeHandgun.part({ frame: "flintlock", loaded: true, barrel: 0.24, ball: 0.014 });
  readPartPieces(antique, (extent) => {
    assertNear(extent("barrel").z.size, 0.24, "period barrel");
    assertNear(extent("rounds").x.size, 0.014, "display ball");
  });
});

test("moves the stage stock independently of the sight line", () => {
  const prop = AutoMovieArchetypeLongGun.part({ barrel: 0.38, lengthOfPull: 0.29, sightHeight: 0.06, travel: 0.07 });
  const antique = AutoMovieArchetypeLongGun.part({ kind: "musket", ball: 0.016, lock: { stud: { back: 0.04 } } });
  readObjects({ prop, antique }, ({ site }) => {
    const drawn = { stockRelease: 1, stock: 0.07 };
    assertNear(site("prop", "butt", drawn).at[2], -0.07, "extended");
    assertNear(site("prop", "trigger", drawn).at[2], 0.29, "fixed");
    const front = site("prop", "frontSight", drawn).at;
    assertTriple(site("prop", "sight", drawn).at, [0, 0.06, front[2] - 0.38], "rear");
    assertNear(site("antique", "frontSight").at[2], 1.433, "stud");
  });
  readPart(prop, ({ refuses }) => refuses({ stockRelease: 1, stock: 0.071 }));
  readPartPieces(antique, (_, points) => {
    const mouth = points("barrel").filter(([, , z]) => Math.abs(z - 1.473) <= 1e-9);
    assertNear(Math.min(...mouth.map(([x, y]) => Math.hypot(x, y))), 0.00875, "inner edge");
  });
});

const sizes = { length: 1.44, barrel: 0.98, depth: 0.13, width: 0.05, build: { butt: 0.085 } };
test.each([
  ["matchlock", AutoMovieArchetypeStageMatchlock.part(sizes)],
  ["percussion rifle", AutoMovieArchetypeStagePercussionRifle.part(sizes)],
] as const)("keeps the period %s stock and barrel at their stated sizes", (_, part) =>
  readPartPieces(part, (extent) => {
    const butt = extent("butt");
    assertTriple([butt.x.size, butt.y.size, butt.z.size], [0.05, 0.13, 0.085], "stock");
    const barrel = extent("barrel");
    assertNear(barrel.z.high, 1.44, "muzzle");
    assertNear(barrel.z.low, 0.46, "rear");
  }));

test("places the stage carriage at the chosen track and respects its travel", () => {
  const field = AutoMovieArchetypeCannon.part({ trunnionHeight: 1.15, wheelDiameter: 1.4, track: 1.6, recoil: 0.6 });
  const naval = AutoMovieArchetypeCannon.part({ kind: "navalGun", frontWheelDiameter: 0.4, wheelDiameter: 0.32 });
  const bed = AutoMovieArchetypeCannon.part({ kind: "mortar", bedLength: 1.4, bedWidth: 1, colors: { tube: "#124578" } });
  readObjects({ field, naval, bed }, ({ site, port, compiler }) => {
    assertNear(site("field", "mouth").at[1], 1.15, "tube height");
    assertTriple(port("field", "joint:leftSpin").at, [0.8, 0.7, 0], "axle");
    assertNear(site("field", "mouth").at[2] - site("field", "mouth", { recoil: 0.6 }).at[2], 0.6, "travel");
    assertNear(site("naval", "foreLeftSpin").at[1], 0.2, "front truck");
    assertNear(site("naval", "hindLeftSpin").at[1], 0.16, "rear truck");
    const model = requireArchetypeFixture(compiler.parts.appearance("bed"));
    assert.ok(model.materials.some(({ baseColor }) => baseColor.hex === "#124578"));
  });
  readPart(field, ({ refuses }) => refuses({ recoil: 0.61 }));
  readPartPieces(bed, (extent) => {
    assertNear(extent("bed").x.size, 1, "bed width");
    assertNear(extent("bed").z.size, 1.4, "bed length");
  });
});
