import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { HUMAN_AVERAGE_PARAMETERS } from "./HUMAN_AVERAGE_PARAMETERS";

test("an authored abdominal layer survives replay without inventing the other one", (): void => {
  const input = createHumanParameterExample();
  const legacy = AutoMovieHumanParameters.admit(input);
  assert.ok(legacy.success);
  const oldIdentity = JSON.stringify({ schema: 2, parameters: legacy.value.parameters });
  assert.equal(legacy.value.identity, oldIdentity);
  const replay = AutoMovieHumanParameters.restore(oldIdentity);
  assert.ok(replay.success);
  assert.equal(replay.value.identity, oldIdentity);
  input.body.anatomy.rectusAbdominisThickness = 14;
  const saved = AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.ok(saved.success);
  const restored = AutoMovieHumanParameters.restore(saved.value.identity);
  assert.ok(restored.success);
  assert.equal(restored.value.parameters.body.anatomy.rectusAbdominisThickness, 14);
  assert.equal(Object.hasOwn(restored.value.parameters.body.anatomy, "abdominalSubcutaneousFatThickness"), false);
  input.body.anatomy.abdominalSubcutaneousFatThickness = 28;
  const both = AutoMovieHumanParameters.admit(input);
  assert.ok(both.success);
  assert.notEqual(both.value.identity, saved.value.identity);
  const overflow = AutoMovieHumanParameters.decode(JSON.stringify(input)
    .replace('"abdominalSubcutaneousFatThickness":28', '"abdominalSubcutaneousFatThickness":1e309'));
  assert.ok(!overflow.success && overflow.value);
  assert.deepEqual(overflow.errors.map(({ path }) => path), ["$.body.anatomy.abdominalSubcutaneousFatThickness"]);
  assert.equal(overflow.value.identity, saved.value.identity);
});

test("keeps the measured folds and bowl on their own side across a neutral save", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  Object.assign(input.head.earPair.left, {
    attachmentDrop: 12, lobuleLength: 21, conchaLength: 25, conchaBreadth: 18,
    conchaDepth: 9, helixWidth: 3, antihelixWidth: 4, scaphaWidth: 3.5, plateThickness: 3.4,
  });
  const admitted = AutoMovieHumanParameters.admit(input);
  assert.ok(admitted.success);
  const restored = AutoMovieHumanParameters.restore(admitted.value.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.parameters.head.earPair, input.head.earPair);
  assert.equal(Object.hasOwn(restored.value.parameters.head.earPair.right, "conchaDepth"), false);
  input.head.earPair.left.conchaDepth = 0;
  assert.equal(AutoMovieHumanParameters.admit(input).success, false);
});

test("keeps the measured fingers, teeth and eyeballs and reports an impossible tooth", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.head.face.eyeGlobe = { left: { diameter: 24.5, pupilDiameter: 3 }, right: { axialLength: 26 } };
  input.head.face.mouth.dentition = { overbite: -1, upper: { canine: { width: 8 } } };
  const valid: ReturnType<typeof AutoMovieHumanParameters.decode> = AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.ok(valid.success);
  assert.deepEqual(valid.value.parameters, input);
  input.head.face.mouth.dentition.upper!.canine!.width = 0;
  const invalid: ReturnType<typeof AutoMovieHumanParameters.decode> = AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.equal(invalid.success, false);
  assert.deepEqual(invalid.errors.map(({ path }) => path), ["$.head.face.mouth.dentition.upper.canine.width"]);
});

