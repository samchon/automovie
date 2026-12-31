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
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import type { IHumanLashRow } from "../eyelashes/IHumanLashRow";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import { sampleHumanLashShafts } from "../eyelashes/sampleHumanLashShafts";
import type { IHumanScalpHair } from "../scalp-hair/IHumanScalpHair";
import { HUMAN_TEST_APPEARANCE } from "../test/appearance/HUMAN_TEST_APPEARANCE";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "../test/skin-rig/bindHumanTube";
import { createHumanTubeConstruction } from "../test/skin-rig/createHumanTubeConstruction";
import type { IHumanAppearanceModel } from "./IHumanAppearanceModel";
import { prepareHumanAppearanceModel } from "./prepareHumanAppearanceModel";

test("changing a dye leaves the follicles in place on a built-in cut", (): void => {
  const source: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
  let reads: number = 0;
  const skin: IAutoMovieHumanPreparedSkin = {
    ...source,
    get coordinates(): Float64Array {
      ++reads;
      return source.coordinates;
    },
  };
  const crop: IAutoMovieHumanScalpHair = { ...HUMAN_TEST_APPEARANCE.hair, density: 10, length: 10 };
  const grey: IAutoMovieHumanScalpHair = { ...crop, color: { eumelanin: 1, pheomelanin: 0, white: 0.3 } };
  const draw: ReturnType<typeof prepareHumanAppearanceModel> = prepareHumanAppearanceModel(skin);
  const plain: IHumanAppearanceModel = draw({ hair: crop });
  const planted: number = reads;
  const dyed: IHumanAppearanceModel = draw({ hair: grey });
  const next: number = reads;
  assert.deepEqual(dyed, prepareHumanAppearanceModel(source)({ hair: grey }));
  assert.notDeepEqual(dyed.model.materials, plain.model.materials);
  const ribbons = (result: IHumanAppearanceModel): IAutoMovieMesh => {
    const part = result.model.parts.find(({ id }) => id === "hair")!;
    assert.equal(part.geometry.type, "mesh");
    return part.geometry.mesh;
  };
  assert.ok(ribbons(dyed).positions === ribbons(plain).positions);
  assert.ok(ribbons(dyed).indices === ribbons(plain).indices);
  assert.notDeepEqual(ribbons(dyed).colors, ribbons(plain).colors);
  assert.deepEqual(draw({ hair: crop }), plain);
  assert.equal(reads, next);
  draw({ hair: { ...grey, length: 12 } });
  assert.ok(reads > next && planted > 0);
  assert.equal(next, planted);
});

test("a custom cut sees changes of colour even when neither dye needs a blend", (): void => {
  const source: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
  const crop: IAutoMovieHumanScalpHair = { ...HUMAN_TEST_APPEARANCE.hair, density: 10, length: 10 };
  const colors: IAutoMovieHumanScalpHair["color"][] = [];
  const custom = prepareHumanAppearanceModel(source, source, { attachments: { cut: {
    region: "scalp", revision: "one", prepare({ source: hair }: IAutoMovieHumanPartFactories.IAttachmentInput<"scalp">) {
      colors.push(hair.color);
      return { part: null };
    },
  } } });
  for (const color of ["brown", "black", "black"] as const)
    custom({ hair: { ...crop, color }, attachments: [{ factory: "cut", region: "scalp", revision: "one" }] });
  assert.deepEqual(colors, ["brown", "black"]);
});

