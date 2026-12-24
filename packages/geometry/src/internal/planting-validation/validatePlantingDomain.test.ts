import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieModelShapePattern,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingOrgan,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";

import { growPlant } from "../planting-growth/growPlant";
import { hasViolation } from "../test/archetypes/hasViolation";
import { plantingRecipe } from "../test/render/plantingRecipe";
import { validatePlantingDomain } from "./validatePlantingDomain";

type Growth = IAutoMoviePlantingDomain["growth"];

const STEM = { length: 1, taper: 0.5, gnarl: 0, twist: 0, sections: 1 } as const;
const child: IAutoMovieModelShapePattern.IBearing = { id: "a", limb: "stem", start: 1, angle: 45, size: 0.5 };

const LEAF: IAutoMoviePlantingOrgan = {
  id: "leaf",
  density: 4,
  minLevel: 0,
  size: { x: 0.1, y: 0.2, z: 0.01 },
  scaleJitter: 0,
  rollJitter: 0,
};

/** Two rounds of one limb, four leaves a metre on every level. */
function recipe(partial: Partial<IAutoMoviePlantingDomain> = {}): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "shrub",
    units: "meter",
    growth: { seed: 3, first: "stem", radius: 0.05, rounds: 2, limbs: { stem: { ...STEM, bears: [child] } } },
    organs: [LEAF],
    budget: { maxBranches: 2, maxOrgans: 6 },
    ...partial,
  };
}

/** The recipe with other fields of its growth. */
const grown = (growth: Partial<Growth>, partial: Partial<IAutoMoviePlantingDomain> = {}): IAutoMoviePlantingDomain =>
  recipe({ ...partial, growth: { ...recipe().growth, ...growth } });

function refusals(domain: IAutoMoviePlantingDomain): [string, string][] {
  const validation: IAutoMovieConstraintValidation = validatePlantingDomain({ domain });
  return validation.success
    ? []
    : validation.errors.map((v) => [v.path, v.expected]);
}

test("admits a recipe exactly at its own caps", () => {
  // Branches 1 + 1; leaves floor(4 * 1) + floor(4 * 0.5).
  assert.deepEqual(validatePlantingDomain({ domain: recipe() }), { success: true, value: null });
});

test("names every fault of the growth by its path and counts none of it then", () => {
  assert.deepEqual(
    refusals(grown({ seed: 1.5, rounds: 13.5, age: { stage: 2, onset: 0.25 }, limbs: { stem: { ...STEM, length: 0, bears: [{ limb: "twig" }] } } }))
      .map(([path]) => path),
    ["$input.growth.seed", "$input.growth.rounds", '$input.growth.limbs["stem"].length', '$input.growth.limbs["stem"].bears[0].limb',
      "$input.growth.age.stage", "$input.growth.age.onset"],
  );
});

test("bounds sixty leaflets and thirteen rounds by the recipe's own caps only", () => {
  const limbs = { stem: { ...STEM, bears: [{ ...child, count: 60 }] } };
  const fern = (maxBranches: number): IAutoMoviePlantingDomain =>
    grown({ limbs }, { organs: [], budget: { maxBranches, maxOrgans: 0 } });
  assert.deepEqual(refusals(fern(61)), []);
  assert.deepEqual(refusals(fern(60)), [
    ["$input.budget.maxBranches", "the declared growth has up to 61 straight sections, which its own cap of 60 cuts off"],
  ]);
  // 60^4 + 60^3 + 60^2 + 60 + 1 branches of 512 bytes pass 4 GiB.
  assert.deepEqual(
    refusals(grown({ limbs, rounds: 5 }, { organs: [], budget: { maxBranches: 20_000_000, maxOrgans: 0 } })),
    [["$input.growth", "13179661 branches and 0 organs take 6747986432 bytes, but a program holds 4294967296"]],
  );
  const deep = (maxBranches: number): IAutoMoviePlantingDomain =>
    grown({ rounds: 13 }, { organs: [], budget: { maxBranches, maxOrgans: 0 } });
  assert.deepEqual(refusals(deep(13)), []);
  assert.deepEqual(refusals(deep(12)), [
    ["$input.budget.maxBranches", "the declared growth has up to 13 straight sections, which its own cap of 12 cuts off"],
  ]);
});

test("refuses an absurd number of rounds without walking it, but not where the limbs end before", () => {
  const rounds: number = 0xffffffff;
  assert.deepEqual(refusals(grown({ rounds }, { organs: [], budget: { maxBranches: 1, maxOrgans: 0 } })), [
    ["$input.budget.maxBranches", "the declared growth has up to 2 straight sections or more, which its own cap of 1 cuts off"],
  ]);
  assert.deepEqual(refusals(grown({ rounds, limbs: { stem: { ...STEM, bears: [{ ...child, limb: "tip" }] }, tip: STEM } })), []);
  assert.deepEqual(refusals(grown({ rounds, least: 0.4 })), []);
});

