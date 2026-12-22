import { AutoMovieGeometryModelValidationOperations as Validation } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieHumanSkinInstance,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import type { IHumanLashOutcome } from "../eyelashes/IHumanLashOutcome";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { allotHumanHairCards } from "../scalp-hair/allotHumanHairCards";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import { F_AVERAGE } from "../test/people/F_AVERAGE";
import { M_AVERAGE } from "../test/people/M_AVERAGE";
import { prepareHumanMasterSurface } from "../test/skin-rig/prepareHumanMasterSurface";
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

/** Lid controls at which every moved lid shape is at rest or at full weight. */
const KEYED: readonly Record<string, number>[] = [
  {}, { eyeBlinkLeft: 1, eyeBlinkRight: 1 }, { eyeWideLeft: 1, eyeWideRight: 1 },
  { eyeSquintLeft: 1, eyeSquintRight: 1 }, { eyeBlinkRight: 0.5 },
  { eyeBlinkLeft: 1, eyeBlinkRight: 1, eyeSquintLeft: 1, eyeSquintRight: 1 },
];

/** The delivered master of one generated person, before and after its archive. */
describe.each([["F_AVERAGE", F_AVERAGE], ["M_AVERAGE", M_AVERAGE]] as const)("%s", (name, person) => {
  let skin: IAutoMovieHumanPreparedSkin;
  let decoded: IAutoMovieHumanPreparedSkin;

  beforeAll((): void => {
    const { mesh, frames, options }: ReturnType<typeof prepareHumanMasterSurface> =
      prepareHumanMasterSurface(person);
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
    const cards: ReturnType<typeof allotHumanHairCards> = allotHumanHairCards({ ...CROP, ...edit });
    assert.equal(hair.guides, cards.count + cards.base.count);
    assert.deepEqual(
      prepareHumanHeadHair(decoded, { ...CROP, ...edit })!.create().positions,
      hair.create().positions,
    );
    const cranium: IHumanHairCranium = prepareHumanHairCranium(skin);
    const { points, starts }: IHumanScalpHair["strands"] = hair.strands;
    let inside: number = 0;
    let crossings: number = 0;
    let steps: number = 0;
    let deepest: number = 0;
    const folded: string[] = [];
    for (let guide: number = 0; guide < hair.guides; ++guide)
      for (let k: number = starts[guide]! + 1; k < starts[guide + 1]!; ++k) {
        if (cranium.obstruct(
          [points[3 * k - 3]!, points[3 * k - 2]!, points[3 * k - 1]!],
          [points[3 * k]!, points[3 * k + 1]!, points[3 * k + 2]!],
        ) !== null) ++crossings;
        if (k > starts[guide]! + 1) {
          const last: AutoMovieVector3Tuple = difference(
            points, k - 1, [points[3 * k - 6]!, points[3 * k - 5]!, points[3 * k - 4]!]);
          const next: AutoMovieVector3Tuple = difference(
            points, k, [points[3 * k - 3]!, points[3 * k - 2]!, points[3 * k - 1]!]);
          const turn: number = (last[0] * next[0] + last[1] * next[1] + last[2] * next[2]) /
            (Math.hypot(...last) * Math.hypot(...next));
          // any-hair refuses a card whose guide turns this far at one point.
          if (turn <= 0.02)
            folded.push(`guide ${guide} step ${k - starts[guide]!} of ${starts[guide + 1]! - starts[guide]! - 1} at ` +
              `${difference(points, k - 1, cranium.centre).map((value) => (1000 * value).toFixed(1))} mm, ` +
              `steps of ${(1000 * Math.hypot(...last)).toFixed(2)} and ${(1000 * Math.hypot(...next)).toFixed(2)} mm`);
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
    assert.equal(crossings, 0, `${name}: ${crossings} of ${steps} segments enter the skin.`);
    // A wide curl can catch on an ear. Elsewhere on the head no guide folds.
    const caught: Set<string> = new Set(folded.map((text) => text.split(" step")[0]!));
    assert.ok(caught.size <= 0.01 * hair.guides, `${name}: ${caught.size} guides fold: ${folded.join("; ")}.`);
    if (!("curl" in edit))
      assert.equal(caught.size, 0, folded.join("; "));
    assert.equal(
      hair.create().positions.length / 6,
      points.length / 3 - [...caught].reduce((sum, text) => {
        const guide: number = Number(text.slice("guide ".length));
        return sum + starts[guide + 1]! - starts[guide]!;
      }, 0),
      `${name}: every guide but a folded one carries a card`,
    );
  }, 300_000);

  test.each(["round", "mShaped", "bellShaped"] as const)("roots a %s line around the face and both ears", (hairline): void => {
    const { points, starts }: IHumanScalpHair["strands"] = prepareHumanHeadHair(skin, { ...CROP, hairline })!.strands;
    const roots: AutoMovieVector3Tuple[] = Array.from(starts.slice(0, -1), (at) =>
      [points[3 * at]!, points[3 * at + 1]!, points[3 * at + 2]!]);
    const eyes: number = skin.restBones.find((frame) => frame.bone === "leftEye")!.worldPosition.y;
    const { positions }: IAutoMovieMesh = viewPreparedMesh(skin.bodyMesh);
    for (const side of ["left", "right"] as const) {
      const owner: number = skin.owners.indexOf(`auricle.${side}`);
      const ear: AutoMovieVector3Tuple[] = [];
      for (let i: number = 0; i < skin.coordinates.length; i += 3)
        if (skin.coordinates[i] === owner)
          ear.push([positions[i]!, positions[i + 1]!, positions[i + 2]!]);
      const [front, back, top]: number[] = [
        Math.max(...ear.map(([x]) => x)), Math.min(...ear.map(([x]) => x)), Math.max(...ear.map(([, y]) => y)),
      ];
      const beside: AutoMovieVector3Tuple[] = roots.filter(([, , z]) => Math.sign(z) === Math.sign(ear[0]![2]));
      // A sideburn falls before the ear, and the line falls again behind it.
      const label: string = `${name} ${hairline} ${side}`;
      const sideburn: number = Math.min(...beside.filter(([x]) => x > front! - 0.005).map(([, y]) => y));
      const behind: number = Math.min(...beside.filter(([x]) => x < back!).map(([, y]) => y));
      assert.ok(sideburn < top! - 0.01, `${label}: the sideburn ends ${1000 * (top! - sideburn)} mm under the ear's top`);
      assert.ok(behind < top! - 0.02, `${label}: the nape ends ${1000 * (top! - behind)} mm under the ear's top`);
    }
    // The forehead stays bare well over the brows.
    const forehead: number = Math.min(...roots.filter(([x, , z]) => Math.abs(z) < 0.015 && x > 0)
      .filter(([x]) => x > Math.max(...roots.map(([far]) => far)) - 0.02).map(([, y]) => y));
    assert.ok(forehead - eyes > 0.035 && forehead - eyes < 0.09, `${name} ${hairline}: ${1000 * (forehead - eyes)} mm over the eyes`);
  }, 300_000);

  test("keeps its archived brows and lashes through blink, wide, squint and wink", (): void => {
    const brows: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(skin)(BROWS);
    const copies: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(decoded)(BROWS);
    assert.deepEqual(brows.map(({ side }) => side), ["left", "right"]);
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
        const brow: IHumanBrowSet = brows[index]!;
        assert.equal(brow.side, side);
        const strips: Float32Array = brow.sample(positions).positions;
        assert.deepEqual(copies[index]!.sample(replay.positions()).positions, strips, `${label} ${side} brow`);
        const roots: number = points.length / set.count;
        let highest: number = -Infinity;
        for (let i: number = 0; i < points.length; i += roots) highest = Math.max(highest, points[i + 1]!);
        let height: number = 0;
        for (let i: number = 1; i < strips.length; i += 3) height += strips[i]! / brow.count;
        assert.ok(height > highest, `${label} ${side} brow meets the lid`);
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
    assert.deepEqual(added.map(({ id }) => id), ["hair", "brow.left", "brow.right", "lash.left", "lash.right"]);
    assert.deepEqual(before.model.parts.slice(own), added);
    assert.deepEqual(before.losses, resolved.losses);
    assert.equal(before.model.id, resolved.model.id);
    assert.deepEqual(before.model.images, resolved.model.images);
    const report: ReturnType<typeof Validation.validateModel> =
      Validation.validateModel({ model: resolved.model });
    assert.ok(report.success, JSON.stringify(report).slice(0, 2000));

    // Pose the parts with the skin's own evaluator, as its mouth parts are.
    const prepared: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(decoded)(BROWS);
    const sets: readonly IHumanLashSet[] = lashes(decoded);
    const instance: IAutoMovieHumanSkinInstance = createHumanSkinInstance({
      ...decoded,
      mouthMeshes: [...decoded.mouthMeshes, ...added.slice(1).map((part) => ({
        bone: "head" as const, name: part.id, material: part.material!, mesh: meshOf(part),
      }))],
    }, undefined);
    const { influences = 4, joints, boneIndices, weights: shares } = decoded.bodyMesh.skin!;
    function lidded(vertex: number): boolean {
      return Array.from({ length: influences }, (_: unknown, k: number): number => influences * vertex + k)
        .some((slot) => shares[slot]! > 0 && /Lid$/u.test(joints[boneIndices[slot]!]!));
    }
    for (const weights of [
      ...KEYED, { eyeBlinkLeft: 0.6, eyeBlinkRight: 0.1 }, { browInnerUp: 0.6, browOuterUpLeft: 1 }, { browDownLeft: 0.7, browDownRight: 1 },
    ] satisfies Record<string, number>[]) {
      const label: string = `${name} ${JSON.stringify(weights)}`;
      const keyed: boolean = KEYED.some((entry) => JSON.stringify(entry) === JSON.stringify(weights));
      assert.ok(instance.patch({ expressionWeights: {
        eyeBlinkLeft: 0, eyeBlinkRight: 0, eyeWideLeft: 0, eyeWideRight: 0,
        eyeSquintLeft: 0, eyeSquintRight: 0, browInnerUp: 0, browOuterUpLeft: 0,
        browDownLeft: 0, browDownRight: 0, ...weights,
      } }).success, label);
      for (const brow of prepared) {
        const live: Float32Array = brow.sample(instance.positions()).positions;
        instance.partPositions(`brow.${brow.side}`).forEach((value: number, i: number): void => {
          // A strip vertex is a fixed mean of skin points, so shapes add up
          // exactly. Below two metres each of at most nine single precision
          // terms rounds by 2 ** -24. Over skin that also turns with a lid, the
          // mean of the turned points is not the turned mean. Between key poses
          // the miss must stay inside the 0.05 mm a strip keeps off the skin.
          const first: number = 3 * Math.floor(i / 3);
          const turned: boolean = !keyed && [0, 1, 2].some((k) => lidded(brow.corners[first + k]!));
          const bound: number = turned ? 0.00005 : 9 * 2 ** -24;
          assert.ok(Math.abs(value - live[i]!) < bound,
            `${label} ${brow.side} strip ${i}${turned ? " over a lid" : ""}: ${value - live[i]!}`);
        });
      }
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
        // Where a lid shape has full weight the whole shaft meets its live pose.
        if (keyed)
          assert.ok(shaft <= radius, `${label} ${set.side}: a shaft misses its live pose by ${1e6 * shaft} um.`);
      }
    }
    instance.dispose();
  }, 300_000);

  test("dresses the whole person through the public entry", (): void => {
    const pigmentation: IAutoMovieHumanParameters["pigmentation"] =
      { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" };
    const hair: Parameters<ReturnType<typeof prepareHumanAppearanceModel>>[0] =
      { hair: CROP, browPair: BROWS, lashPair: LASHES };
    const appearance: IAutoMovieHumanAppearance = {
      ...hair, skin: { oiliness: 0.4, wrinkles: 0.5, seed: 3 },
    } as IAutoMovieHumanAppearance;
    const dressed: AutoMovieHumanPreparedSkin.IDressedModel =
      AutoMovieHumanPreparedSkin.dress(decoded, { pigmentation, appearance });
    const alone: IHumanAppearanceModel = prepareHumanAppearanceModel(decoded)({ ...hair, skin: appearance.skin });
    const own: number = decoded.model.parts.length;
    // Hair neither changes the coloured body nor is changed by it.
    assert.deepEqual(dressed.model.parts.slice(own), alone.model.parts.slice(own));
    assert.deepEqual(dressed.losses, alone.losses);
    const ids: string[] = dressed.model.images!.map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(ids.filter((id) => /^human\.(relief|iris)\./.test(id)).length, 2);
    for (const { id } of alone.model.images!) assert.ok(ids.includes(id), id);
    const report: ReturnType<typeof Validation.validateModel> =
      Validation.validateModel({ model: dressed.model });
    assert.ok(report.success, JSON.stringify(report).slice(0, 2000));
    // A bare person keeps the prepared model itself.
    assert.equal(AutoMovieHumanPreparedSkin.dress(decoded, {}).model, decoded.model);
  }, 600_000);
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
