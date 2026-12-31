import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";

import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieGeneratorInputs,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParameters,
  IAutoMovieHumanParts,
  IAutoMovieLandmarkSet,
  IAutoMovieVector3,
} from "@automovie/interface";
import { beforeAll, describe, test } from "vitest";

import { AutoMovieHumanModel, AutoMovieHumanParameters, type IAutoMovieHumanPartFactories } from "../../../index";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { resolveHumanDesign } from "../../parameter-resolution/resolveHumanDesign";
import { registerHumanSkinFace } from "../../skin-rig/registerHumanSkinFace";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HumanQuadManifoldBuilder } from "../shared-topology/HumanQuadManifoldBuilder";
import { buildHeadManifold } from "../shared-topology/buildHeadManifold";
import { resolveHumanJoinWidths } from "../shared-topology/resolveHumanJoinWidths";
import { sampleSketchInto } from "../shared-topology/sampleSketchInto";
import type { IHumanHead } from "./IHumanHead";
import { drawHumanHead } from "./drawHumanHead";
import { drawHumanOpenings } from "./drawHumanOpenings";
import { fitsHumanOpening } from "./fitsHumanOpening";
import { layHumanFace } from "./layHumanFace";
import { layHumanOpenings } from "./layHumanOpenings";
import { prepareHumanFeatures } from "./prepareHumanFeatures";
import { prepareHumanHeadForm } from "./prepareHumanHeadForm";
import { prepareHumanLipProfile } from "./prepareHumanLipProfile";
import { sketchHumanOralLining } from "./sketchHumanOralLining";

/** A fixed carrier separates the opening sketches from the sampling of the scalp. */
const carrier: Parameters<typeof drawHumanOpenings>[0] = {
  detail: 1, start: [0, 1400, 0], end: [0, 1610, 0],
  rows: [1450, 1550].map((y) => [[70, y, 0], [0, y, 90], [-70, y, 0], [0, y, -90]]),
};

type Feature = IAutoMovieHumanParts.Feature;
type IRigResult = ReturnType<typeof AutoMovieCompiler.prototype.model.product<[IAutoMovieGeneratorInputs["human"], { type: "rig" }]>>;
function choose(region: Feature, side?: "left" | "right"): IAutoMovieHumanParts.IFeature {
  return { region, factory: region, revision: "one", ...(side && { side }) };
}

test.each([0, 1, 2])("replaced lips and lids reject a missing common strip at %i times the lap", (scale) => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const head = humanHeadAnatomyResolve(params, measures);
  const fitted = {
    front: () => 100, stomion: 1500,
    landmarks: {
      stomion: [0, 1500, 100], labraleSuperius: [0, 1508, 100], labraleInferius: [0, 1490, 100],
    },
  } as unknown as IHumanHead;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const features = prepareHumanFeatures([choose("lids", "right"), choose("lips")], { features: {
    lids: {
      region: "lids", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">) {
        const lid = anatomical();
        return { ...lid, under: scale * lid.lap };
      },
    },
    lips: {
      region: "lips", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lips">) {
        const lip = anatomical();
        return { ...lip, under: scale * lip.lap };
      },
    },
  } }, joints, measures, head, 0.25, notes);
  const baseline = layHumanOpenings(fitted, joints, measures, head);
  const { lids, mouth } = layHumanOpenings(fitted, joints, measures, head, features, notes);
  assert.deepEqual(notes.filter((n) => n.contract === "compatible facial joins").map((n) => n.node), ["lids.right", "lips"]);
  assert.equal(lids[1]!.under, (baseline.lids[1] ?? baseline.lids[0]).under);
  assert.equal(mouth.under, baseline.mouth.under);
  assert.deepEqual(mouth.contact(0.5), baseline.mouth.contact(0.5));
});

function openingFixture() {
  // A fitted carrier is sufficient here. Only the lips need its sagittal
  // landmarks. There is no dependence on trunk fitting or the ear plates.
  const fitted = {
    front: () => 100, stomion: 1500,
    landmarks: {
      stomion: [0, 1500, 100], labraleSuperius: [0, 1508, 100], labraleInferius: [0, 1490, 100],
    },
  } as unknown as IHumanHead;
  const eye = { palpebralFissureLength: 30, palpebralFissureHeight: 10, creaseHeight: 15, creaseDepth: 1 };
  const head = {
    face: {
      intercanthalWidth: 32, eyePair: { left: eye, right: eye },
      mouth: { width: 50, upperVermilionHeight: 8, lowerVermilionHeight: 10 },
    },
  } as IAutoMovieHumanHeadIdentity;
  const body = { sex: "female" } as Parameters<typeof layHumanOpenings>[2];
  return { fitted, eye, head, body };
}

test("a refused right lid preserves the independent left lid, measured margins and ordered findings", () => {
  const { fitted, head, body } = openingFixture();
  const joints: Parameters<typeof layHumanOpenings>[1] = {
    leftEye: [31, 1600, 80], rightEye: [-31, 1600, 80],
  };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  let reads = 0;
  const features = prepareHumanFeatures([choose("lids"), choose("lips")], { features: {
    lids: {
      region: "lids", revision: "one",
      prepare({ anatomical, side, report }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">) {
        ++reads;
        const original = anatomical();
        if (side === "left") return { ...original, crease: { height: 4, depth: 0.5 } };
        report({ node: "lids", contract: "margin", detail: "The supplied margin is inverted." });
        throw new RangeError("The two canthi coincide.");
      },
    },
  } }, joints, body, head, 0.25, notes);
  const baseline = layHumanOpenings(fitted, joints, body, head);
  const result = layHumanOpenings(fitted, joints, body, head, features, notes);
  assert.equal(reads, 2);
  assert.deepEqual(result.lids[0].crease, { height: 4, depth: 0.5 });
  assert.deepEqual(result.right, baseline.right);
  assert.deepEqual(result.vermilion, baseline.vermilion);
  assert.deepEqual(notes.map(({ node, contract }) => [node, contract]), [
    ["lids.right", "margin"], ["lids.right", "requested facial profile"], ["lips", "requested facial profile"],
  ]);
  assert.match(notes[1]!.detail, /lids@one.*canthi coincide/);
  assert.match(notes[2]!.detail, /lips@one.*No matching builder/);
});