test("admits independent pigmentation and appearance with marks put at a place", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.pigmentation = { melanin: 0.2, eumelaninShare: 0.4, haemoglobin: 0.012, iris: "green" };
  input.appearance = {
    skin: {
      oiliness: 0, wrinkles: 1, seed: 0xffffffff,
      marks: {
        mole: { amount: 0, placed: [{ at: { joint: "head", toward: { x: 1, y: -0.2, z: 0.3 } }, sizeMm: 2.5 }] },
        own: [{ amount: 0.5, blood: 0.02, sites: { neck: 1 } }],
        freckle: { amount: 0 }, vitiligo: { amount: 1, seed: 0, sizeMm: 200, contrast: 0.5, sites: { hands: 1, feet: 0 } },
      },
      flush: 0, eyeShade: 1, pores: 0.25,
    },
    hair: {
      style: "bob", color: "black", length: 170, curl: "III", hairline: "round", density: 80, lift: 24, recession: -4.5,
    },
    browPair: { left: { color: "red", density: 0 }, right: { color: "gray" } },
    lashPair: { left: { color: "black", length: 0 }, right: { color: "black", length: 12 } },
    underwear: { bottom: "briefs", top: "bra", color: "#A0b1c2" },
  };
  const valid: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.ok(valid.success);
  assert.deepEqual(valid.value.parameters, input);
  input.appearance.skin.paint = {
    base: { r: 0, g: 1, b: 0, a: null, hex: "#00ff00" },
    undertone: { r: 0, g: 0, b: 1, a: 0.25, hex: null },
    patterns: [{
      at: { owner: "arm.left", station: 0.5, phase: -Math.PI }, across: ["wrist.left"],
      widthMm: 6, heightMm: 4, angle: 1, reliefMm: 0.5, repeat: { seed: 713, density: 0.2 },
    }],
  };
  const admitted = AutoMovieHumanParameters.admit(input);
  assert.ok(admitted.success);
  const replay = AutoMovieHumanParameters.restore(admitted.value.identity);
  assert.ok(replay.success);
  assert.deepEqual(replay.value.parameters, input);
  assert.ok(Object.isFrozen(replay.value.parameters.appearance!.skin.paint!.patterns![0]!.repeat));
  const malformed: IAutoMovieHumanParameters = structuredClone(input);
  Object.assign(malformed.appearance!.skin.paint!.patterns![0]!.at, { part: "arm.right" });
  const unknown = AutoMovieHumanParameters.decode(JSON.stringify(malformed));
  assert.equal(unknown.success, false);
  assert.deepEqual(unknown.errors.map(({ path }) => path), ["$.appearance.skin.paint.patterns[0].at.part"]);
  input.appearance.skin.marks!.vitiligo = { amount: 1.5, sizeMm: 0, sites: { hands: 2 } };
  input.appearance.skin.pores = -1;
  input.appearance.skin.seed = 0.5;
  input.appearance.underwear.color = "#abz123";
  input.pigmentation.melanin = 0.51;
  const invalid: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.equal(invalid.success, false);
  assert.deepEqual(invalid.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.appearance.skin.seed", "$.appearance.skin.marks.vitiligo.amount", "$.appearance.skin.marks.vitiligo.sizeMm",
    "$.appearance.skin.marks.vitiligo.sites.hands", "$.appearance.skin.pores", "$.appearance.underwear.color", "$.pigmentation.melanin",
  ]);
});

test("isolates a generation and preserves omission through a JSON reload", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  const first: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.ok(first.success);
  input.head.earPair.left.length = 63;
  input.body.anatomy.sex = "female";
  const second: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.ok(second.success);
  assert.notEqual(second.value.identity, first.value.identity);
  const stored: Readonly<IAutoMovieHumanParameters> = first.value.parameters;
  assert.equal(stored.head.earPair.left.length, 62);
  assert.equal(stored.head.earPair.right.length, 61);
  assert.equal(Object.hasOwn(stored.body.anatomy, "sex"), false);
  assert.ok(Object.isFrozen(stored.head.earPair.left));
  const restored: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(first.value.identity);
  assert.ok(restored.success);
  assert.deepEqual(restored.value, first.value);
  assert.notEqual(restored.value.parameters.head, stored.head);
  const reordered: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(
      JSON.stringify({ head: stored.head, body: stored.body }),
    );
  assert.ok(reordered.success);
  assert.equal(reordered.value.identity, first.value.identity);
  const saved: Record<string, unknown> = JSON.parse(first.value.identity);
  assert.equal(Object.hasOwn(saved, "policy"), false);
  const incompatible: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(
      JSON.stringify({ ...saved, schema: Number(saved.schema) + 1 }),
    );
  assert.equal(incompatible.success, false);
  assert.equal(incompatible.errors[0]!.path, "$.schema");
  assert.equal(AutoMovieHumanParameters.restore(JSON.stringify(stored)).success, false);
  assert.equal(AutoMovieHumanParameters.decode(first.value.identity).success, false);
  for (const json of [JSON.stringify(stored), first.value.identity]) {
    const opened: ReturnType<typeof AutoMovieHumanParameters.decode> =
      AutoMovieHumanParameters.decode(json, "auto");
    assert.ok(opened.success);
    assert.equal(opened.value.identity, first.value.identity);
  }
  for (const json of [{ parameters: stored }, { ...saved, schema: -1 }, { ...saved, extra: 1 }])
    assert.equal(AutoMovieHumanParameters.decode(JSON.stringify(json), "auto").success, false);
});

