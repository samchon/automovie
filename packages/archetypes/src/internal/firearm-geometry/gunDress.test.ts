import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { AutoMovieArchetypeLongGun } from "../../models/weapons/AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeStageMatchlock } from "../../models/weapons/AutoMovieArchetypeStageMatchlock";
import { AutoMovieArchetypeStagePercussionRifle } from "../../models/weapons/AutoMovieArchetypeStagePercussionRifle";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";

type Options = AutoMovieArchetypeDetail.IOptions;

const greatest = (points: readonly IAutoMovieVector3[], of: (point: IAutoMovieVector3) => number): number =>
  points.reduce((most, point) => Math.max(most, of(point)), -Infinity);

const { handgun, longGun } = FIREARM_SIEGE_INPUTS;
const LOCK = ["trigger", "lock-plate", "pan", "frizzen", "cock"];

describe("stage guns in high detail", (): void => {
  test("puts both sights of a pistol on its highest line, their radius apart", (): void => {
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypeHandgun.create({ ...handgun.fullSize, sights: "polymer", ...options }),
      ["grip", "trigger", "magazine", "barrel", "slide", "slide-rear", "frame"], 0.006, [{ slide: [0.04] }],
    );
    const slide = points("slide");
    const top: number = greatest(slide, ({ y }) => y);
    assert.ok(Math.abs(top - 0.139) <= 1e-9);
    // Between the two lies the roof, 3.5 mm lower.
    const { behind, sight } = AutoMovieArchetypeHandgun.BUILD.slide;
    const seen = slide.filter(({ y }) => y > top - 0.003).map(({ z }) => z + behind - sight);
    assert.ok(seen.every((z) => Math.abs(z) <= 0.0016 || Math.abs(z - 0.165) <= 0.0016), String(seen));
    assert.ok(seen.some((z) => z > 0.1) && seen.some((z) => z < 0.1));
  });

  test("cuts a flute between every two chambers of a revolver", (): void => {
    const points = assertDetailNear(
      (options: Options) => AutoMovieArchetypeHandgun.create({ ...handgun.revolver, ...options }),
      ["grip", "trigger", "frame", "strap", "cylinder", "barrel", "front-sight", "hammer", "gate"], 0.006, [],
      // The handle narrows from the front to where it meets the frame.
      { grip: ({ x, y, z }) => [-x, x].flatMap((side) =>
        ([[-1, -1], [-1, 1], [1, -1], [1, 0.52]] as const).map(([up, along]) => [side, up * y, along * z] as const)) },
    );
    const cylinder = points("cylinder");
    const front: number = greatest(cylinder, ({ z }) => z);
    const mouth = cylinder.filter(({ z }) => z > front - 1e-6);
    const whole: number = 0.5 * 1.6 * 0.0254;
    const middle: number = greatest(mouth, ({ y }) => y) - whole;
    // A flute lies on either side, half way between two chambers.
    assert.ok(greatest(mouth, ({ x }) => Math.abs(x)) < 0.985 * whole);
    assert.ok(mouth.some(({ x, y }) => Math.abs(Math.abs(x) - (whole - 0.003)) <= 1e-9 && Math.abs(y - middle) <= 1e-9));
  });

  test("shapes the stock and the lock of a flintlock pistol", (): void => {
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeHandgun.create({ ...handgun.flintlock, ...options }),
      ["grip", "stock", "fore-stock", ...LOCK], 0.012, [{ cock: [50] }],
    );
  });

  test("raises the sights of a breech-loader to its line of aim", (): void => {
    const cases = [
      ["shotgun", ["breech-block"]], ["rifle", ["bolt", "bolt-handle"]], ["leverAction", ["breech-block", "lever", "hammer"]],
    ] as const;
    for (const [kind, action] of cases) {
      const points = assertDetailNear(
        (options: Options) => AutoMovieArchetypeLongGun.create({ ...longGun[kind], ...options } as AutoMovieArchetypeLongGun.IParams, 1),
        ["receiver", "barrel", "fore-end", "grip", "trigger", ...action], 0.012,
      );
      // The barrel's line is the model's own height zero.
      assert.ok(Math.abs(greatest(points("barrel"), ({ y }) => y) - longGun[kind].sightHeight) <= 1e-9, kind);
    }
  });

  test("shapes the locks of a musket and of the two period guns", (): void => {
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeLongGun.create({ ...longGun.musket, ...options }, 1),
      ["receiver", "fore-end", "grip", "stud", "ramrod", "pipe-1", "pipe-2", "pipe-3", "pipe-4", ...LOCK], 0.012, [{ ramrod: [0.3] }],
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeStageMatchlock.create(options),
      ["fore-stock", "trigger", "pan", "serpentine"], 0.006, [{ cock: [40] }],
    );
    assertDetailNear(
      (options: Options) => AutoMovieArchetypeStagePercussionRifle.create(options),
      ["fore-stock", "trigger", "nipple", "hammer", "hammer-nose", "hammer-spur", "ramrod", "pipe"], 0.006, [{ cock: [50] }],
    );
  });
});

test("the ramrod pipe count sets the musket's supporting hand and preserves the muzzle seat", () => {
  for (const pipes of [3, 4]) {
    const gun = prepareArchetype(AutoMovieArchetypeLongGun.create({
      ...longGun.musket, lock: { rod: { pipe: 0.04, pipes } },
    }, 1));
    const { length, barrel } = gun.model.dimensions as Record<string, number>;
    const step = (barrel! - 0.04) / pipes;
    assert.ok(Math.abs(gun.site("foreEnd").z - (length! - barrel! + step)) < 1e-9);
    assert.ok(Math.abs(gun.site("bayonet").z - length!) < 1e-9);
    assert.ok(gun.site("pipe").z < gun.site("bayonet").z);
    assert.ok(gun.site("pipe").z > gun.site("foreEnd").z);
    const names = new Set(gun.model.parts.flatMap(({ name, id }) => [name ?? "", id]).filter((key) => /^pipe-\d+$/.test(key)));
    assert.deepEqual([...names].sort(), Array.from({ length: pipes }, (_, index) => `pipe-${index + 1}`));
  }
});

test("an explicit handgun load changes the published mass only when loaded", () => {
  const mass = (loaded: boolean, load: number) => prepareArchetype(
    AutoMovieArchetypeHandgun.create({ ...handgun.fullSize, loaded, load }, 1),
  ).model.properties!.mass;
  assert.equal(mass(false, 0.15), mass(false, 0.2));
  assert.ok(Math.abs(mass(true, 0.2) - mass(true, 0.15) - 0.05) < 1e-9);
});

test("LongGun reports the original pipes count before expanding its members", () => {
  for (const pipes of [0, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeLongGun.create({ ...longGun.musket, lock: { rod: { pipes } } }, 1),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "pipes" && value === pipes), JSON.stringify(result.errors));
  }
});