test("refuses each field of an organ outside its interval", () => {
  assert.deepEqual(
    refusals(
      recipe({
        organs: [
          {
            id: "leaf",
            density: 0,
            minLevel: -1,
            size: { x: 0.1, y: 0, z: 0.01 },
            scaleJitter: 1.5,
            rollJitter: -1,
          },
        ],
      }),
    ),
    [
      ["$input.organs[0].density", "organ density must be within (0, Infinity]"],
      ["$input.organs[0].minLevel", "organ minimum level must be an integer within [0, Infinity]"],
      ["$input.organs[0].size.y", "organ size y must be within (0, Infinity]"],
      ["$input.organs[0].scaleJitter", "organ scale jitter must be within [0, 1]"],
      ["$input.organs[0].rollJitter", "organ roll jitter must be within [0, 1]"],
    ],
  );
});

test("admits a complete leaf mesh and refuses one that cannot be drawn", () => {
  const leaf = {
    positions: [0, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
    normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
    uvs: [0.5, 0, 1, 1, 0, 1],
    indices: [0, 1, 2],
    skin: null,
  };
  const borne = (over: object): Partial<IAutoMoviePlantingDomain> => ({ organs: [{ ...LEAF, mesh: { ...leaf, ...over } }] });
  assert.deepEqual(refusals(recipe(borne({}))), []);
  assert.deepEqual(refusals(recipe(borne({ normals: null }))), [
    ["$input.organs[0].mesh", "an organ of a plant needs indices, normals and texture coordinates"],
  ]);
  assert.deepEqual(refusals(recipe(borne({ uvs: [0, 0] }))).map(([path]) => path), ["$input.organs[0].mesh.uvs"]);
});

test("admits an attachment inside its intervals and refuses each outside", () => {
  const attached = (divergenceDeg: number, petiole: number, insertionDeg: number): Partial<IAutoMoviePlantingDomain> => ({
    organs: [{ ...LEAF, attachment: { divergenceDeg, petiole, insertionDeg } }],
  });
  assert.deepEqual(refusals(recipe(attached(360, 0, 180))), []);
  assert.deepEqual(refusals(recipe(attached(-1, -0.1, 181))).map(([path]) => path), [
    "$input.organs[0].attachment.divergenceDeg",
    "$input.organs[0].attachment.petiole",
    "$input.organs[0].attachment.insertionDeg",
  ]);
});

test("refuses caps the untrimmed worst case exceeds, with the excess as overshoot", () => {
  // Branches 1 + 2; leaves floor(4 * 1) + 2 * floor(4 * 0.5).
  const validation: IAutoMovieConstraintValidation = validatePlantingDomain({
    domain: grown({ limbs: { stem: { ...STEM, bears: [child, { ...child, id: "b" }] } } }, { budget: { maxBranches: 2, maxOrgans: 7 } }),
  });
  assert.ok(!validation.success);
  assert.deepEqual(validation.errors.map(({ kind, path, value, overshoot }) => [kind, path, value, overshoot]), [
    ["range", "$input.budget.maxBranches", 2, 1],
    ["range", "$input.budget.maxOrgans", 7, 1],
  ]);
});

test("bounds no organs where the recipe has none", () => {
  assert.deepEqual(
    validatePlantingDomain({ domain: recipe({ organs: [], budget: { maxBranches: 2, maxOrgans: 0 } }) }),
    { success: true, value: null },
  );
});

test("admits the fern's onset just short of starving its last round and refuses exactly the leaf cap that thins the growth", () => {
  assert.ok(validatePlantingDomain({ domain: plantingRecipe({ growth: { ...plantingRecipe().growth, age: { stage: 1, onset: 0.49 } } }) }).success);
  const eight: IAutoMoviePlantingOrgan = { id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 };
  assert.ok(validatePlantingDomain({ domain: plantingRecipe({ organs: [eight], budget: { maxBranches: 64, maxOrgans: 8 } }) }).success);
  const outgrown: IAutoMoviePlantingDomain = plantingRecipe({ organs: [eight], budget: { maxBranches: 64, maxOrgans: 2 } });
  assert.ok(hasViolation(validatePlantingDomain({ domain: outgrown }), "range", "$input.budget.maxOrgans"));
  assert.equal(growPlant(outgrown).organs[0]!.places.length, 2);
});

test("refuses a fractional cap without also calling it outgrown", () => {
  const fractional: IAutoMovieConstraintValidation = validatePlantingDomain({ domain: plantingRecipe({ budget: { maxBranches: 3.5, maxOrgans: 8 } }) });
  assert.ok(!fractional.success && fractional.errors.every((item): boolean => item.kind !== "range"));
});

test("refuses an organ named as the wood or as another organ", () => {
  const many = { budget: { maxBranches: 2, maxOrgans: 18 } };
  assert.deepEqual(refusals(recipe({ ...many, organs: [LEAF, { ...LEAF, id: "fruit" }] })), []);
  assert.deepEqual(refusals(recipe({ ...many, organs: [LEAF, LEAF, { ...LEAF, id: "wood" }] })), [
    ["$input.organs[1].id", 'organ id "leaf" is taken by another part'],
    ["$input.organs[2].id", 'organ id "wood" is taken by another part'],
  ]);
});

test("refuses caps outside their own integer ranges", () => {
  assert.deepEqual(
    refusals(recipe({ organs: [], budget: { maxBranches: 0.5, maxOrgans: -1 } })),
    [
      ["$input.budget.maxBranches", "branch cap must be an integer within [1, Infinity]"],
      ["$input.budget.maxOrgans", "organ cap must be an integer within [0, Infinity]"],
    ],
  );
});