test("reports undeclared fields, unpaired sites and invalid JSON, and reads every record", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  for (const text of [
    "{", "null", "[]", "{}", JSON.stringify({ ...input, pose: {} }),
    JSON.stringify({ ...input, head: { ...input.head, earPair: { left: input.head.earPair.left } } }),
    JSON.stringify({ ...input, body: { anatomy: { sex: "constructor" } } }),
    JSON.stringify({ ...input, body: { anatomy: { shape: [1, 2, 3] } } }),
    JSON.stringify(input).replace("1800", "1e309"),
    JSON.stringify(input).replace("1800", '"1800"'),
    JSON.stringify(input).replace("1800", "null"),
    JSON.stringify(input).replace("1800", '1800,"__proto__":{}'),
  ]) {
    const result: ReturnType<typeof AutoMovieHumanParameters.decode> =
      AutoMovieHumanParameters.decode(text);
    assert.equal(result.success, false);
    assert.ok(result.errors.length > 0);
    if (!text.startsWith("{") || text === "{") {
      assert.equal(result.value, null);
      continue;
    }
    assert.ok(result.value);
    const again: ReturnType<typeof AutoMovieHumanParameters.decode> =
      AutoMovieHumanParameters.decode(result.value.identity, "auto");
    assert.ok(again.success);
    assert.equal(again.value.identity, result.value.identity);
  }
});

test.each(["raw", "auto"] as const)("an overflowing decimal in %s input leaves other observations and a reusable identity", (format) => {
  const source = createHumanParameterExample();
  const parameters = { ...source, body: { anatomy: { ...source.body.anatomy, hipForward: -31, cervicaleForward: Number.MAX_VALUE } } };
  const text = JSON.stringify(format === "raw" ? parameters : { schema: 2, parameters })
    .replace('"hipForward":-31', '"hipForward":-1e309').replace('"length":185', '"length":1e309');
  const read = AutoMovieHumanParameters.decode(text, format);
  assert.equal(read.success, false);
  assert.ok(read.value);
  const base = format === "raw" ? "$" : "$.parameters";
  assert.deepEqual(read.errors.map(({ kind, path, reason }) => [kind, path, reason]), [
    ["measurement", base + ".body.anatomy.hipForward", "Observation outside its declared domain."],
    ["measurement", base + ".head.length", "Observation outside its declared domain."],
  ]);
  assert.equal(read.value.parameters.body.anatomy.hipForward, undefined);
  assert.equal(read.value.parameters.body.anatomy.cervicaleForward, Number.MAX_VALUE);
  assert.ok(read.value.parameters.head.length > 0);
  const again = AutoMovieHumanParameters.decode(read.value.identity, "auto");
  assert.ok(again.success);
  assert.equal(again.value.identity, read.value.identity);
});

test("checks unaffected observations through missing groups before sorted unknown fields", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  const text: string = JSON.stringify({
    z: true,
    head: {
      ...input.head, nasalBridgeLength: 22, tragionNasionDepth: 70, tragionGnathionDepth: 190,
      face: { ...input.head.face, nose: null, z: true, a: false },
    },
    body: { anatomy: {
      z: {}, waistBreadth: 300, waistDepth: 200, waistCircumference: 700,
      stature: "1700", A: [], a: "value",
    } },
    a: null,
  });
  const result: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(text);
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map((error: IAutoMovieHumanError): string => error.path), [
    "$.body.anatomy.stature", "$.body.anatomy.waistCircumference",
    "$.body.anatomy.A", "$.body.anatomy.a", "$.body.anatomy.z",
    "$.head.tragionGnathionDepth", "$.head.face.nose", "$.head.face.a",
    "$.head.face.z", "$.a", "$.z",
  ]);
});

