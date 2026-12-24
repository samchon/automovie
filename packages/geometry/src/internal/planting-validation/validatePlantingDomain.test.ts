import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlantingChild,
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingOrgan,
  IAutoMovieConstraintValidation,
} from "@automovie/interface";

import { growPlanting } from "../planting-growth/growPlanting";
import { hasViolation } from "../test/archetypes/hasViolation";
import { plantingRecipe } from "../test/render/plantingRecipe";
import { validatePlantingDomain } from "./validatePlantingDomain";

const child: IAutoMoviePlantingChild = {
  id: "a",
  direction: { x: 1, y: 1, z: 0 },
  offset: 1,
};

const LEAF: IAutoMoviePlantingOrgan = {
  id: "leaf",
  density: 4,
  minLevel: 0,
  size: { x: 0.1, y: 0.2, z: 0.01 },
  scaleJitter: 0,
  rollJitter: 0,
};

/** Two levels of one child, four leaves a metre on every level. */
function recipe(partial: Partial<IAutoMoviePlantingDomain> = {}): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "shrub",
    units: "meter",
    seed: 3,
    structure: {
      levels: 2,
      axis: { x: 0, y: 1, z: 0 },
      length: 1,
      radius: 0.05,
      lengthRatio: 0.5,
      radiusRatio: 0.5,
      children: [child],
      directionJitter: 0,
      lengthJitter: 0,
      gravitropism: 0,
    },
    growth: { stage: 1, onset: 0.25 },
    pruning: { kind: "none" },
    organs: [LEAF],
    budget: { maxBranches: 2, maxOrgans: 6 },
    ...partial,
  };
}

function structure(
  partial: Partial<IAutoMoviePlantingDomain["structure"]>,
): Partial<IAutoMoviePlantingDomain> {
  return { structure: { ...recipe().structure, ...partial } };
}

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

test("refuses a fractional seed and an out-of-range level count", () => {
  // Thirteen and a half levels also stretch the 0.25 onset over 0.25 * 12.5.
  assert.deepEqual(refusals(recipe({ seed: 1.5, ...structure({ levels: 13.5 }), budget: { maxBranches: 20, maxOrgans: 6 } })), [
    ["$input.seed", "planting seed must be a safe integer"],
    ["$input.structure.levels", "branching levels must be an integer within [1, Infinity]"],
    [
      "$input.growth.onset",
      "onset * (levels - 1) must stay below 1, or the deepest level could never emerge, but it is 3.125",
    ],
  ]);
});

test("refuses a zero trunk axis and each scalar outside its interval", () => {
  assert.deepEqual(
    refusals(
      recipe(
        structure({
          axis: { x: 0, y: 0, z: 0 },
          length: 0,
          radius: -1,
          lengthRatio: 1.5,
          radiusRatio: 0,
          directionJitter: 2,
          lengthJitter: -0.5,
          gravitropism: -2,
        }),
      ),
    ),
    [
      ["$input.structure.axis", "trunk axis must be a non-zero vector"],
      ["$input.structure.length", "trunk length must be within (0, Infinity]"],
      ["$input.structure.radius", "trunk radius must be within (0, Infinity]"],
      ["$input.structure.lengthRatio", "length ratio must be within (0, 1]"],
      ["$input.structure.radiusRatio", "radius ratio must be within (0, 1]"],
      ["$input.structure.directionJitter", "direction jitter must be within [0, 1]"],
      ["$input.structure.lengthJitter", "length jitter must be within [0, 1]"],
      ["$input.structure.gravitropism", "gravitropism must be within [-1, 1]"],
    ],
  );
});

test("refuses a law without children", () => {
  assert.deepEqual(validatePlantingDomain({ domain: recipe(structure({ children: [] })) }), {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: "type",
        path: "$input.structure.children",
        expected:
          "a branching law must declare at least one child, or the recursion has nothing to do",
        reason: "a branching law must declare at least one child, or the recursion has nothing to do",
        fix: "Use a value for $input.structure.children that meets the requirement (a branching law must declare at least one child, or the recursion has nothing to do)",
        value: 0,
        severity: "error",
      },
    ],
  });
});

