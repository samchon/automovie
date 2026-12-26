import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters, AutoMovieHumanPreparedSkin } from "../../index";
import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { HUMAN_TEST_APPEARANCE as APPEARANCE } from "../test/appearance/HUMAN_TEST_APPEARANCE";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import { prepareHumanAppearanceModel } from "./prepareHumanAppearanceModel";

test("each appearance reader fits the scalp once across changed cuts and stale reads", (): void => {
  const source: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanTubeConstruction(1, { contact: false }),
  );
  let revision: string = source.revision;
  let equators: number = 0;
  // Only fitting the cranium reads the eye plane. Styling, shading and
  // switching between cuts on that skin all use the same geometry.
  const skin: IAutoMovieHumanPreparedSkin = {
    ...source,
    get revision(): string { return revision; },
    restBones: source.restBones.map((bone: IAutoMovieResolvedBone): IAutoMovieResolvedBone =>
      bone.bone !== "leftEye" ? bone : {
        ...bone,
        worldPosition: {
          ...bone.worldPosition,
          get y(): number {
            ++equators;
            return bone.worldPosition.y;
          },
        },
      }),
  };
  const draw: ReturnType<typeof prepareHumanAppearanceModel> = prepareHumanAppearanceModel(skin);
  const crop: IAutoMovieHumanScalpHair = { ...APPEARANCE.hair, density: 10 };
  const short: IAutoMovieHumanScalpHair = { ...crop, length: 10 };
  const work: number[] = [];
  assert.equal(draw({}).model, skin.model);
  assert.equal(draw({ hair: { ...crop, length: 0 } }).model, skin.model);
  work.push(equators);
  const original: IHumanAppearanceModel = draw({ hair: crop });
  assert.ok(original.model.parts.length > skin.model.parts.length);
  work.push(equators);
  assert.deepEqual(draw({ hair: { ...crop } }), original);
  work.push(equators);
  const changed: IHumanAppearanceModel = draw({ hair: short });
  assert.notDeepEqual(changed.model.parts.at(-1), original.model.parts.at(-1));
  work.push(equators);
  revision += "-changed";
  assert.throws(() => draw({ hair: crop }), /stale appearance skin/iu);
  revision = source.revision;
  assert.deepEqual(draw({ hair: crop }), original);
  work.push(equators);
  const independent: ReturnType<typeof prepareHumanAppearanceModel> = prepareHumanAppearanceModel(skin);
  assert.deepEqual(independent({ hair: short }), changed);
  work.push(equators);
  assert.deepEqual(work, [0, 1, 1, 1, 1, 2]);
});

test("attachment builders keep equal revisions on distinct heads separate", (): void => {
  const a: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanTubeConstruction(0.92, { contact: false }),
  );
  const b: IAutoMovieHumanPreparedSkin = AutoMovieHumanPreparedSkin.prepare(
    createHumanTubeConstruction(1.04, { contact: false }),
  );
  assert.equal(a.revision, b.revision);
  assert.notDeepEqual(a.bodyMesh.positions, b.bodyMesh.positions);
  let current: IAutoMovieMesh = b.bodyMesh;
  let fits: number = 0;
  const other: IAutoMovieHumanPreparedSkin = {
    ...b,
    get bodyMesh(): IAutoMovieMesh { return current; },
    restBones: b.restBones.map((bone: IAutoMovieResolvedBone): IAutoMovieResolvedBone =>
      bone.bone !== "leftEye" ? bone : {
        ...bone,
        worldPosition: {
          ...bone.worldPosition,
          get y(): number {
            ++fits;
            return bone.worldPosition.y;
          },
        },
      }),
  };
  const drafts: IHumanScalpHair[] = [];
  const builders: IAutoMovieHumanPartFactories = { attachments: {
    omit: { region: "scalp", revision: "one", prepare: () => ({ part: null }) },
    built: {
      region: "scalp", revision: "one",
      prepare({ anatomical }) {
        const part: IHumanScalpHair | null = anatomical();
        assert.ok(part);
        drafts.push(part);
        return { part };
      },
    },
    supplied: { region: "scalp", revision: "one", prepare: () => ({ part: drafts[0]! }) },
  } };
  const selection = (factory: string): Parameters<ReturnType<typeof prepareHumanAppearanceModel>>[0] => ({
    hair: { ...APPEARANCE.hair, length: 10, density: 10 },
    attachments: [{ region: "scalp", factory, revision: "one" }],
  });
  const first: ReturnType<typeof prepareHumanAppearanceModel> = prepareHumanAppearanceModel(a, a, builders);
  const second: ReturnType<typeof prepareHumanAppearanceModel> = prepareHumanAppearanceModel(other, other, builders);
  assert.equal(second(selection("omit")).model, b.model);
  assert.equal(fits, 0);
  const drawn: IHumanAppearanceModel = first(selection("built"));
  assert.equal(drafts[0]!.generation, a.bodyMesh);
  const supplied: IHumanAppearanceModel = first(selection("supplied"));
  assert.deepEqual(supplied.model.parts, drawn.model.parts);
  assert.deepEqual(supplied.findings, drawn.findings);
  current = a.bodyMesh;
  assert.throws(() => second(selection("supplied")), /stale appearance skin/iu);
  current = b.bodyMesh;
  const fallback: IHumanAppearanceModel = second(selection("supplied"));
  assert.ok(fallback.findings.some(({ path, reason }) => path === "hair" && reason.includes("another skin")));
  const own: IHumanAppearanceModel = second(selection("built"));
  assert.equal(drafts[1]!.generation, b.bodyMesh);
  assert.notDeepEqual(drafts[1]!.strands.positions, drafts[0]!.strands.positions);
  assert.deepEqual(fallback.model.parts, own.model.parts);
  assert.equal(fits, 1);
});