test.each([{ height: 6, depth: NaN }, { height: Infinity, depth: 1 }, { height: 4, depth: -1 }])(
  "a malformed right crease keeps its measured lid and the selected left crease (%o)", (crease) => {
    const { fitted, head, body, eye } = openingFixture();
    const joints: Parameters<typeof layHumanOpenings>[1] = {
      leftEye: [31, 1600, 80], rightEye: [-31, 1600, 80],
    };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const left = { height: 4, depth: 0.5 };
    const features = prepareHumanFeatures([choose("lids")], { features: {
      lids: {
        region: "lids", revision: "one",
        prepare({ anatomical, side }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">) {
          return { ...anatomical(), crease: side === "left" ? left : crease };
        },
      },
    } }, joints, body, head, 0.25, notes);
    const { lids } = layHumanOpenings(fitted, joints, body, head, features, notes);
    assert.deepEqual(lids[0].crease, left);
    assert.deepEqual(lids[1]!.crease, { height: eye.creaseHeight, depth: eye.creaseDepth });
    assert.deepEqual(notes.map(({ node, contract }) => [node, contract]), [["lids.right", "compatible facial joins"]]);
  },
);

test.each([16, 32])("inherited lid support follows %i crease edits without rebuilding the margins", (count) => {
  const { fitted, eye, head, body } = openingFixture();
  const joints: Parameters<typeof layHumanOpenings>[1] = {
    leftEye: [31, 1600, 80], rightEye: [-31, 1600, 80],
  };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  let calls = 0;
  let depth = eye.creaseDepth;
  let height = eye.creaseHeight;
  const features = prepareHumanFeatures([choose("lids", "right")], { features: {
    lids: {
      region: "lids", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">) {
        ++calls;
        const own = anatomical();
        assert.equal(own, anatomical());
        return { ...own, crease: { height, depth } };
      },
    },
  } }, joints, body, head, 0.25, notes);
  const sample = (lid: IAutoMovieHumanPartFactories.IFeatureParts["lids"]) => [
    lid.crease, lid.creaseSupport, lid.breadth(0, 1), lid.breadth(-1, 1),
    lid.beside(0, 11), lid.beside(-6, 14), lid.margin(0.25, "upper"), lid.inner(0.75, "lower"),
  ];
  const variants = [0, 1e-6, 0.015, 1, 1].map((creaseDepth, i) => {
    const creaseHeight = i === 3 ? 11 : eye.creaseHeight;
    const right = { ...eye, creaseDepth, creaseHeight };
    const face = { ...head.face, eyePair: { left: eye, right } };
    const expected = layHumanOpenings(fitted, joints, body, { ...head, face }).lids;
    return { creaseDepth, creaseHeight, right: sample(expected[1] ?? expected[0]) };
  });
  let measurements = 0;
  const right = {
    ...eye,
    get palpebralFissureLength() {
      ++measurements;
      return eye.palpebralFissureLength;
    },
  };
  const identity = { ...head, face: { ...head.face, eyePair: { left: eye, right } } };
  const left = sample(layHumanOpenings(fitted, joints, body, head).lids[0]);
  const wrong = new Set<number>();
  for (let i = 0; i < count; ++i) {
    const variant = variants[i % variants.length]!;
    depth = variant.creaseDepth;
    height = variant.creaseHeight;
    const { lids } = layHumanOpenings(fitted, joints, body, identity, features, notes);
    assert.deepEqual(sample(lids[0]), left);
    if (!isDeepStrictEqual(sample(lids[1]!), variant.right)) wrong.add(i % variants.length);
  }
  assert.deepEqual(notes, []);
  assert.equal(calls, count);
  assert.deepEqual({ wrong: [...wrong], measurements }, { wrong: [], measurements: count });
});

test("a custom breadth still normalizes the inherited head recess after a fold edit", () => {
  const { fitted, head, body } = openingFixture();
  const joints: Parameters<typeof layHumanOpenings>[1] = {
    leftEye: [31, 1600, 80], rightEye: [-31, 1600, 80],
  };
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const plain = layHumanOpenings(fitted, joints, body, head).lids[0];
  const width = (x: number, y: number) => 2 * plain.breadth(x, y);
  let depth = plain.crease.depth;
  const features = prepareHumanFeatures([choose("lids", "right")], { features: {
    lids: {
      region: "lids", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">) {
        return { ...anatomical(), breadth: width, crease: { height: 11, depth } };
      },
    },
  } }, joints, body, head, 0.25, notes);
  const probes = [[0, 11], [0, -10], [-6, 14]] as const;
  const expected = probes.map(([x, y]) => plain.beside(x, y));
  assert.ok(expected.every((distance) => distance > 0));
  for (depth of [1, 1e-6, 0, 1]) {
    const [left, right] = layHumanOpenings(fitted, joints, body, head, features, notes).lids;
    assert.equal(right!.breadth, width);
    assert.deepEqual(probes.map(([x, y]) => left.beside(x, y)), expected);
    assert.deepEqual(probes.map(([x, y]) => right!.beside(x, y)), expected.map((value) => value / 2));
  }
  assert.deepEqual(notes, []);
});

test("shared and independently drawn lids report only their own impossible pupil positions", () => {
  const { fitted, head, body } = openingFixture();
  for (const [left, right, custom, expected] of [
    [16, -16, false, ["lids"]], [31, -16, false, ["lids.right"]],
    [16, -16, true, ["lids", "lids.right"]], [31, -31, true, []],
  ] as const) {
    const joints: Parameters<typeof layHumanOpenings>[1] = {
      leftEye: [left, 1600, 80], rightEye: [right, 1600, 80],
    };
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const features = custom ? prepareHumanFeatures([choose("lids", "right")], { features: {
      lids: {
        region: "lids", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">) {
          const lid = anatomical();
          return { ...lid, crease: { ...lid.crease, depth: 0 } };
        },
      },
    } }, joints, body, head, 0.25, notes) : undefined;
    const { lids } = layHumanOpenings(fitted, joints, body, head, features, notes);
    assert.deepEqual(notes.map(({ node }) => node), expected);
    assert.equal(lids.length, custom || left !== -right ? 2 : 1);
    if (custom) {
      assert.ok(lids[1]!.breadth(0, 1) < lids[0].breadth(0, 1));
      assert.equal(lids[1]!.crease.height, 0);
      assert.ok(lids[0].crease.height > 0);
    }
  }
});

