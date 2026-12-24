import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";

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

test("keeps the measured fingers, teeth and eyeballs and refuses an impossible tooth", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.head.face.eyeGlobe = { diameter: 24.5, pupilDiameter: 3 };
  input.head.face.mouth.dentition = { overbite: -1, upper: { canine: { width: 8 } } };
  const valid: ReturnType<typeof AutoMovieHumanParameters.decode> = AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.ok(valid.success);
  assert.deepEqual(valid.value.parameters, input);
  input.head.face.mouth.dentition.upper!.canine!.width = 0;
  const invalid: ReturnType<typeof AutoMovieHumanParameters.decode> = AutoMovieHumanParameters.decode(JSON.stringify(input));
  assert.equal(invalid.success, false);
  assert.deepEqual(invalid.errors.map(({ path }) => path), ["$.head.face.mouth.dentition.upper.canine.width"]);
});

test("admits independent pigmentation and appearance without losing a fractional expected count", (): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.pigmentation = { melanin: 0.2, eumelaninShare: 0.4, haemoglobin: 0.012, iris: "green" };
  input.appearance = {
    skin: {
      oiliness: 0, wrinkles: 1, seed: 0xffffffff,
      moles: { count: 1.5, diameterMm: 2, contrast: 0.3 },
      marks: {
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

test("rejects undeclared fields, unpaired sites and invalid JSON", (): void => {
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
    assert.equal(result.value, null);
    assert.ok(result.errors.length > 0);
  }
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