test.each(["smallWoman", "largeMan"] as const)("hair attachment selections survive replay without rebuilding the body on %s", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const brow = { factory: "arch", revision: "one", region: "brow", side: "right" } as const;
  const scalp = { factory: "locks", revision: "one", region: "scalp" } as const;
  const lash = { factory: "curve", revision: "one", region: "lash", side: "left" } as const;
  const appearance = { ...APPEARANCE, attachments: [scalp, brow, lash] };
  const prepare = (): never => assert.fail("A parameter or bind read must not prepare hair.");
  const factories = { ears: {}, attachments: {
    arch: { region: "brow", revision: "one", prepare },
    locks: { region: "scalp", revision: "one", prepare },
    curve: { region: "lash", revision: "one", prepare },
  } } as const;
  const entered = AutoMovieHumanParameters.admit({ ...params, appearance }, factories);
  if (!entered.success) assert.fail(JSON.stringify(entered.errors));
  assert.deepEqual(entered.value.parameters.appearance, appearance);
  const replay = AutoMovieHumanParameters.restore(entered.value.identity, factories);
  assert.deepEqual(replay.value, entered.value);
  const bad = AutoMovieHumanParameters.decode(JSON.stringify({
    ...params, appearance: { ...appearance, attachments: [
      scalp, { ...brow, revision: "unknown" }, lash, { ...brow, factory: "constructor" },
      { ...scalp, side: "left" }, lash,
    ] },
  }), "auto", factories);
  assert.ok(!bad.success && bad.value);
  assert.deepEqual(bad.errors.map((issue) => issue.path),
    ["1.revision", "3.factory", "4.side", "5"].map((key) => "$.appearance.attachments." + key));
  assert.deepEqual(bad.value.parameters.appearance, { ...APPEARANCE, attachments: [scalp, lash] });
  const absent = AutoMovieHumanParameters.restore(entered.value.identity);
  assert.ok(!absent.success);
  const compiler = new AutoMovieCompiler({ modelFactories: { human: factories } });
  try {
    const prepareBody = (parameters: typeof params) => compiler.model.product({
      type: "skin", id: "drawing", detail: "draw",
      human: { type: "human", id: "person", parameters },
    }, { type: "skinPreparation" });
    const selected = prepareBody({ ...params, appearance });
    assert.ok(selected.success);
    assert.deepEqual(selected, prepareBody({ ...params, appearance: APPEARANCE }));
  } finally {
    compiler.close();
  }
});

test.each([["female", 1540], ["male", 1860]] as const)(
  "a selected lash stays on the projected %s eye through survey replay", (sex, stature) => {
    const { parameters } = AutoMovieHumanParameters.fromRecord({ sex, measures: { stature } });
    const prior = { type: "mass", ageYears: 34, massKg: 68 } as const;
    const appearance = { ...APPEARANCE, attachments: [
      { region: "lash", side: "left", factory: "curve", revision: "one" },
    ] } as const;
    const factories = { attachments: { curve: {
      region: "lash", revision: "one",
      prepare: (): never => assert.fail("A measurement cannot build the lashes."),
    } } } as const;
    const design = { targets: [{ name: "eyeOpening", side: "left", mm: 12 }] } as const;
    const author = { ...parameters, appearance, design };
    const plain = AutoMovieHumanParameters.resolve({ ...parameters, appearance }, prior, factories);
    const projected = AutoMovieHumanParameters.resolve(author, prior, factories);
    if (!plain.success) assert.fail(JSON.stringify(plain.errors));
    if (!projected.success) assert.fail(JSON.stringify(projected.errors));
    assert.deepEqual(plain.value.parameters.appearance, appearance);
    assert.deepEqual(projected.value.estimate, plain.value.estimate);
    const { author: saved, estimate } = projected.value;
    assert.deepEqual(saved.parameters.appearance, appearance);
    const missing = AutoMovieHumanParameters.replay(saved.identity, estimate.identity);
    assert.ok(!missing.success);
    assert.deepEqual(missing.errors.map(({ path }) => path), ["$.parameters.appearance.attachments.0.factory"]);
    const replay = AutoMovieHumanParameters.replay(saved.identity, estimate.identity, factories);
    if (!replay.success) assert.fail(JSON.stringify(replay.errors));
    for (const value of [projected.value, replay.value]) {
      assert.equal(value.parameters.head.face.eyePair.left.palpebralFissureHeight, 12);
      assert.deepEqual(value.parameters.appearance, appearance);
    }
    assert.deepEqual(replay.value, projected.value);
  },
);