test("facial builders carry a rejected brow profile into the rig findings", (): void => {
  const { params, mass } = HUMAN_TEST_PEOPLE.smallWoman;
  const input: IAutoMovieGeneratorInputs["human"] = { type: "human", id: "actor", parameters: params, massKg: mass } as const;
  const factories: IAutoMovieHumanPartFactories = { features: {
    brow: { region: "brow", revision: "one", prepare: (): IAutoMovieHumanPartFactories.IFeatureParts["brow"] => ({}) },
  } };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({ modelFactories: { human: factories } });
  try {
    const neutral: IRigResult = compiler.model.product(input, { type: "rig" });
    const parameters: IAutoMovieHumanParameters = { ...params, design: { parts: { features: [choose("brow")] } } };
    const read: IRigResult = compiler.model.product({ ...input, parameters }, { type: "rig" });
    assert.ok(neutral.success && read.success);
    assert.deepEqual(read.value, neutral.value);
    assert.deepEqual(read.warnings?.filter(({ expected }: NonNullable<typeof read.warnings>[number]): boolean => expected === "compatible facial joins")
      .map(({ segments }: NonNullable<typeof read.warnings>[number]): (string | number)[] => segments.slice(-4)), [["design", "parts", "features", 0]]);
  } finally {
    compiler.close();
  }
});

test.each(["smallWoman", "largeMan"] as const)("facial profiles keep the nose and ears of %s fixed when one eye moves", (name: "smallWoman" | "largeMan"): void => {
  const { params, mass } = HUMAN_TEST_PEOPLE[name];
  const { interpupillaryDistance: _distance, ...head } = params.head;
  const { face } = head;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    function marks(diameter: number, length: number): IAutoMovieVector3[] {
      const parameters: IAutoMovieHumanParameters = { ...params, head: { ...head, face: {
        ...face,
        eyeGlobe: { left: { diameter: 24 }, right: { diameter } },
        eyePair: { ...face.eyePair, right: { ...face.eyePair.right, palpebralFissureLength: length } },
      } } };
      const rig: IRigResult = compiler.model.product({ type: "human", id: "actor", parameters, massKg: mass }, { type: "rig" });
      assert.ok(rig.success);
      return [0, 16, 17, 14].map((number: number): IAutoMovieVector3 => {
        const place: IAutoMovieLandmarkSet.ISource = rig.value.landmarks![0]!.points.find(
          ({ id }: IAutoMovieLandmarkSet.IPoint): boolean => id === "body." + number,
        )!.source[0]!;
        assert.ok(place.type === "joint" && place.joint === "head");
        return place.offset!;
      });
    }
    const length: number = face.eyePair.left.palpebralFissureLength;
    const baseline: IAutoMovieVector3[] = marks(24, length);
    const changes: string[] = [];
    for (const moved of [marks(26, length), marks(24, length + 2)]) {
      assert.notDeepEqual(moved[3], baseline[3]);
      for (const [i, part] of ["nose", "right ear", "left ear"].entries())
        for (const axis of ["x", "y", "z"] as const) {
          // Independent subtraction of metre-scale stations in the local head frame.
          const gap: number = moved[i]![axis] - baseline[i]![axis];
          if (!nclose(gap, 0, 1e-9)) changes.push(part + "." + axis + ": " + gap * 1000 + " mm");
        }
    }
    assert.deepEqual(changes, []);
  } finally {
    compiler.close();
  }
});