test("keeps geometric findings rooted in a saved document", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  const source: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(input);
  assert.ok(source.success);
  input.head.nasalBridgeLength = 29;
  const saved: Record<string, unknown> = JSON.parse(source.value.identity);
  const result: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(JSON.stringify({ ...saved, parameters: input }));
  assert.equal(result.success, false);
  assert.equal(result.errors[0]!.path, "$.parameters.head.nasalBridgeLength");
  const independent: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(JSON.stringify({ ...saved, parameters: input, extra: true }));
  assert.equal(independent.success, false);
  assert.deepEqual(
    independent.errors.map((error: IAutoMovieHumanError): string => error.path),
    ["$.parameters.head.nasalBridgeLength", "$.extra"],
  );
  const extra: ReturnType<typeof AutoMovieHumanParameters.restore> =
    AutoMovieHumanParameters.restore(JSON.stringify({ ...saved, policy: 2 }));
  assert.equal(extra.success, false);
  assert.equal(extra.errors[0]!.path, "$.policy");
});

test("leaves out what cannot be read and takes the average where a field is required", (): void => {
  const { head }: IAutoMovieHumanParameters = createHumanParameterExample();
  const result: ReturnType<typeof AutoMovieHumanParameters.decode> = AutoMovieHumanParameters.decode(JSON.stringify({
    body: { anatomy: { sex: "female", stature: "1700", waistDepth: 200, shape: 1 } },
    head: { ...head, face: { ...head.face, nose: null }, earPair: { left: head.earPair.left } },
    // No survey states how oily the skin of an average person is, so the skin cannot be completed.
    appearance: { skin: { oiliness: "much", wrinkles: 0 } },
    pigmentation: { melanin: 0.9, eumelaninShare: 1, haemoglobin: 0.01, iris: "brown" },
  }));
  assert.equal(result.success, false);
  assert.ok(result.value);
  const { parameters }: AutoMovieHumanParameters.IAdmission = result.value;
  const { head: average }: IAutoMovieHumanParameters = HUMAN_AVERAGE_PARAMETERS.female;
  assert.deepEqual(parameters.body.anatomy, { sex: "female", waistDepth: 200 });
  assert.deepEqual(parameters.head.face.nose, average.face.nose);
  assert.deepEqual(parameters.head.earPair.left, head.earPair.left);
  assert.deepEqual(parameters.head.earPair.right, average.earPair.right);
  assert.equal(parameters.appearance, undefined);
  assert.equal(parameters.pigmentation?.melanin, 0.5);
});

test("reads the person of another schema beside its finding", (): void => {
  const source: ReturnType<typeof AutoMovieHumanParameters.admit> =
    AutoMovieHumanParameters.admit(createHumanParameterExample());
  assert.ok(source.success);
  const text: string = JSON.stringify({ ...JSON.parse(source.value.identity), schema: -1 });
  const result: ReturnType<typeof AutoMovieHumanParameters.decode> = AutoMovieHumanParameters.decode(text, "auto");
  assert.equal(result.success, false);
  assert.deepEqual(result.errors.map(({ path }) => path), ["$.schema"]);
  assert.deepEqual(result.value, source.value);
  assert.equal(AutoMovieHumanParameters.restore(text).value, null);
});

