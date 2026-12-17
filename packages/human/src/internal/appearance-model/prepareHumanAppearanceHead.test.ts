import { AutoMovieCoreModelValidation } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanBrowBinding } from "../brow-appearance/IHumanBrowBinding";
import { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import type { IHumanLashOutcome } from "../eyelashes/IHumanLashOutcome";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import { F_AVERAGE } from "../test/people/F_AVERAGE";
import { M_AVERAGE } from "../test/people/M_AVERAGE";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import { prepareHumanAppearanceModel } from "./prepareHumanAppearanceModel";

const CROP: IAutoMovieHumanScalpHair = {
  style: "crop", length: 18, curl: "I", hairline: "round", color: "brown",
};

const LASHES: IAutoMovieHumanAppearance["lashPair"] = {
  left: { color: "black", length: 10 }, right: { color: "black", length: 10 },
};

const BROWS: IAutoMovieHumanAppearance["browPair"] = {
  left: { color: "black" }, right: { color: "black" },
};

/** The delivered master of one generated person, before and after its archive. */
describe.each([["F_AVERAGE", F_AVERAGE], ["M_AVERAGE", M_AVERAGE]] as const)("%s", (name, person) => {
  let skin: IAutoMovieHumanPreparedSkin;
  let decoded: IAutoMovieHumanPreparedSkin;

  beforeAll((): void => {
    const body: ReturnType<typeof AutoMovieHumanBodyLaw.define> = AutoMovieHumanBodyLaw.define(person.params);
    assert.ok(body.success);
    const { mesh, frames, options }: ReturnType<typeof AutoMovieHumanPreparedSkin.bodyInputs> =
      AutoMovieHumanPreparedSkin.bodyInputs(body.value, "master");
    skin = AutoMovieHumanPreparedSkin.prepare(mesh, frames, options);
    const identity: string = AutoMovieHumanPreparedSkin.identity(mesh, frames, options);
    // The master archive limit of #5152.
    const bytes: Uint8Array = AutoMovieHumanPreparedSkin.encode(skin, identity, 15 * 1024 ** 2);
    decoded = AutoMovieHumanPreparedSkin.decode(bytes, identity, bytes.length);
  }, 900_000);

  test.each([
    {}, { style: "short" }, { hairline: "mShaped" }, { hairline: "bellShaped" },
    { length: 60 }, { style: "short", length: 60 }, { style: "bob", length: 200 },
    { length: 100, curl: "II" }, { length: 100, curl: "III" }, { length: 100, curl: "IV" },
  ] satisfies Partial<IAutoMovieHumanScalpHair>[])("wears %j outside the head", (edit): void => {
    const hair: IHumanScalpHair = prepareHumanHeadHair(skin, { ...CROP, ...edit })!;
    assert.equal(hair.guides, 1601);
    assert.deepEqual(
      prepareHumanHeadHair(decoded, { ...CROP, ...edit })!.create().positions,
      hair.create().positions,
    );
    const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
    const { points, starts }: IHumanScalpHair["strands"] = hair.strands;
    let inside: number = 0;
    let steps: number = 0;
    let deepest: number = 0;
    let folded: number = 0;
    for (let guide: number = 0; guide < hair.guides; ++guide)
      for (let k: number = starts[guide]! + 1; k < starts[guide + 1]!; ++k) {
        if (k > starts[guide]! + 1) {
          const last: AutoMovieVector3Tuple = difference(
            points, k - 1, [points[3 * k - 6]!, points[3 * k - 5]!, points[3 * k - 4]!]);
          const next: AutoMovieVector3Tuple = difference(
            points, k, [points[3 * k - 3]!, points[3 * k - 2]!, points[3 * k - 1]!]);
          const turn: number = (last[0] * next[0] + last[1] * next[1] + last[2] * next[2]) /
            (Math.hypot(...last) * Math.hypot(...next));
          // any-hair refuses a card whose guide turns this far at one point.
          if (turn <= 0.02) ++folded;
        }
        const ray: AutoMovieVector3Tuple = difference(points, k, cranium.centre);
        const away: number = Math.hypot(...ray);
        const skull: number | null = cranium.radius([ray[0] / away, ray[1] / away, ray[2] / away]);
        ++steps;
        if (skull === null || away >= skull - 1e-9) continue;
        ++inside;
        deepest = Math.max(deepest, skull - away);
      }
    assert.equal(
      inside, 0,
      `${name}: ${inside} of ${steps} points lie inside the head, ${(1000 * deepest).toFixed(3)} mm at most.`,
    );
    assert.equal(folded, 0, `${name}: guides fold at ${folded} of ${steps} points.`);
  }, 300_000);

  test("keeps its archived brows and lashes through blink, wide, squint and wink", (): void => {
    const brows: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(skin)(BROWS);
    const copies: readonly IHumanBrowBinding[] = prepareHumanBrowAppearance(decoded)(BROWS);
    assert.deepEqual(brows.map(({ side }) => side), ["left", "right"]);
    for (const [index, brow] of brows.entries()) {
      assert.deepEqual(copies[index]!.vertices, brow.vertices);
      assert.deepEqual(copies[index]!.coverage, brow.coverage);
    }
    const sets: readonly IHumanLashSet[] = lashes(skin);
    const others: readonly IHumanLashSet[] = lashes(decoded);
    const instance: IAutoMovieHumanSkinInstance = skin.instantiate();
    const replay: IAutoMovieHumanSkinInstance = decoded.instantiate();
    const rest: Float64Array[] = sets.map((set) => set.sample(instance.positions()).points);
    for (const weights of [
      {},
      { eyeBlinkLeft: 1, eyeBlinkRight: 1 },
      { eyeWideLeft: 1, eyeWideRight: 1 },
      { eyeSquintLeft: 1, eyeSquintRight: 1 },
      { eyeBlinkLeft: 1 },
    ] satisfies Record<string, number>[]) {
      const label: string = `${name} ${JSON.stringify(weights)}`;
      const expressionWeights: Record<string, number> = {
        eyeBlinkLeft: 0, eyeBlinkRight: 0, eyeWideLeft: 0, eyeWideRight: 0,
        eyeSquintLeft: 0, eyeSquintRight: 0, ...weights,
      };
      assert.ok(instance.patch({ expressionWeights }).success, label);
      assert.ok(replay.patch({ expressionWeights }).success, label);
      const positions: Float64Array = instance.positions();
      for (const [index, set] of sets.entries()) {
        const { side }: IHumanLashSet = set;
        const points: Float64Array = set.sample(positions).points;
        assert.deepEqual(others[index]!.sample(replay.positions()).points, points, `${label} ${side}`);
        // A left wink is the left eye's alone.
        if (side === "right" && Object.keys(weights).length === 1)
          assert.deepEqual(points, rest[index], `${label} moves the right lashes`);
        clearOfGlobe(instance, set, points, `${label} ${side}`);
        // The brow stays over the lashes of its own eye.
        const brow: IHumanBrowBinding = brows[index]!;
        assert.equal(brow.side, side);
        const roots: number = points.length / set.count;
        let highest: number = -Infinity;
        for (let i: number = 0; i < points.length; i += roots) highest = Math.max(highest, points[i + 1]!);
        let height: number = 0;
        let total: number = 0;
        for (const [row, vertex] of brow.vertices.entries()) {
          height += brow.coverage[row]! * positions[3 * vertex + 1]!;
          total += brow.coverage[row]!;
        }
        assert.ok(total > 0 && height / total > highest, `${label} ${side} brow meets the lid`);
        for (let row: number = 0; row < brow.vertices.length; ++row) {
          const growth: AutoMovieVector3Tuple = brow.direction(skin, positions, row);
          assert.ok(Math.abs(Math.hypot(...growth) - 1) < 1e-9, `${label} ${side} brow direction ${row}`);
        }
      }
    }
    instance.dispose();
    replay.dispose();
  }, 300_000);

  test("delivers hair, brows and lashes in one model that follows the live lids", (): void => {
    const appearance: Parameters<ReturnType<typeof prepareHumanAppearanceModel>>[0] =
      { hair: CROP, browPair: BROWS, lashPair: LASHES };
    const resolved: IHumanAppearanceModel = prepareHumanAppearanceModel(decoded)(appearance);
    const before: IHumanAppearanceModel = prepareHumanAppearanceModel(skin)(appearance);
    const own: number = skin.model.parts.length;
    const added: readonly IAutoMovieModelPart[] = resolved.model.parts.slice(own);
    assert.deepEqual(added.map(({ id }) => id), ["hair", "lash.left", "lash.right"]);
    assert.deepEqual(before.model.parts.slice(own), added);
    assert.deepEqual(before.losses, resolved.losses);
    assert.equal(before.model.id, resolved.model.id);
    assert.deepEqual(before.model.images, resolved.model.images);
    const report: ReturnType<typeof AutoMovieCoreModelValidation.validateModel> =
      AutoMovieCoreModelValidation.validateModel({ model: resolved.model });
    assert.ok(report.success, JSON.stringify(report).slice(0, 2000));

    // Pose the parts with the skin's own evaluator, as its mouth parts are.
    const sets: readonly IHumanLashSet[] = lashes(decoded);
    const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance({
      ...decoded,
      mouthMeshes: [...decoded.mouthMeshes, ...added.slice(1).map((part) => ({
        bone: "head" as const, name: part.id, material: part.material!, mesh: meshOf(part),
      }))],
    }, undefined);
    for (const weights of [
      {}, { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, { eyeWideLeft: 1, eyeWideRight: 1 },
      { eyeSquintLeft: 1, eyeSquintRight: 1 }, { eyeBlinkLeft: 0, eyeBlinkRight: 0.5, eyeSquintRight: 0 },
    ] satisfies Record<string, number>[]) {
      const label: string = `${name} ${JSON.stringify(weights)}`;
      assert.ok(instance.patch({ expressionWeights: {
        eyeBlinkLeft: 0, eyeBlinkRight: 0, eyeWideLeft: 0, eyeWideRight: 0,
        eyeSquintLeft: 0, eyeSquintRight: 0, ...weights,
      } }).success, label);
      for (const set of sets) {
        const live: Float64Array = set.sample(instance.positions()).points;
        const drawn: Float64Array = instance.partPositions(`lash.${set.side}`);
        const rings: number = live.length / 3;
        const corners: number = drawn.length / 3 / rings;
        let root: number = 0;
        let shaft: number = 0;
        for (let ring: number = 0; ring < rings; ++ring) {
          // The last corner repeats the first, so the ring's centre is the mean of the rest.
          const middle: AutoMovieVector3Tuple = [0, 0, 0];
          for (let corner: number = 0; corner < corners - 1; ++corner)
            for (let k: number = 0; k < 3; ++k)
              middle[k]! += drawn[3 * (ring * corners + corner) + k]! / (corners - 1);
          const miss: number = Math.hypot(...difference(live, ring, middle));
          shaft = Math.max(shaft, miss);
          if (ring % (set.segments + 1) === 0) root = Math.max(root, miss);
        }
        // Within its own root radius the drawn shaft still covers its follicle.
        const radius: number = Math.min(...set.rows.flatMap(({ roots }) => roots.map((entry) => entry.radius)));
        assert.ok(
          root <= radius,
          `${label} ${set.side}: a root misses its follicle by ${1e6 * root} um, a shaft its live pose by ${1e6 * shaft} um.`,
        );
      }
    }
    instance.dispose();
  }, 300_000);
});

function meshOf(part: IAutoMovieModelPart): IAutoMovieMesh {
  assert.equal(part.geometry.type, "mesh");
  return (part.geometry as Extract<typeof part.geometry, { type: "mesh" }>).mesh;
}

function lashes(skin: IAutoMovieHumanPreparedSkin): readonly IHumanLashSet[] {
  const outcome: IHumanLashOutcome = prepareHumanEyelashes(skin)(LASHES);
  assert.ok(outcome.success, JSON.stringify(outcome.success ? null : outcome.diagnostics));
  assert.deepEqual(outcome.value.map(({ side }) => side), ["left", "right"]);
  return outcome.value;
}

/**
 * A point farther from the globe centre than the globe reaches along its own
 * direction is outside the globe's convex hull, so the shaft cannot cross it.
 */
function clearOfGlobe(
  instance: IAutoMovieHumanSkinInstance, set: IHumanLashSet, points: Float64Array, label: string,
): void {
  const bone: "leftEye" | "rightEye" = set.side === "left" ? "leftEye" : "rightEye";
  const { x, y, z } = instance.resolvedBones().find((frame) => frame.bone === bone)!.worldPosition;
  const globe: Float64Array = instance.partPositions(
    instance.prepared.eyeMeshes.find((eye) => eye.bone === bone)!.name,
  );
  for (let i: number = 0; i < points.length / 3; ++i) {
    const ray: AutoMovieVector3Tuple = difference(points, i, [x, y, z]);
    const away: number = Math.hypot(...ray);
    let reach: number = 0;
    for (let v: number = 0; v < globe.length; v += 3)
      reach = Math.max(
        reach,
        ((globe[v]! - x) * ray[0] + (globe[v + 1]! - y) * ray[1] + (globe[v + 2]! - z) * ray[2]) / away,
      );
    assert.ok(away > reach, `${label} lash point ${i} is ${(1000 * (reach - away)).toFixed(3)} mm inside the globe`);
  }
}

function difference(points: ArrayLike<number>, index: number, origin: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [
    points[3 * index]! - origin[0], points[3 * index + 1]! - origin[1], points[3 * index + 2]! - origin[2],
  ];
}