describe.each(["smallWoman", "largeMan"] as const)("facial builders on the measured head of %s", (name: "smallWoman" | "largeMan"): void => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const calls: string[] = [];
  function relief<K extends "skull" | "face" | "brow" | "nose">(region: K, key: string): IAutoMovieHumanPartFactories.IFeatureBuilder<K> {
    return {
      region, revision: "one",
      prepare({ anatomical, frame, measurements }: IAutoMovieHumanPartFactories.IFeatureInput<K>): IAutoMovieHumanPartFactories.IFeatureParts[K] {
        assert.equal(frame.accuracyMm, 0.25);
        assert.equal(frame.joints, joints);
        assert.equal(measurements, measures);
        calls.push(region);
        const original: ReturnType<typeof anatomical> = anatomical();
        return { ...original, [key]: { ...original[key]!, height: original[key]!.height * 1.1 } };
      },
    };
  }
  const factories: IAutoMovieHumanPartFactories = { features: {
    skull: relief("skull", "mastoid"),
    face: relief("face", "chin"),
    brow: relief("brow", "browRidge"),
    nose: relief("nose", "noseBridge"),
    lids: {
      region: "lids", revision: "one", prepare({ anatomical, side }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">): IAutoMovieHumanPartFactories.IFeatureParts["lids"] {
        calls.push("lids." + side);
        const own: ReturnType<typeof anatomical> = anatomical();
        return { ...own, crease: { ...own.crease, depth: 0 } };
      },
    },
    socket: {
      region: "socket", revision: "one", prepare({ anatomical, side }: IAutoMovieHumanPartFactories.IFeatureInput<"socket">): IAutoMovieHumanPartFactories.IFeatureParts["socket"] {
        calls.push("socket." + side);
        const cut: ReturnType<typeof anatomical> = anatomical();
        const [x, y, z] = cut.start!;
        return { ...cut, start: [x, y, z - 0.25] };
      },
    },
    nostril: {
      region: "nostril", revision: "one", prepare({ anatomical, side }: IAutoMovieHumanPartFactories.IFeatureInput<"nostril">): IAutoMovieHumanPartFactories.IFeatureParts["nostril"] {
        calls.push("nostril." + side);
        const cut: ReturnType<typeof anatomical> = anatomical();
        const [x, y, z] = cut.end!;
        return { ...cut, end: [x, y + 0.25, z] };
      },
    },
    lips: {
      region: "lips", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lips">): IAutoMovieHumanPartFactories.IFeatureParts["lips"] {
        calls.push("lips");
        const profile: ReturnType<typeof anatomical> = anatomical();
        return { ...profile, slit: { ...profile.slit, cut: profile.slit.cut * 1.1 } };
      },
    },
    tongue: {
      region: "tongue", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"tongue">): IAutoMovieHumanPartFactories.IFeatureParts["tongue"] {
        calls.push("tongue");
        const tongue: ReturnType<typeof anatomical> = anatomical();
        return { ...tongue, dorsum: tongue.dorsum + 0.25 };
      },
    },
    mouth: {
      region: "mouth", revision: "one", prepare({ anatomical, sites }: IAutoMovieHumanPartFactories.IFeatureInput<"mouth">): IAutoMovieHumanPartFactories.IFeatureParts["mouth"] {
        calls.push("mouth");
        const lining: ReturnType<typeof anatomical> = anatomical();
        assert.equal(lining.cavity.at(-1)!.x, sites.tongue.back);
        return { ...lining, cavity: lining.cavity.map((row: typeof lining.cavity[number]): typeof lining.cavity[number] => ({ ...row, up: row.up + 0.25 })) };
      },
    },
  } };
  const prepare = (rows: IAutoMovieHumanParts.IFeature[]): ReturnType<typeof prepareHumanFeatures> =>
    prepareHumanFeatures(rows, factories, joints, measures, head, 0.25, notes);

  describe("for each opening of the right side and for the mouth", (): void => {
    let plain: ReturnType<typeof layHumanFace>;
    let baseline: ReturnType<typeof drawHumanOpenings>;
    let edited: typeof baseline;
    let before: ReturnType<typeof registerHumanSkinFace>["mouth"];
    let after: typeof before;

    /** The plain face, and the one with these builders. */
    beforeAll((): void => {
      const neck = layHumanTestNeck(joints, measures, head);
      calls.length = 0;
      const features: ReturnType<typeof prepare> = prepare([choose("lids", "right"), choose("socket", "right"), choose("nostril", "right"),
        choose("lips"), choose("mouth"), choose("tongue")]);
      assert.equal(prepareHumanHeadForm(features), prepareHumanHeadForm(undefined));
      let sections = 0;
      plain = layHumanFace(joints, measures, head, {
        at: (place, turn) => {
          ++sections;
          return neck.at(place, turn);
        },
      }, notes);
      assert.ok(sections > 0);
      const selected = layHumanOpenings(plain.head, joints, measures, head, features);
      assert.equal(selected.head, plain.head);
      baseline = drawHumanOpenings(carrier, plain, head, []);
      edited = drawHumanOpenings(carrier, selected, head, notes, undefined, undefined, factories, 0.00025, features);
      // Both mouth registrations read the measured teeth and the finished
      // lip curves. Neither needs another neck section or a new opening.
      // Compare the work on the same head before and after each call.
      const drawn = sections;
      const openings = ["lids.right", "lips", "socket.right", "nostril.right"];
      assert.deepEqual(calls, openings);
      before = registerHumanSkinFace(plain, joints, measures.sex, 0.00025).mouth;
      assert.equal(sections, drawn);
      assert.deepEqual(calls, openings);
      after = registerHumanSkinFace(selected, joints, measures.sex, 0.00025, undefined, notes, features).mouth;
      assert.equal(sections, drawn);
      assert.deepEqual(calls, [...openings, "tongue", "mouth"]);
    });

    test("each is asked once, in the order of the drawing, and joins what lies beside it", (): void => {
      assert.deepEqual(calls, ["lids.right", "lips", "socket.right", "nostril.right", "tongue", "mouth"]);
      assert.deepEqual(notes.filter(({ contract }: IAutoMovieConstructionDiagnostic): boolean => contract === "compatible facial joins"), []);
    });

    test("one of the right side leaves the left side and the ear", (): void => {
      assert.deepEqual(Object.keys(edited), [
        "head", "ear", "earHollow", "concha", "helix", "helixGroove", "conchaBack", "earCanal", "lids", "globe", "lids.right", "globe.right",
        "nose", "noseTip", "columella", "noseWing", "noseRim", "nostril", "nostril.right", "lips", "lipSlit",
      ]);
      assert.equal(edited.head, carrier);
      for (const id of [
        "lids", "globe", "nostril", "ear", "earHollow", "concha", "helix", "helixGroove", "conchaBack", "earCanal",
        "nose", "noseTip", "noseRim", "noseWing", "columella",
      ]) {
        assert.ok(baseline[id]!.rows.length > 0, id);
        assert.deepEqual(edited[id], baseline[id], id);
      }
      for (const id of ["lids", "globe", "nostril"]) {
        const right = id + ".right";
        assert.ok(edited[right]!.rows.length > 0, right);
        assert.notDeepEqual(edited[right], baseline[right] ?? baseline[id], right);
      }
      assert.equal(edited["globe.right"]!.start![2], (baseline["globe.right"] ?? baseline.globe)!.start![2] - 0.25);
      assert.equal(edited["nostril.right"]!.end![1], baseline.nostril!.end![1] + 0.25);
    });

    test("those of the lips, the tongue and the mouth change these and leave the teeth", (): void => {
      assert.notDeepEqual(edited.lipSlit, baseline.lipSlit);
      assert.deepEqual(after.teeth, before.teeth);
      assert.ok(after.tongue.dorsum > before.tongue.dorsum);
      assert.notDeepEqual(sketchHumanOralLining(after, 0.00025).rows, sketchHumanOralLining(before, 0.00025).rows);
    });

    test("the measured lip chords reach the same contact as the skin and the slit enters the oral lining", () => {
      const { upperVermilionHeight, lowerVermilionHeight } = head.face.mouth;
      const [x, y, z] = plain.landmarks.stomion;
      assert.deepEqual([x, y, z], [0, ...plain.mouth.contact(0)]);
      for (const [lip, length] of [["upper", upperVermilionHeight], ["lower", lowerVermilionHeight]] as const) {
        const [up, front] = plain.mouth.border(0, lip);
        // Held landmark coordinates in millimetres, before meshing.
        assert.ok(nclose(AutoMovieGeometryMath.hypot(up - y, front - z), length, 1e-6));
      }
      for (const [sketches, mouth] of [[baseline, before], [edited, after]] as const) {
        const skin = sketches.lips!.rows.find((row) => row[0]![0] === 0)!;
        assert.ok(skin.some(([, up, ahead]) => up === y && ahead === z));
        const inside = AutoMovieGeometryLoftAssembly.prepareDistance(sketchHumanOralLining(mouth, 0.00025));
        const rows = sketches.lipSlit!.rows;
        const centre = rows.findIndex((ring) => ring[0]![0] === 0);
        for (const index of [centre - 1, centre, centre + 1]) {
          const row = rows[index]!;
          const back = row[row.length / 2]!;
          assert.ok(inside(back) < 0, `The slit ends outside the lining at ${back}.`);
          assert.ok(inside(row[0]!) > 0);
        }
      }
    });

    test.each(["contact", "upper", "lower"] as const)("rejects a lip drawing detached at the %s landmark", (shift) => {
      const findings: IAutoMovieConstructionDiagnostic[] = [];
      const custom: IAutoMovieHumanPartFactories = { features: {
        lips: {
          region: "lips", revision: "one",
          prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lips">): IAutoMovieHumanPartFactories.IFeatureParts["lips"] {
            const base = anatomical();
            return {
              ...base,
              contact: (side) => {
                const [y, z] = base.contact(side);
                return [y, z + (shift === "contact" ? 1 : 0)];
              },
              border: (side, lip) => {
                const [y, z] = base.border(side, lip);
                return [y, z + (shift === lip ? 1 : 0)];
              },
            };
          },
        },
      } };
      const selected = prepareHumanFeatures([choose("lips")], custom, joints, measures, head, 0.25, findings);
      const profile = prepareHumanLipProfile(plain.head, head, selected);
      assert.deepEqual(findings.map(({ node, contract }) => [node, contract]), [["lips", "compatible facial joins"]]);
      assert.deepEqual(profile.contact(0), plain.mouth.contact(0));
      for (const lip of ["upper", "lower"] as const)
        assert.deepEqual(profile.border(0, lip), plain.mouth.border(0, lip));
    });

    test("a unilateral change to the opening follows the right wing through the retained head mesh", () => {
      const findings: IAutoMovieConstructionDiagnostic[] = [];
      const custom: IAutoMovieHumanPartFactories = { features: { nostril: {
        region: "nostril", revision: "one",
        prepare({ anatomical, sites }: IAutoMovieHumanPartFactories.IFeatureInput<"nostril">): IAutoMovieHumanPartFactories.IFeatureParts["nostril"] {
          const cut = anatomical();
          const axis = sites.nose.nostril.left;
          return { ...cut, rows: cut.rows.map((row, i) => i !== 1 ? row : row.map(
            ([x, y, z]): typeof row[number] => [axis + 0.92 * (x - axis), y, z],
          )) };
        },
      } } };
      const selection = prepareHumanFeatures([choose("nostril", "right")], custom, joints, measures, head, 0.25, findings);
      const updated = drawHumanOpenings(carrier, plain, head, findings, undefined, undefined, custom, 0.00025, selection);
      assert.deepEqual(findings.filter(({ node }) => node.startsWith("nostril")), []);
      assert.notDeepEqual(updated["noseWing.right"]!.rows, baseline.noseWing!.rows);
      assert.notDeepEqual(updated["noseRim.right"]!.rows, baseline.noseRim!.rows);
      // Both passages share the septum. Only the right medial wall follows
      // this opening, exactly as it does when both openings change.
      const both = prepareHumanFeatures([choose("nostril", "left"), choose("nostril", "right")],
        custom, joints, measures, head, 0.25, findings);
      const paired = drawHumanOpenings(carrier, plain, head, findings, undefined, undefined, custom, 0.00025, both);
      assert.deepEqual(findings.filter(({ node }) => node.startsWith("nostril")), []);
      const septum = baseline.columella!;
      const rows = septum.rows.map((row, i) => row.map(([x, y, z], k) =>
        [x < 0 ? paired.columella!.rows[i]![k]![0] : x, y, z]));
      assert.deepEqual(updated.columella, { ...septum, rows });
      assert.notDeepEqual(updated.columella!.rows, septum.rows);
      assert.deepEqual(updated.columella!.rows[0], septum.rows[0]);
      assert.deepEqual(updated.columella!.rows.at(-1), septum.rows.at(-1));
      for (const name of ["nose", "noseTip", "noseRim", "nostril", "noseWing", "lids", "lips", "ear"])
        assert.deepEqual(updated[name], baseline[name], name);
      const drawn = drawHumanHead(plain.head, plain.lids, plain.mouth);
      const lining = sketchHumanOralLining(before, 0.00025);
      const assemble = (openings: typeof baseline) => {
        const sketches: Readonly<Record<string, IHumanSkinSketch>> = { ...openings, head: drawn, "mouth.sac": lining };
        const names = ["head", "nose", "columella", "lips", "lipSlit", "mouth.sac", "noseTip"];
        const central = names.length;
        for (const name of ["ear", "earHollow", "concha", "helix", "helixGroove", "conchaBack", "earCanal", "lids", "globe", "noseWing", "noseRim", "nostril"])
          names.push(name, name + ".right");
        const builder = new HumanQuadManifoldBuilder();
        const notes: IAutoMovieConstructionDiagnostic[] = [];
        buildHeadManifold(builder, sketches, new Map(names.map((name, index) => [name, index])),
          (i) => i < central ? i : central + ((i - central) ^ 1), new Set(), resolveHumanJoinWidths(sketches), undefined,
          resolveHumanJoinWidths(sketches, "right"), undefined, notes);
        assert.deepEqual(notes, []);
        const { boundaries, positions, indices, owners, charts } = builder.finalize(names, notes, true, false);
        // The two medial rails cross each septal section halfway
        // between columns three and four on their respective sides.
        for (const station of [3, 4]) {
          const left = septum.rows[station]!;
          const right = (openings === baseline ? septum : paired.columella!).rows[station]!;
          const rail: number[] = [];
          for (const [v, owner] of owners.entries())
            if (names[owner] === "columella" && charts[2 * v] === station)
              rail.push(1000 * positions[3 * v + 2]!);
          rail.sort((a, b) => a - b);
          assert.equal(rail.length, 3);
          assert.ok(Math.abs(rail[0]! + (left[3]![0] + left[4]![0]) / 2) < 1e-9);
          assert.ok(Math.abs(rail[1]!) < 1e-9);
          assert.ok(Math.abs(rail[2]! - (right[3]![0] + right[4]![0]) / 2) < 1e-9);
        }
        // Read the outer blade on the head grid independently of the
        // margin ring, which can move with the cut even on a fixed wing.
        const blade = (name: "noseWing" | "noseWing.right") => {
          const sketch = sketches[name] ?? sketches.noseWing!;
          const share = 2 / sketch.rows[2]!.length;
          const v = owners.findIndex((owner, i) => names[owner] === name &&
            charts[2 * i] === 2 && charts[2 * i + 1] === share);
          assert.ok(v >= 0, name);
          const [x, y, z] = sketch.rows[2]![2]!;
          const point = Array.from(positions.subarray(3 * v, 3 * v + 3));
          assert.deepEqual(point, [0.001 * z, 0.001 * y, (name === "noseWing" ? -0.001 : 0.001) * x]);
          return point;
        };
        const edges = new Set<number>();
        const size = positions.length / 3;
        for (let i = 0; i < indices.length; ++i) {
          const a = indices[i]!;
          const b = indices[i % 3 === 2 ? i - 2 : i + 1]!;
          edges.add(a * size + b);
        }
        return (name: string, measured?: IHumanSkinSketch) => {
          if (name === "noseWing" || name === "noseWing.right") return [blade(name)];
          const row = boundaries![name]!;
          assert.ok(row.length > 2 && new Set(row).size === row.length, name);
          // The two lip sheets share their endpoints, all other boundaries are rings.
          const count = name.startsWith("lip.") ? row.length - 1 : row.length;
          for (let k = 0; k < count; ++k) {
            const a = row[k]!;
            const b = row[(k + 1) % row.length]!;
            assert.ok(edges.has(a * size + b) && edges.has(b * size + a), `${name} edge ${k}`);
          }
          if (name !== "nostril.right")
            return Array.from(row, (v) => Array.from(positions.subarray(3 * v, 3 * v + 3)));
          // The edit applies only to the measured section. The assembled
          // lining starts partway down each ray. Check its actual position
          // before following that same ray back to the measurement plane.
          const cut = sketches[name] ?? sketches.nostril!;
          const section = new Float64Array(6);
          const nominal = baseline["nostril.right"] ?? baseline.nostril!;
          const axis = plain.head.nose.nostril.left;
          return Array.from(row, (v) => {
            assert.equal(names[owners[v]!], name);
            const column = charts[2 * v + 1]! * cut.rows[0]!.length;
            const station = charts[2 * v]!;
            sampleSketchInto(nominal, station, column, false, section, 0);
            sampleSketchInto(nominal, 1, column, false, section, 3);
            // A single edited row has a linear weight on each adjacent
            // span. Compute the predicted displacement from the unchanged
            // drawing, independently of the replacement cutter.
            const weight = Math.max(0, 1 - Math.abs(station - 1));
            const shift = openings === baseline ? 0 : (0.92 - 1) * (section[3]! - axis);
            const actual = Array.from(positions.subarray(3 * v, 3 * v + 3));
            const xyz = [section[2]!, section[1]!, section[0]! + weight * shift];
            for (const [axis, value] of actual.entries())
              assert.ok(Math.abs(1000 * value - xyz[axis]!) < 1e-9);
            if (!measured) return actual;
            sampleSketchInto(cut, 1, column, false, section, 0);
            assert.ok(Math.abs(section[0]! - section[3]! - shift) < 1e-9);
            sampleSketchInto(measured, 1, column, false, section, 0);
            return [section[2]! / 1000, section[1]! / 1000, section[0]! / 1000];
          });
        };
      };
      const original = assemble(baseline);
      const changed = assemble(updated);
      for (const name of ["nostril", "alar", "jaw", "throat", "lip.upper", "lip.lower", "lid.front", "lid.front.right",
        "lid.crease", "lid.crease.right", "concha", "concha.right", "earCanal", "earCanal.right"])
        assert.deepEqual(changed(name), original(name), name);
      const width = (points: number[][]) => {
        const lateral = points.map((p) => p[2]!);
        assert.ok(lateral.every((x) => x > 0));
        return Math.max(...lateral) - Math.min(...lateral);
      };
      // The basal bearings move along the source perimeter when the
      // drop narrows. Compare both cuts at each set of material columns.
      const measured = baseline["nostril.right"] ?? baseline.nostril!;
      const replacement = updated["nostril.right"]!;
      for (const read of [original, changed]) {
        const initial = width(read("nostril.right", measured));
        const narrowed = width(read("nostril.right", replacement));
        assert.ok(Math.abs(narrowed / initial - 0.92) < 1e-9);
      }
      const full = (cut: IHumanSkinSketch) => width(cut.rows[1]!.map(([x, y, z]) => [z, y, x]));
      assert.ok(Math.abs(full(replacement) / full(measured) - 0.92) < 1e-9);
      assert.ok(width(changed("nostril.right")) < width(original("nostril.right")));
      assert.notDeepEqual(changed("alar.right"), original("alar.right"));
      assert.deepEqual(changed("noseWing"), original("noseWing"));
      assert.notDeepEqual(changed("noseWing.right"), original("noseWing.right"));
    });

    test("a correctly placed passage cannot excuse a rim missing its declared centre", () => {
      const { nostril: { left, ahead, tilt, rear }, out, place } = plain.head.nose;
      const site = place(left, ahead, tilt * (ahead - rear));
      const fits = (part: IHumanSkinSketch) => fitsHumanOpening(part, site, [0, -out[1], -out[2]], 1, tilt);
      const part = baseline.nostril!;
      const shift = (section: number) => ({ ...part, rows: part.rows.map((row, i) =>
        i === section ? row.map(([x, y, z]): typeof row[number] => [left + 0.75 + 0.05 * (x - left), y, z]) : row,
      ) });
      assert.ok(fits(part));
      assert.ok(fits(shift(2)));
      assert.equal(fits(shift(1)), false);
    });

    test("in-place changes to rejected cuts leave both measured walls available", () => {
      const findings: IAutoMovieConstructionDiagnostic[] = [];
      const faulty: IAutoMovieHumanPartFactories = { features: {
        socket: {
          region: "socket", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"socket">) {
            const cut = anatomical();
            assert.equal(cut, anatomical());
            Object.assign(cut.rows[1]![0]!, cut.rows[1]![1]!);
            return cut;
          },
        },
        nostril: {
          region: "nostril", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"nostril">) {
            const cut = anatomical();
            Object.assign(cut.end!, { 0: -1 });
            throw new RangeError("unavailable attachment");
          },
        },
      } };
      const selected = prepareHumanFeatures([choose("socket", "right"), choose("nostril", "right")],
        faulty, joints, measures, head, 0.25, findings);
      const drawn = drawHumanOpenings(carrier, plain, head, findings, undefined, undefined, faulty, 0.00025, selected);
      assert.deepEqual(findings.map(({ node, contract }) => [node, contract]), [
        ["socket.right", "compatible facial joins"], ["nostril.right", "requested facial profile"],
      ]);
      for (const [key, original] of Object.entries(baseline)) assert.deepEqual(drawn[key], original, key);
      assert.deepEqual(drawn["globe.right"], baseline["globe.right"] ?? baseline.globe);
      assert.deepEqual(drawn["nostril.right"], baseline.nostril);
    });

    test("rejects a collapsed socket, a reversed nostril and an inconsistent lip away from the midline", () => {
      const findings: IAutoMovieConstructionDiagnostic[] = [];
      const requests: string[] = [];
      const faulty: IAutoMovieHumanPartFactories = { features: {
        socket: {
          region: "socket", revision: "one", prepare({ anatomical, side }: IAutoMovieHumanPartFactories.IFeatureInput<"socket">) {
            requests.push("socket." + side);
            const cut = anatomical();
            assert.equal(cut, anatomical());
            return { ...cut, rows: cut.rows.map((row, i) => i === 1 ? row.map(() => row[0]!) : row) };
          },
        },
        nostril: {
          region: "nostril", revision: "one", prepare({ anatomical, side }: IAutoMovieHumanPartFactories.IFeatureInput<"nostril">) {
            requests.push("nostril." + side);
            const cut = anatomical();
            return { ...cut, rows: cut.rows.map((row, i) => i === 1 ? [...row].reverse() : row) };
          },
        },
        lips: {
          region: "lips", revision: "one", prepare({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lips">) {
            requests.push("lips");
            const part = anatomical();
            return { ...part, middle: (s: number) => part.middle(s) + s * (1 - s) };
          },
        },
      } };
      const selected = prepareHumanFeatures([choose("lips"), choose("socket", "right"), choose("nostril", "right")],
        faulty, joints, measures, head, 0.25, findings);
      const mouth = prepareHumanLipProfile(plain.head, head, selected);
      const drawn = drawHumanOpenings(carrier, { ...plain, mouth }, head, findings, undefined, undefined, faulty, 0.00025, selected);
      assert.deepEqual(requests, ["lips", "socket.right", "nostril.right"]);
      assert.deepEqual(findings.filter((note) => note.contract === "compatible facial joins").map((note) => note.node), requests);
      assert.match(findings.find(({ node }) => node === "lips")!.detail, /At share .* the contact is/u);
      for (const [key, original] of Object.entries(baseline)) assert.deepEqual(drawn[key], original, key);
      assert.deepEqual(drawn["globe.right"], baseline["globe.right"] ?? baseline.globe);
      assert.deepEqual(drawn["nostril.right"], baseline.nostril);
      const eye = plain.lids[0].eye;
      const cut = baseline.globe!;
      const away: typeof cut = { ...cut, rows: cut.rows.map((row, i) => i === 1 ? row.map(
        ([x, y, z]): typeof row[number] => [x + 100, y, z],
      ) : row) };
      assert.equal(fitsHumanOpening(away, eye, [0, 0, 1], -1), false);
      assert.equal(fitsHumanOpening({ ...cut, rows: [cut.rows[0]!, cut.rows[0]!] }, eye, [0, 0, 1], -1), false);
      assert.equal(fitsHumanOpening(cut, [eye[0] + 100, eye[1], eye[2]], [0, 0, 1], -1), false);
      assert.equal(fitsHumanOpening(cut, eye, [0, 0, 1], -1), true);
      // A pole can stay behind the equator yet close back into its
      // first ring. A pole on the closing edge collapses its fan.
      for (const start of [cut.rows[0]![0]!, cut.rows[1]![0]!]) {
        const reasons: string[] = [];
        assert.equal(fitsHumanOpening({ ...cut, start }, eye, [0, 0, 1], -1, undefined, (reason) => {
          reasons.push(reason);
          return false;
        }), false);
        assert.match(reasons[0]!, /pole.*ring 0/);
      }
      assert.equal(fitsHumanOpening({ ...cut, rows: cut.rows.slice(0, 2) }, eye, [0, 0, 1], -1), false);
      const reordered = (indices: readonly number[]) => ({
        ...cut, rows: cut.rows.map((row) => [...indices.map((i) => row[i]!), ...row.slice(4)]),
      });
      assert.equal(fitsHumanOpening(reordered([0, 1, 2, 1, 2, 3]), eye, [0, 0, 1], -1), false);
      assert.equal(fitsHumanOpening(reordered([0, 2, 1, 3]), eye, [0, 0, 1], -1), false);
      for (const invalid of [{ detail: 0 }, { detail: -cut.detail }, { start: eye }, { end: eye }])
        assert.equal(fitsHumanOpening({ ...cut, ...invalid }, eye, [0, 0, 1], -1), false);
      assert.equal(fitsHumanOpening({ ...cut, detail: NaN }, eye, [0, 0, 1], -1), false);
      assert.equal(fitsHumanOpening({ ...cut, end: [0, 0, Infinity] }, eye, [0, 0, 1], -1), false);
      const broken = cut.rows.map((row, i) => i === 1 ? row.map(
        ([x, y, z], j): typeof row[number] => [j === 0 ? NaN : x, y, z],
      ) : row);
      assert.equal(fitsHumanOpening({ ...cut, rows: broken }, eye, [0, 0, 1], -1), false);
    });
  });

  test("one of a relief changes its own swelling alone, whatever stands beside it", (): void => {
    const reliefs: IAutoMovieHumanParts.IFeature[] = (["skull", "face", "brow", "nose"] as const).map((region: Feature): IAutoMovieHumanParts.IFeature => choose(region));
    const original: ReturnType<typeof prepareHumanHeadForm> = prepareHumanHeadForm(undefined);
    const combined: ReturnType<typeof prepareHumanHeadForm> = prepareHumanHeadForm(prepare(reliefs));
    for (const [i, key] of ["mastoid", "chin", "browRidge", "noseBridge"].entries()) {
      const one: ReturnType<typeof prepareHumanHeadForm> = prepareHumanHeadForm(prepare([reliefs[i]!]));
      assert.deepEqual(one.swellings[key], combined.swellings[key]);
      assert.deepEqual(Object.keys(one.swellings).filter((id: string): boolean =>
        one.swellings[id]!.height !== original.swellings[id]!.height), [key]);
    }
  });
});