test("migrates schema version 1 skin marks and flat eyeball measures while flagging footAssembly", (): void => {
  const base: IAutoMovieHumanParameters = createHumanParameterExample();
  const v1: Record<string, unknown> = {
    schema: 1,
    parameters: {
      ...base,
      head: {
        ...base.head,
        face: {
          ...base.head.face,
          eyeGlobe: { diameter: 24.5, pupilDiameter: 3 },
        },
      },
      extremities: {
        footAssembly: "joined",
      },
      appearance: {
        skin: {
          oiliness: 0.2,
          wrinkles: 0.1,
          freckles: { density: 7, diameterMm: 3, contrast: 0.6 },
          moles: { count: 20, diameterMm: 2, contrast: 0.8 },
          acne: { density: 0.35, diameterMm: 4, severity: 0.5 },
        },
        hair: { style: "short", color: "black", length: 30, curl: "II", hairline: "round" },
        browPair: { left: { color: "black" }, right: { color: "black" } },
        lashPair: { left: { color: "black", length: 6 }, right: { color: "black", length: 6 } },
        underwear: { bottom: "briefs", top: "none", color: "#334455" },
      },
    },
  };
  const decoded: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(JSON.stringify(v1), "auto");
  assert.equal(decoded.success, false);
  assert.deepEqual(decoded.errors.map(({ path }) => path), [
    "$.schema",
    "$.parameters.extremities.footAssembly",
  ]);
  assert.ok(decoded.value);
  assert.deepEqual(decoded.value.parameters.head.face.eyeGlobe, {
    left: { diameter: 24.5, pupilDiameter: 3 },
    right: { diameter: 24.5, pupilDiameter: 3 },
  });
  assert.deepEqual(decoded.value.parameters.appearance?.skin.marks, {
    freckle: { amount: 0.5, sizeMm: 3, contrast: 0.6 },
    mole: { amount: 0.05, sizeMm: 2, contrast: 0.8 },
    blemish: { amount: 0.5, sizeMm: 4, contrast: 0.5 },
  });
  const roundTrip: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(decoded.value.identity, "auto");
  assert.ok(roundTrip.success);
  assert.equal(roundTrip.value.identity, decoded.value.identity);
});

test("reports a named finding when a schema version 1 skin mark density saturates version 2 full population", (): void => {
  const base: IAutoMovieHumanParameters = createHumanParameterExample();
  const v1: Record<string, unknown> = {
    schema: 1,
    parameters: {
      ...base,
      appearance: {
        skin: {
          oiliness: 0.2,
          wrinkles: 0.1,
          freckles: { density: 28, diameterMm: 3, contrast: 0.6 },
          acne: { density: 3.5, diameterMm: 4, severity: 0.5 },
        },
        hair: { style: "short", color: "black", length: 30, curl: "II", hairline: "round" },
        browPair: { left: { color: "black" }, right: { color: "black" } },
        lashPair: { left: { color: "black", length: 6 }, right: { color: "black", length: 6 } },
        underwear: { bottom: "briefs", top: "none", color: "#334455" },
      },
    },
  };
  const decoded: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(JSON.stringify(v1), "auto");
  assert.equal(decoded.success, false);
  assert.deepEqual(decoded.errors.map(({ path }) => path), [
    "$.schema",
    "$.parameters.appearance.skin.freckles.density",
    "$.parameters.appearance.skin.acne.density",
  ]);
  assert.equal(decoded.errors[1]!.kind, "measurement");
  assert.equal(decoded.errors[1]!.value, 28);
  assert.equal(decoded.errors[2]!.kind, "measurement");
  assert.equal(decoded.errors[2]!.value, 3.5);
  assert.ok(decoded.value);
  assert.deepEqual(decoded.value.parameters.appearance?.skin.marks, {
    freckle: { amount: 1, sizeMm: 3, contrast: 0.6 },
    blemish: { amount: 1, sizeMm: 4, contrast: 0.5 },
  });
  const roundTrip: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(decoded.value.identity, "auto");
  assert.ok(roundTrip.success);
});

test("reports named findings when a deciduous dentition supplies premolar overrides or missing entries", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.head.face.mouth.dentition = {
    set: "deciduous",
    upper: { firstPremolar: { width: 7 } },
    missing: ["upper.left.secondPremolar"],
  };
  const decoded: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.equal(decoded.success, false);
  assert.deepEqual(decoded.errors.map(({ path }) => path), [
    "$.head.face.mouth.dentition.upper.firstPremolar",
    "$.head.face.mouth.dentition.missing[0]",
  ]);
  assert.ok(decoded.value);
  assert.equal(decoded.value.parameters.head.face.mouth.dentition?.set, "deciduous");
  const roundTrip: ReturnType<typeof AutoMovieHumanParameters.decode> =
    AutoMovieHumanParameters.decode(decoded.value.identity, "auto");
  assert.ok(roundTrip.success);
});