test("bounds sixty leaflets and thirteen levels by the recipe's own caps only", () => {
  const children: IAutoMoviePlantingChild[] = Array.from(
    { length: 60 },
    (_, index: number): IAutoMoviePlantingChild => ({ ...child, id: `c${index}` }),
  );
  const fern = (maxBranches: number): IAutoMoviePlantingDomain =>
    recipe({ ...structure({ children }), organs: [], budget: { maxBranches, maxOrgans: 0 } });
  assert.deepEqual(refusals(fern(61)), []);
  assert.deepEqual(refusals(fern(60)), [
    ["$input.budget.maxBranches", "the declared branching law grows 61 segments unpruned, which its own cap of 60 cuts off"],
  ]);
  // 60^4 + 60^3 + 60^2 + 60 + 1 branches of 512 bytes pass 4 GiB.
  assert.deepEqual(
    refusals(recipe({ ...structure({ children, levels: 5 }), growth: { stage: 1, onset: 0 }, organs: [], budget: { maxBranches: 20_000_000, maxOrgans: 0 } })),
    [["$input.structure", "13179661 segments and 0 organs take 6747986432 bytes, but a program holds 4294967296"]],
  );
  const deep = (maxBranches: number): IAutoMoviePlantingDomain =>
    recipe({ ...structure({ levels: 13 }), growth: { stage: 1, onset: 0 }, organs: [], budget: { maxBranches, maxOrgans: 0 } });
  assert.deepEqual(refusals(deep(13)), []);
  assert.deepEqual(refusals(deep(12)), [
    ["$input.budget.maxBranches", "13 levels grow at least as many segments, which the recipe's own cap of 12 cuts off"],
  ]);
});

test("refuses a duplicated child, a zero child direction and an offset above one", () => {
  assert.deepEqual(
    refusals(
      recipe({
        ...structure({
          levels: 1,
          children: [child, { id: "a", direction: { x: 0, y: 0, z: 0 }, offset: 1.5 }],
        }),
        organs: [],
      }),
    ),
    [
      ["$input.structure.children[1].id", 'child id "a" is duplicated'],
      ["$input.structure.children[1].direction", "child direction must be a non-zero vector"],
      ["$input.structure.children[1].offset", "child offset must be within [0, 1]"],
    ],
  );
});

test("refuses an onset that would keep the deepest level from emerging", () => {
  // onset * (levels - 1) = 0.5 * 2 reaches 1 exactly.
  const validation: IAutoMovieConstraintValidation = validatePlantingDomain({
    domain: recipe({
      ...structure({ levels: 3 }),
      growth: { stage: 1, onset: 0.5 },
      organs: [],
      budget: { maxBranches: 3, maxOrgans: 0 },
    }),
  });
  assert.deepEqual(validation, {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: "range",
        path: "$input.growth.onset",
        expected:
          "onset * (levels - 1) must stay below 1, or the deepest level could never emerge, but it is 1",
        reason: "onset * (levels - 1) must stay below 1, or the deepest level could never emerge, but it is 1",
        fix: "Use a value for $input.growth.onset that meets the requirement (onset * (levels - 1) must stay below 1, or the deepest level could never emerge, but it is 1)",
        value: 0.5,
        overshoot: 0,
        severity: "error",
      },
    ],
  });
  assert.deepEqual(
    refusals(recipe({ growth: { stage: 1.5, onset: -0.5 } })),
    [
      ["$input.growth.stage", "growth stage must be within [0, 1]"],
      ["$input.growth.onset", "growth onset must be within [0, 1]"],
    ],
  );
});

test("refuses a box whose max does not exceed its min on each axis", () => {
  assert.deepEqual(
    refusals(
      recipe({
        pruning: { kind: "box", min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 1, z: -1 } },
      }),
    ),
    [
      ["$input.pruning.max.x", "pruning box max x must be strictly above its min (0)"],
      ["$input.pruning.max.z", "pruning box max z must be strictly above its min (0)"],
    ],
  );
});