test.each(["smallWoman", "largeMan"] as const)("facial builders place the jaw, crowns and each globe before the binding of %s", (name: "smallWoman" | "largeMan"): void => {
  const { params, mass } = HUMAN_TEST_PEOPLE[name];
  const prior: Parameters<typeof AutoMovieHumanParameters.resolve>[1] = { type: "mass", ageYears: 34, massKg: mass } as const;
  const features: IAutoMovieHumanParts.IFeature[] = [choose("globe", "right"), choose("teeth"), choose("jaw")];
  const parameters: IAutoMovieHumanParameters = { ...params, design: { parts: { features } } };
  const factories: IAutoMovieHumanPartFactories = { features: {
    globe: { region: "globe", revision: "one", prepare: (): IAutoMovieHumanPartFactories.IFeatureParts["globe"] => ({ diameter: 26 }) },
    jaw: { region: "jaw", revision: "one", prepare: ({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"jaw">): IAutoMovieHumanPartFactories.IFeatureParts["jaw"] => ({
      ...anatomical(), jawAheadOfTragion: 15, jawBelowTragion: 27, intermolarWidth: 50,
    }) },
    teeth: { region: "teeth", revision: "one", prepare: ({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"teeth">): IAutoMovieHumanPartFactories.IFeatureParts["teeth"] => ({
      ...anatomical(), missing: ["lower.right.canine"],
    }) },
  } };
  const read: ReturnType<typeof AutoMovieHumanParameters.resolve> = AutoMovieHumanParameters.resolve(parameters, prior, factories);
  assert.ok(read.success);
  const { author, estimate, parameters: resolved, measures } = read.value;
  const replay: ReturnType<typeof AutoMovieHumanParameters.replay> = AutoMovieHumanParameters.replay(author.identity, estimate.identity, factories);
  assert.deepEqual(replay.value, read.value);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(resolved, measures);
  const { jaw, tragion } = humanHeadJointsOf(measures, head);
  assert.ok(Math.abs(jaw[0] - tragion[0] - 15) < 1e-9 && Math.abs(jaw[1] - tragion[1] + 27) < 1e-9);
  assert.equal(head.face.eyeGlobe!.right.diameter, 26);
  assert.deepEqual(head.face.eyeGlobe!.left, params.head.face.eyeGlobe?.left ?? {});
  assert.equal(head.face.mouth.dentition!.intermolarWidth, 50);
  const bind: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(resolved);
  const drawn = layHumanFace(bind, measures, head, layHumanTestNeck(bind, measures, head), []);
  const { mouth } = registerHumanSkinFace(drawn, bind, measures.sex, 0.00025, head.face.mouth.dentition);
  assert.deepEqual(mouth.jaw, [bind.jaw![2], bind.jaw![1]]);
  assert.deepEqual(mouth.teeth.filter(({ crown }: typeof mouth.teeth[number]): boolean | undefined => crown.missing).map(({ name }: typeof mouth.teeth[number]): string => name), ["lower.right.canine"]);
  const errors: Parameters<typeof resolveHumanDesign>[1] = [];
  const fixed: ReturnType<typeof resolveHumanDesign> = resolveHumanDesign(parameters, errors, true, factories);
  assert.deepEqual(fixed.parameters.head.face.eyeGlobe, params.head.face.eyeGlobe);
  assert.equal(fixed.parameters.head.jawAheadOfTragion, params.head.jawAheadOfTragion);
  assert.deepEqual(errors.map(({ path }: typeof errors[number]): string => path), ["$.design.parts.features.2", "$.design.parts.features.0"]);
});

describe("a facial builder that moves its part off the eye", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.smallWoman;
  const features: IAutoMovieHumanParts.IFeature[] = [choose("lids", "right")];
  const parameters: IAutoMovieHumanParameters = { ...params, design: { parts: { features } } };
  const lids: IAutoMovieHumanPartFactories.IFeatureBuilder<"lids"> = {
    revision: "one", region: "lids",
    prepare: ({ anatomical }: IAutoMovieHumanPartFactories.IFeatureInput<"lids">): IAutoMovieHumanPartFactories.IFeatureParts["lids"] => ({ ...anatomical(), eye: [0, 0, 0] }),
  };
  const factories: IAutoMovieHumanPartFactories = { features: { lids } };

  test("is named, and the plain part is drawn", (): void => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const measures: ReturnType<typeof humanBodyAnatomyResolve> = humanBodyAnatomyResolve(params);
    const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
    const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, measures);
    const selected: ReturnType<typeof prepareHumanFeatures> = prepareHumanFeatures(features, factories, joints, measures, head, 0.25, notes);
    const face = layHumanFace(joints, measures, head, layHumanTestNeck(joints, measures, head), notes, undefined, selected);
    const paired = drawHumanOpenings(carrier, face, head, notes, undefined, undefined, factories, 0.00025, selected);
    assert.ok(paired.lids!.rows.length > 0);
    assert.deepEqual(paired["lids.right"], paired.lids);
    assert.equal(paired.head, carrier);
    assert.deepEqual(notes.filter(({ contract }: IAutoMovieConstructionDiagnostic): boolean => contract === "compatible facial joins")
      .map(({ node }: IAutoMovieConstructionDiagnostic): string => node), ["lids.right"]);
  });

  test.each(["two", undefined])("is not taken from an archive by a compiler that holds revision %s", (revision: string | undefined): void => {
    const input = {
      type: "skin", id: "body", detail: "draw", human: { type: "human", id: "actor", parameters },
    } as const satisfies IAutoMovieGeneratorInputs["skin"];
    const other: IAutoMovieHumanPartFactories | undefined = revision ? { features: { lids: { ...lids, revision } } } : undefined;
    const shared: ReturnType<typeof AutoMovieCompiler.createSharedStore> = AutoMovieCompiler.createSharedStore({ version: "features" });
    const runs: string[] = [];
    const session = (human: IAutoMovieHumanPartFactories | undefined): AutoMovieCompiler => new AutoMovieCompiler({
      shared, modelFactories: { human },
      observe: (event) => {
        if (event.name === "human.admittedParameters" && (event.type === "execute" || event.type === "reuse"))
          runs.push(event.type);
      },
    });
    const compiler: AutoMovieCompiler = session(factories);
    const same: AutoMovieCompiler = session(factories);
    const next: AutoMovieCompiler = session(other);
    try {
      const saved: ReturnType<typeof compiler.model.product<[typeof input, { type: "skinPreparation" }]>> = compiler.model.product(input, { type: "skinPreparation" });
      assert.ok(saved.success);
      assert.deepEqual(saved.value.parameters.design?.parts?.features, features);
      assert.ok(AutoMovieHumanModel.verifyPreparation(saved.value, AutoMovieCompiler.digest, factories));
      const copy = same.model.product(input, { type: "skinPreparation" });
      assert.ok(copy.success);
      assert.deepEqual(copy.value, saved.value);
      const read: ReturnType<typeof next.model.product<[typeof input, { type: "skinPreparation" }]>> =
        next.model.product(input, { type: "skinPreparation" });
      assert.ok(read.success);
      for (const reader of [compiler, same, next]) {
        const skeleton = reader.model.product(input.human, { type: "skeleton" });
        assert.deepEqual(skeleton.value, saved.value.skeleton);
      }
      assert.deepEqual(runs, ["execute", "reuse", "execute"]);
      assert.equal(read.value.parameters.design?.parts, undefined);
      assert.notEqual(read.value.identity, saved.value.identity);
      assert.deepEqual(read.value.bind, saved.value.bind);
      assert.ok(!AutoMovieHumanModel.verifyPreparation(saved.value, AutoMovieCompiler.digest, other));
      const archive: ReturnType<typeof next.model.archive<"skin">> = next.model.archive("skin", saved.value);
      assert.ok(!archive.success);
      assert.deepEqual(archive.errors.map(({ segments }: typeof archive.errors[number]): (string | number)[] => segments.slice(-3)),
        [["features", 0, revision ? "revision" : "factory"]]);
    } finally {
      next.close();
      same.close();
      compiler.close();
      shared.close();
    }
  });
});
