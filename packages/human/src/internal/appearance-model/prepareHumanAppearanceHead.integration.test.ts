import {
  AutoMovieGeometryModelValidationOperations as Validation,
  AutoMovieGeometryRigPoseOperations as RigPose,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieHumanSkinInstance,
  IAutoMovieHumanSkinInstancePatch,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { AutoMovieHumanPreparedSkin } from "../../skeleton/skin/AutoMovieHumanPreparedSkin";
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import { prepareHumanBrowAppearance } from "../brow-appearance/prepareHumanBrowAppearance";
import type { IHumanLashOutcome } from "../eyelashes/IHumanLashOutcome";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import type { IHumanLashCards } from "../eyelashes/IHumanLashCards";
import { coverHumanLashes } from "../eyelashes/coverHumanLashes";
import { prepareHumanEyelashes } from "../eyelashes/prepareHumanEyelashes";
import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { prepareHumanHairCranium } from "../hair-surface/prepareHumanHairCranium";
import type { IHumanHairCover } from "../scalp-hair/IHumanHairCover";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { prepareHumanHeadHair } from "../scalp-hair/prepareHumanHeadHair";
import { HUMAN_SKIN_ARCHIVE_LIMIT } from "../skin-rig/archive/HUMAN_SKIN_ARCHIVE_LIMIT";
import { createHumanSkinInstance } from "../skin-rig/createHumanSkinInstance";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSkin } from "../test/skin-rig/prepareHumanMasterSkin";
import { prepareHumanMasterSurface } from "../test/skin-rig/prepareHumanMasterSurface";
import { useHumanTestSharedStore } from "../test/skin-rig/useHumanTestSharedStore";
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

/**
 * Full hair matrix verified on both sexes while reusing ear bounds and built
 * hairline strands (zero duplicate hairline builds).
 */
const HAIR_CASES: readonly Partial<IAutoMovieHumanScalpHair>[] = [
  {},
  { style: "short" },
  { hairline: "mShaped" },
  { hairline: "bellShaped" },
  { length: 60 },
  { style: "short", length: 60 },
  { style: "bob", length: 200 },
  { length: 100, curl: "II" },
  { length: 100, curl: "III" },
  { length: 100, curl: "IV" },
];

/** Compact image edge for public `dress` composition checks (avoids redundant 4096x4096 relief bakes). */
const DRESS_TEST_IMAGE_EDGE: number = 256;

useHumanTestSharedStore();