test("refuses a sphere without a positive radius", () => {
  assert.deepEqual(
    refusals(recipe({ pruning: { kind: "sphere", center: { x: 0, y: 1, z: 0 }, radius: 0 } })),
    [["$input.pruning.radius", "pruning radius must be within (0, Infinity]"]],
  );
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

test("admits a fork ratio and an attachment inside their intervals and refuses each outside", () => {
  const attached = (divergenceDeg: number, petiole: number, insertionDeg: number): Partial<IAutoMoviePlantingDomain> => ({
    organs: [{ ...LEAF, attachment: { divergenceDeg, petiole, insertionDeg } }],
  });
  assert.deepEqual(refusals(recipe({ ...structure({ forkRadiusRatio: 1 }), ...attached(360, 0, 180) })), []);
  assert.deepEqual(refusals(recipe({ ...structure({ forkRadiusRatio: 0 }), ...attached(-1, -0.1, 181) })).map(([path]) => path), [
    "$input.structure.forkRadiusRatio",
    "$input.organs[0].attachment.divergenceDeg",
    "$input.organs[0].attachment.petiole",
    "$input.organs[0].attachment.insertionDeg",
  ]);
});

test("refuses caps the unpruned worst case exceeds, with the excess as overshoot", () => {
  // Branches 1 + 2; leaves floor(4 * 1) + 2 * floor(4 * 0.5).
  const validation: IAutoMovieConstraintValidation = validatePlantingDomain({
    domain: recipe({ ...structure({ children: [child, { ...child, id: "b" }] }), budget: { maxBranches: 2, maxOrgans: 7 } }),
  });
  assert.deepEqual(validation, {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: "range",
        path: "$input.budget.maxBranches",
        expected:
          "the declared branching law grows 3 segments unpruned, which its own cap of 2 cuts off",
        reason: "the declared branching law grows 3 segments unpruned, which its own cap of 2 cuts off",
        fix: "Use a value for $input.budget.maxBranches that meets the requirement (the declared branching law grows 3 segments unpruned, which its own cap of 2 cuts off)",
        value: 2,
        overshoot: 1,
        severity: "error",
      },
      {
        domain: "constraint",
        kind: "range",
        path: "$input.budget.maxOrgans",
        expected:
          "the declared organs number 8 on an unpruned structure, which its own cap of 7 cuts off",
        reason: "the declared organs number 8 on an unpruned structure, which its own cap of 7 cuts off",
        fix: "Use a value for $input.budget.maxOrgans that meets the requirement (the declared organs number 8 on an unpruned structure, which its own cap of 7 cuts off)",
        value: 7,
        overshoot: 1,
        severity: "error",
      },
    ],
  });
});

test("counts no worst case for an out-of-range depth or without organs", () => {
  assert.deepEqual(refusals(recipe({ ...structure({ levels: 0 }), budget: { maxBranches: 1, maxOrgans: 0 } })), [
    ["$input.structure.levels", "branching levels must be an integer within [1, Infinity]"],
  ]);
  assert.deepEqual(
    validatePlantingDomain({ domain: recipe({ organs: [], budget: { maxBranches: 2, maxOrgans: 0 } }) }),
    { success: true, value: null },
  );
});

test("admits the fern's onset just short of starving its deepest level and refuses exactly the leaf cap that thins the growth", () => {
  assert.ok(validatePlantingDomain({ domain: plantingRecipe({ growth: { stage: 1, onset: 0.49 } }) }).success);
  const eight: IAutoMoviePlantingOrgan = { id: "leaf", density: 4, minLevel: 1, size: { x: 0.05, y: 0.1, z: 0.05 }, scaleJitter: 0, rollJitter: 0 };
  assert.ok(validatePlantingDomain({ domain: plantingRecipe({ organs: [eight], budget: { maxBranches: 64, maxOrgans: 8 } }) }).success);
  const outgrown: IAutoMoviePlantingDomain = plantingRecipe({ organs: [eight], budget: { maxBranches: 64, maxOrgans: 2 } });
  assert.ok(hasViolation(validatePlantingDomain({ domain: outgrown }), "range", "$input.budget.maxOrgans"));
  assert.equal(growPlanting(outgrown).organs[0]!.places.length, 2);
});

test("refuses an absurd depth without walking it, and a fractional cap without also calling it outgrown", () => {
  assert.equal(validatePlantingDomain({ domain: plantingRecipe({ ...structure({ levels: Number.MAX_SAFE_INTEGER }), budget: { maxBranches: 1, maxOrgans: 0 } }) }).success, false);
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