test("each appearance reader fits the scalp once across changed cuts and stale reads", (): void => {
  const source: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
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
  const crop: IAutoMovieHumanScalpHair = { ...HUMAN_TEST_APPEARANCE.hair, density: 10 };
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

test("brows and lashes of both sides are bound by one posing of each eye", (): void => {
  const source: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
  // An instance of the skin reads its rig once, and so does the list of one eye's key poses.
  let rigs: number = 0;
  const skin: IAutoMovieHumanPreparedSkin = {
    ...source,
    get model(): IAutoMovieHumanPreparedSkin["model"] {
      ++rigs;
      return source.model;
    },
  };
  const { positions, indices } = source.bodyMesh;
  const [a, b, c]: number[] = Array.from(indices!.slice(0, 3));
  const vertices: Uint32Array = Uint32Array.of(a!, b!, c!).sort();
  const seat = [0, 1, 2].map((k: number): number =>
    (positions[3 * a! + k]! + positions[3 * b! + k]! + positions[3 * c! + k]!) / 3) as [number, number, number];
  function brow(side: "left" | "right"): IHumanBrowSet {
    const sample: IHumanBrowSet["sample"] = (from, out = { positions: new Float32Array(9), normals: new Float32Array(9) }) => {
      vertices.forEach((vertex: number, i: number): void => {
        for (let k: number = 0; k < 3; ++k) out.positions[3 * i + k] = from[3 * vertex + k]!;
        out.normals[3 * i] = 1;
      });
      return out;
    };
    const cards: IHumanBrowSet["cards"] = {
      count: 3, vertices, sources: vertices, uvs: new Float32Array(6), indices: Uint32Array.of(0, 1, 2), sample,
      draw: () => ({ width: 1, height: 1, shade: new Uint8Array(4) }),
    };
    return {
      cards, count: 3, vertices, corners: new Uint32Array(9), weights: new Float64Array(9), missing: 0,
      shades: Float32Array.of(0.5), uvs: cards.uvs, indices: cards.indices, sample, side, color: "black",
    };
  }
  function lash(side: "left" | "right"): IHumanLashSet {
    const row: IHumanLashRow = {
      side, row: "upper", eye: [seat[0] - 0.012, seat[1], seat[2]], span: 0.01, piercing: [],
      roots: [{
        side, row: "upper", order: 0, corners: [a!, b!, c!], weights: [1 / 3, 1 / 3, 1 / 3], seat,
        path: Float64Array.of(0, 0, 0, 0.004, 0.001, 0, 0.007, 0.005, 0.001), length: 0.01, radius: 0.00005,
      }],
    };
    const rows: IHumanLashSet["rows"] = [row, { ...row, row: "lower", roots: [] }];
    return {
      side, color: "black", length: 10, rows, count: 1, segments: 2, vertices,
      sample: (from, out = { points: new Float64Array(9) }) => {
        sampleHumanLashShafts(rows, from, out);
        return out;
      },
    };
  }
  const arches = { left: brow("left"), right: brow("right") };
  const curves = { left: lash("left"), right: lash("right") };
  const draw: ReturnType<typeof prepareHumanAppearanceModel> = prepareHumanAppearanceModel(skin, source, { attachments: {
    arch: { region: "brow", revision: "one", prepare: ({ side }) => ({ part: arches[side] }) },
    curve: { region: "lash", revision: "one", prepare: ({ side }) => ({ part: curves[side] }) },
  } });
  const input = {
    browPair: HUMAN_TEST_APPEARANCE.browPair, lashPair: HUMAN_TEST_APPEARANCE.lashPair,
    attachments: (["left", "right"] as const).flatMap((side) => [
      { region: "brow", side, factory: "arch", revision: "one" } as const,
      { region: "lash", side, factory: "curve", revision: "one" } as const,
    ]),
  };
  const { model }: IHumanAppearanceModel = draw(input);
  assert.deepEqual(model.parts.slice(source.model.parts.length).map(({ id }) => id),
    ["brow.left", "brow.right", "lash.left", "lash.right"]);
  assert.equal(rigs, 3);

  // Replacement builders may share the same ribbon methods with a new card or path.
  const old = curves.right.rows[0];
  const root = old.roots[0]!;
  curves.right = {
    ...curves.right, rows: [
      { ...old, roots: [{ ...root, path: Float64Array.of(0, 0, 0, 0.003, 0.001, 0, 0.005, 0.003, 0.001) }] },
      curves.right.rows[1],
    ],
  };
  let pictures = 0;
  arches.left = { ...arches.left, cards: {
    ...arches.left.cards,
    uvs: Float32Array.of(0, 0, 1, 0, 0, 1),
    draw: (colors) => {
      ++pictures;
      return { width: 1, height: 1, shade: Uint8Array.of(Math.round(255 * colors[0]!), 2, 3, 255) };
    },
  } };
  const changed = draw(input).model;
  const start = source.model.parts.length;
  for (const i of [0, 3]) assert.notDeepEqual(changed.parts[start + i], model.parts[start + i]);
  for (const i of [1, 2]) assert.equal(changed.parts[start + i], model.parts[start + i]);
  arches.left = { ...arches.left, shades: Float32Array.of(0.75) };
  const painted = draw(input).model;
  const repeated = draw(input).model;
  const picture = source.model.images?.length ?? 0;
  assert.equal(painted.parts[start], changed.parts[start]);
  assert.equal(repeated.parts[start], changed.parts[start]);
  assert.notEqual(painted.images![picture]!.id, changed.images![picture]!.id);
  assert.equal(repeated.images![picture], painted.images![picture]);
  assert.equal(pictures, 2);
  assert.equal(rigs, 3);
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
    hair: { ...HUMAN_TEST_APPEARANCE.hair, length: 10, density: 10 },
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
  const appearance = { ...HUMAN_TEST_APPEARANCE, attachments: [scalp, brow, lash] };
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
  assert.deepEqual(bad.value.parameters.appearance, { ...HUMAN_TEST_APPEARANCE, attachments: [scalp, lash] });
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
    assert.deepEqual(selected, prepareBody({ ...params, appearance: HUMAN_TEST_APPEARANCE }));
  } finally {
    compiler.close();
  }
});

test.each([["female", 1540], ["male", 1860]] as const)(
  "a selected lash stays on the projected %s eye through survey replay", (sex, stature) => {
    const { parameters } = AutoMovieHumanParameters.fromRecord({ sex, measures: { stature } });
    const prior = { type: "mass", ageYears: 34, massKg: 68 } as const;
    const appearance = { ...HUMAN_TEST_APPEARANCE, attachments: [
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