/** The delivered master, its archive and its live attachments through public dressing. */
describe.each([["averageWoman", HUMAN_TEST_PEOPLE.averageWoman], ["averageMan", HUMAN_TEST_PEOPLE.averageMan]] as const)("%s", (name, person) => {
  let skin: IAutoMovieHumanPreparedSkin;
  let decoded: IAutoMovieHumanPreparedSkin;
  let cranium: IHumanHairCranium;

  beforeAll((): void => {
    const told: (stage: string) => void = tellStages(`${name} setup`);
    const surface: ReturnType<typeof prepareHumanMasterSurface> = prepareHumanMasterSurface(person);
    told("surface");
    skin = prepareHumanMasterSkin(person);
    told("binding");
    const identity: string = AutoMovieHumanPreparedSkin.identity(surface);
    const bytes: Uint8Array = AutoMovieHumanPreparedSkin.encode(
      skin,
      identity,
      HUMAN_SKIN_ARCHIVE_LIMIT,
    );
    decoded = AutoMovieHumanPreparedSkin.decode(bytes, identity, bytes.length);
    told("archive");
    cranium = prepareHumanHairCranium(skin);
    told("cranium");
  }, 900_000);

  test("a face at rest wakes none of its driven shapes", (): void => {
    for (const candidate of [skin, decoded] as const) {
      const driven: IAutoMovieMeshMorphTarget[] = candidate.bodyMesh.targets!.filter(
        ({ weight }): boolean => weight !== undefined,
      );
      const leftLids: string[] = driven
        .map(({ name: targetName }): string => targetName)
        .filter((targetName): boolean => /^left(Upper|Lower)Lid_/u.test(targetName));
      const rightLids: string[] = driven
        .map(({ name: targetName }): string => targetName)
        .filter((targetName): boolean => /^right(Upper|Lower)Lid_/u.test(targetName));
      assert.ok(leftLids.length > 0 && rightLids.length > 0);
      const poser: RigPose.IRigPoser = RigPose.prepareRigPoser(candidate.model.rig!);
      const weights: readonly number[] = RigPose.prepareShapeWeights(driven, poser)(poser.rest);
      assert.deepEqual(
        driven
          .map(({ name: targetName }, i): [string, number] => [targetName, weights[i]!])
          .filter(([, weight]): boolean => weight !== 0),
        [],
      );
    }
  });

  test("wears its hair cuts outside the head and roots hairlines around the face and both ears", (): void => {
    const eyes: number = skin.restBones.find((frame) => frame.bone === "leftEye")!.worldPosition.y;
    const { positions: bodyPositions }: IAutoMovieMesh = skin.bodyMesh;
    // Measure head dimensions from the skin mesh itself, independently of generated hair roots.
    let skinCrown: number = -Infinity;
    let skinHeadFront: number = -Infinity;
    let skinHeadBack: number = Infinity;
    for (let i: number = 0; i < bodyPositions.length; i += 3) {
      const by: number = bodyPositions[i + 1]!;
      if (by < eyes) continue;
      const bx: number = bodyPositions[i]!;
      if (by > skinCrown) skinCrown = by;
      if (bx > skinHeadFront) skinHeadFront = bx;
      if (bx < skinHeadBack) skinHeadBack = bx;
    }
    const skinUpperHead: number = skinCrown - eyes;
    const skinHeadDepth: number = skinHeadFront - skinHeadBack;
    const earBounds: readonly {
      readonly side: "left" | "right";
      readonly front: number;
      readonly back: number;
      readonly top: number;
      readonly height: number;
      readonly depth: number;
      readonly signZ: number;
    }[] = (["left", "right"] as const).map((side) => {
      const owner: number = skin.owners.indexOf(`auricle.${side}`);
      const ear: AutoMovieVector3Tuple[] = [];
      for (let i: number = 0; i < skin.coordinates.length; i += 3)
        if (skin.coordinates[i] === owner)
          ear.push([bodyPositions[i]!, bodyPositions[i + 1]!, bodyPositions[i + 2]!]);
      const front: number = Math.max(...ear.map(([x]) => x));
      const back: number = Math.min(...ear.map(([x]) => x));
      const top: number = Math.max(...ear.map(([, y]) => y));
      const bottom: number = Math.min(...ear.map(([, y]) => y));
      return {
        side,
        front,
        back,
        top,
        height: top - bottom,
        depth: front - back,
        signZ: Math.sign(ear[0]![2]),
      };
    });

    for (const edit of HAIR_CASES) {
      const spec: IAutoMovieHumanScalpHair = { ...CROP, ...edit };
      const told: (stage: string) => void = tellStages(`${name} ${JSON.stringify(edit)}`);
      const hair: IHumanScalpHair = prepareHumanHeadHair(skin, spec)!;
      told("cut");
      const { count, points, positions, radii }: IHumanScalpHair["strands"] = hair.strands;
      assert.deepEqual(prepareHumanHeadHair(decoded, spec)!.strands.positions, positions);
      told("decoded cut");
      const { cards, strokes, ribbons }: IHumanHairCover = hair.create();
      told("cover");
      // Hung hair keeps its single hairs as ribbons, plus stray hairs and thin locks (matching coverHumanHair.test.ts).
      const singles: number = hair.strands.locks === undefined
        ? count
        : hair.strands.locks.singles.reduce((sum: number, one: number): number => sum + one, 0);
      assert.ok(ribbons.positions.length >= 6 * points * singles && ribbons.positions.length <= 6 * points * count);
      assert.equal(cards === null, singles === count);
      assert.equal(strokes === null, cards === null);
      const longest: number = spec.length / 1000;
      let inside: number = 0;
      let deepest: number = 0;
      // The order is shuffled, so the leading hairs cover the whole head.
      const checked: number = Math.min(count, 4000);
      for (let i: number = 0; i < checked; ++i) {
        let reach: number = 0;
        // A wave and a gathering lock lengthen a hair by a few hundredths.
        for (let k: number = 1; k < points; ++k) {
          const at: number = i * points + k;
          // A follicle may draw several short hairs, joined by links without width.
          reach = radii[at - 1] === 0 && radii[at] === 0 ? 0 : reach + Math.hypot(...difference(positions, at,
            [positions[3 * at - 3]!, positions[3 * at - 2]!, positions[3 * at - 1]!]));
          if (spec.style !== "bob")
            assert.ok(reach <= 1.05 * longest, `${name}: a hair of ${1000 * reach} mm`);
          const ray: AutoMovieVector3Tuple = difference(positions, at, cranium.centre);
          const away: number = Math.hypot(...ray);
          const skull: number | null = cranium.radius([ray[0] / away, ray[1] / away, ray[2] / away]);
          if (skull === null || away >= skull) continue;
          ++inside;
          deepest = Math.max(deepest, skull - away);
        }
      }
      assert.equal(
        inside, 0,
        `${name} ${JSON.stringify(edit)}: ${inside} of ${checked * (points - 1)} points lie inside the head, ${(1000 * deepest).toFixed(3)} mm at most.`,
      );
      told("clearance check");

      // Verify hairline ear/sideburn/nape/forehead placement directly on the built hairline cuts
      // without regenerating each hairline a second time.
      if (Object.keys(edit).length === 0 || "hairline" in edit) {
        const hairline: IAutoMovieHumanScalpHair["hairline"] = spec.hairline;
        const roots: AutoMovieVector3Tuple[] = Array.from({ length: Math.min(count, 8000) }, (_: unknown, i: number) =>
          [positions[3 * points * i]!, positions[3 * points * i + 1]!, positions[3 * points * i + 2]!]);
        for (const ear of earBounds) {
          const beside: AutoMovieVector3Tuple[] = roots.filter(([, , z]) => Math.sign(z) === ear.signZ);
          const label: string = `${name} ${hairline} ${ear.side}`;
          const sideburn: number = Math.min(...beside.filter(([x]) => x > ear.front - 0.15 * ear.depth).map(([, y]) => y));
          const behind: number = Math.min(...beside.filter(([x]) => x < ear.back).map(([, y]) => y));
          assert.ok(sideburn < ear.top - 0.16 * ear.height, `${label}: the sideburn ends ${1000 * (ear.top - sideburn)} mm under the ear's top`);
          assert.ok(behind < ear.top - 0.32 * ear.height, `${label}: the nape ends ${1000 * (ear.top - behind)} mm under the ear's top`);
        }
        const ahead: number = Math.max(...roots.map(([far]) => far));
        // Absolute adult forehead clearance on the original 15 mm central strip, plus proportional skin-based coverage.
        const forehead: number = Math.min(...roots.filter(([x, , z]) => Math.abs(z) < 0.015 && x > 0)
          .filter(([x]) => x > ahead - 0.02).map(([, y]) => y));
        assert.ok(
          forehead - eyes > 0.035 && forehead - eyes < 0.09,
          `${name} ${hairline}: ${1000 * (forehead - eyes)} mm over the eyes`,
        );
        const foreheadProportional: number = Math.min(
          ...roots.filter(([x, , z]) => Math.abs(z) < 0.08 * skinHeadDepth && x > 0)
            .filter(([x]) => x > ahead - 0.1 * skinHeadDepth).map(([, y]) => y),
        );
        assert.ok(
          foreheadProportional - eyes > 0.3 * skinUpperHead && foreheadProportional - eyes < 0.8 * skinUpperHead,
          `${name} ${hairline}: proportional ${1000 * (foreheadProportional - eyes)} mm over eyes (${1000 * skinUpperHead} mm skin upper head)`,
        );
      }
    }
  }, 300_000);

  test("shares no pattern of hair with another person unless both state one seed", (): void => {
    const roots = (revision: string, seed?: number): Float64Array => {
      const { points, positions, count }: IHumanScalpHair["strands"] =
        prepareHumanHeadHair({ ...skin, revision }, CROP, seed)!.strands;
      return Float64Array.from({ length: 3 * Math.min(count, 100) }, (_: unknown, i: number): number =>
        positions[3 * points * Math.floor(i / 3) + i % 3]!);
    };
    assert.notDeepEqual(roots("one"), roots("another"));
    assert.deepEqual(roots("one", 5), roots("another", 5));
  }, 300_000);

  test("keeps its archived brows and lashes through blink, wide, squint and wink", (): void => {
    const brows: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(skin)(BROWS);
    const copies: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(decoded)(BROWS);
    assert.deepEqual(brows.map(({ side }) => side), ["left", "right"]);
    const sets: readonly IHumanLashSet[] = lashes(skin);
    const others: readonly IHumanLashSet[] = lashes(decoded);
    const cards: readonly IHumanLashCards[] = sets.map((set) =>
      coverHumanLashes(set, skin.bodyMesh.positions));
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
      const patch: IAutoMovieHumanSkinInstancePatch = patchOf({
        eyeBlinkLeft: 0, eyeBlinkRight: 0, eyeWideLeft: 0, eyeWideRight: 0,
        eyeSquintLeft: 0, eyeSquintRight: 0, ...weights,
      });
      assert.ok(instance.patch(patch).success, label);
      assert.ok(replay.patch(patch).success, label);
      const positions: Float64Array = instance.positions();
      for (const [index, set] of sets.entries()) {
        const { side }: IHumanLashSet = set;
        const points: Float64Array = set.sample(positions).points;
        assert.deepEqual(others[index]!.sample(replay.positions()).points, points, `${label} ${side}`);
        // A left wink is the left eye's alone.
        if (side === "right" && Object.keys(weights).length === 1)
          assert.deepEqual(points, rest[index], `${label} moves the right lashes`);
        clearOfGlobe(instance, set, points, `${label} ${side}`);
        clearOfGlobe(instance, set, cards[index]!.rails.sample(positions).points, `${label} ${side} card`);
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
    assert.ok(report.success, report.success ? "" : JSON.stringify(report.errors.slice(0, 5)).slice(0, 2000));

    // Pose the parts with the skin's own evaluator, as its mouth parts are.
    const prepared: readonly IHumanBrowSet[] = prepareHumanBrowAppearance(decoded)(BROWS);
    const sets: readonly IHumanLashSet[] = lashes(decoded).map((set) =>
      coverHumanLashes(set, decoded.bodyMesh.positions).rails);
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
      assert.ok(instance.patch(patchOf({
        eyeBlinkLeft: 0, eyeBlinkRight: 0, eyeWideLeft: 0, eyeWideRight: 0,
        eyeSquintLeft: 0, eyeSquintRight: 0, browInnerUp: 0, browOuterUpLeft: 0,
        browDownLeft: 0, browDownRight: 0, ...weights,
      })).success, label);
      for (const brow of prepared) {
        const live: Float32Array = brow.cards.sample(instance.positions()).positions;
        instance.partPositions(`brow.${brow.side}`).forEach((value: number, i: number): void => {
          // A card's vertex stands on one skin vertex, so shapes add up
          // exactly. Below two metres each of at most nine single precision
          // terms rounds by 2 ** -24. Over skin that also turns with a lid, the
          // stand turns with it. Between key poses the miss must stay inside a
          // brow hair's own 0.05 mm.
          const turned: boolean = !keyed && lidded(brow.cards.sources[Math.floor(i / 3)]!);
          const bound: number = turned ? 0.00005 : 9 * 2 ** -24;
          assert.ok(Math.abs(value - live[i]!) < bound,
            `${label} ${brow.side} strip ${i}${turned ? " over a lid" : ""}: ${value - live[i]!}`);
        });
      }
      for (const set of sets) {
        const live: Float64Array = set.sample(instance.positions()).points;
        const drawn: Float64Array = instance.partPositions(`lash.${set.side}`);
        const rings: number = live.length / 3;
        assert.equal(drawn.length, live.length);
        let root: number = 0;
        let shaft: number = 0;
        for (let ring: number = 0; ring < rings; ++ring) {
          const miss: number = Math.hypot(...difference(
            live, ring, [drawn[3 * ring]!, drawn[3 * ring + 1]!, drawn[3 * ring + 2]!],
          ));
          shaft = Math.max(shaft, miss);
          if (ring % (set.segments + 1) === 0) root = Math.max(root, miss);
        }
        // Within the radius of a root a card still covers its follicles.
        const radius: number = Math.min(...set.rows.flatMap(({ roots }) => roots.map((entry) => entry.radius)));
        assert.ok(
          root <= radius,
          `${label} ${set.side}: a card misses its root by ${1e6 * root} um, a point its live pose by ${1e6 * shaft} um.`,
        );
        // Where a lid shape has full weight the whole card meets its live pose.
        if (keyed)
          assert.ok(shaft <= radius, `${label} ${set.side}: a card misses its live pose by ${1e6 * shaft} um.`);
      }
    }
    instance.dispose();
  }, 300_000);

  test("independent scalp, brow and lash builders use the selected archived skin and side", () => {
    const calls: string[] = [];
    const factories: IAutoMovieHumanPartFactories = { attachments: {
      locks: {
        region: "scalp", revision: "one",
        prepare({ skin, source, anatomical }) {
          calls.push("scalp");
          assert.equal(skin, decoded);
          return { part: anatomical({ ...source, length: 10 }) };
        },
      },
      arch: {
        region: "brow", revision: "one",
        prepare({ side, source, anatomical }) {
          calls.push("brow." + side);
          return { part: anatomical({ ...source, thickness: 1.5 }) };
        },
      },
      curve: {
        region: "lash", revision: "one",
        prepare({ side, source, anatomical }) {
          calls.push("lash." + side);
          return { part: anatomical({ ...source, length: 8 }) };
        },
      },
    } };
    const appearance: IAutoMovieHumanAppearance = {
      skin: { oiliness: 0.4, wrinkles: 0.5, seed: 3 },
      hair: CROP, lashPair: LASHES, browPair: BROWS,
      underwear: { top: "bra", bottom: "boxerBriefs", color: "#124155" },
      attachments: [
        { factory: "locks", revision: "one", region: "scalp" },
        { factory: "arch", revision: "one", region: "brow", side: "right" },
        { factory: "curve", revision: "one", region: "lash", side: "left" },
      ],
    };
    const { attachments, ...base } = appearance;
    const told: (stage: string) => void = tellStages(`${name} builders`);
    const draw = prepareHumanAppearanceModel(decoded, decoded, factories);
    const first = draw(base);
    told("base draw");
    assert.deepEqual([...calls], []);
    const changed = draw(appearance);
    told("selected draw");
    assert.deepEqual([...calls], ["scalp", "brow.right", "lash.left"]);
    const part = (result: IHumanAppearanceModel, name: string): IAutoMovieModelPart => {
      const own = result.model.parts.find(({ id }) => id === name);
      assert.ok(own);
      return own;
    };
    for (const id of ["brow.left", "lash.right"])
      assert.equal(part(changed, id), part(first, id));
    for (const id of ["brow.right", "lash.left"])
      assert.notDeepEqual(part(changed, id).geometry, part(first, id).geometry);
    const dressed = AutoMovieHumanPreparedSkin.dress(decoded, { appearance }, DRESS_TEST_IMAGE_EDGE, factories);
    told("selected dressing");
    assert.deepEqual(dressed.model.parts.slice(decoded.model.parts.length),
      changed.model.parts.slice(decoded.model.parts.length));
    const unavailable = AutoMovieHumanPreparedSkin.dress(decoded, { appearance }, DRESS_TEST_IMAGE_EDGE);
    told("dressing without builders");
    assert.deepEqual(unavailable.findings.filter(({ path }) => path.startsWith("$.appearance.attachments")).map(({ path }) => path),
      attachments!.map((_, i) => "$.appearance.attachments." + i + ".factory"));
    assert.deepEqual(unavailable.model.parts.slice(decoded.model.parts.length),
      first.model.parts.slice(decoded.model.parts.length));
  });

  test("dresses the whole person through the public entry", (): void => {
    const pigmentation: IAutoMovieHumanParameters["pigmentation"] =
      { melanin: 0.1, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "green" };
    const hair: Parameters<ReturnType<typeof prepareHumanAppearanceModel>>[0] =
      { hair: CROP, browPair: BROWS, lashPair: LASHES };
    const appearance: IAutoMovieHumanAppearance = {
      ...hair, skin: { oiliness: 0.4, wrinkles: 0.5, seed: 3 },
    } as IAutoMovieHumanAppearance;
    const dressed: AutoMovieHumanPreparedSkin.IDressedModel =
      AutoMovieHumanPreparedSkin.dress(decoded, { pigmentation, appearance }, DRESS_TEST_IMAGE_EDGE);
    const alone: IHumanAppearanceModel = prepareHumanAppearanceModel(decoded)({ ...hair, skin: appearance.skin });
    const own: number = decoded.model.parts.length;
    // Hair neither changes the coloured body nor is changed by it.
    assert.deepEqual(dressed.model.parts.slice(own), alone.model.parts.slice(own));
    assert.deepEqual(dressed.losses, alone.losses);
    const ids: string[] = dressed.model.images!.map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length);
    // One relief, and an iris of its own for each eye.
    assert.equal(ids.filter((id) => /^human\.(relief|iris)\./.test(id)).length, 3);
    const report: ReturnType<typeof Validation.validateModel> =
      Validation.validateModel({ model: dressed.model });
    assert.ok(report.success, report.success ? "" : JSON.stringify(report.errors.slice(0, 5)).slice(0, 2000));
    // A bare person keeps the prepared model itself.
    assert.equal(AutoMovieHumanPreparedSkin.dress(decoded, {}).model, decoded.model);
  }, 600_000);
});

/** Print how long each stage took since the one before, so that a stopped file still shows its work. */
function tellStages(label: string): (stage: string) => void {
  let since: number = performance.now();
  return (stage: string): void => {
    console.info(`${label}: ${stage} ${(performance.now() - since).toFixed(0)} ms`);
    since = performance.now();
  };
}

/** State the channels of the face with their shares. */
function patchOf(shares: Readonly<Record<string, number>>): IAutoMovieHumanSkinInstancePatch {
  return { values: Object.entries(shares).map(([of, value]) => ({ coordinate: { of }, value })) };
}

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
