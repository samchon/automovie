import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieDressing,
  IAutoMovieHumanConstructionInput,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { afterAll, beforeAll, describe, test } from "vitest";

import { AutoMovieHumanParameters as Human } from "../../index";
import { decodeHumanSkin } from "../skin-rig/archive/decodeHumanSkin";
import { verifyHumanArchive } from "./verifyHumanArchive";

describe("an asymmetric design through the public wearer, posed skin and detached archive", () => {
  const work: string[] = [];
  const count = (name: string): number => work.filter((item) => item === name).length;
  const stance = [{ coordinate: { of: "rightLowerArm", axis: "flexion" }, value: 35 }] as const;
  let compiler: AutoMovieCompiler;
  let skin: IAutoMovieHumanConstructionInput;
  let preparation: IAutoMovieModelProducts.ISkinPreparation;
  let neutral: IAutoMovieModelProducts["wearer"];
  let posed: IAutoMovieModelProducts["wearer"];
  let archive: Uint8Array;

  function wearer(moving: boolean): IAutoMovieModelProducts["wearer"] {
    const dressing: IAutoMovieDressing = {
      type: "dressing", id: "fit", layers: [], wearer: skin,
      ...(moving && { stance }),
    };
    const result = compiler.model.product(dressing, { type: "wearer" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  }

  // Keep lofting, binding and serialization in separate calls under the
  // same time bound. Each call must reuse the preceding stage's result.
  beforeAll(() => {
    compiler = new AutoMovieCompiler({
      observe: (event) => {
        if (event.type === "execute") work.push(event.name);
      },
    });
    const { parameters, massKg } = Human.fromRecord({ sex: "male", measures: { stature: 1790 } });
    skin = {
      // Whose weights and vertices these are shows on few vertices as well as on many.
      type: "skin", id: "surface", detail: "coordinates", accuracy: 0.001,
      human: { type: "human", id: "subject", massKg, parameters: {
        ...parameters, design: { targets: [
          { name: "headHeight", reference: "stature", ratio: 0.14 },
          { name: "forearmLength", side: "right", mm: 281 },
        ] },
      } },
    };
    const request = compiler.model.product(skin, { type: "skinPreparation" });
    if (!request.success) assert.fail(JSON.stringify(request.errors));
    preparation = request.value;
    assert.equal(preparation.parameters.head.height, 1790 * 0.14);
    assert.equal(preparation.parameters.extremities?.arms?.right.forearmLength, 281);
    assert.ok(preparation.bind);
    assert.equal(count("human.skinSurface"), 0);
    neutral = wearer(false);
    // Keep all absent joint and frame names in the setup failure. Later
    // stages need the actual neutral wearer and cannot run after this point.
    const names = preparation.bind.flatMap(({ stations }) =>
      stations.flatMap(({ joints }) => joints));
    const absent = names.filter((joint) => !neutral.joints[joint]);
    const unplaced = names.filter((joint) => !neutral.frames?.[joint]);
    assert.deepEqual({ absent, unplaced }, { absent: [], unplaced: [] },
      JSON.stringify({ absent, unplaced, named: names.length, exposed: Object.keys(neutral.joints).length }));
    for (const line of preparation.bind)
      for (const station of line.stations)
        for (const joint of station.joints) {
          const point = neutral.joints[joint];
          assert.ok(point, joint);
          // The native skin has forward, up and right axes.
          const { x, y, z } = station.position;
          assert.deepEqual(point, { x: z, y, z: -x }, joint);
          // The two inverse transforms use metre-scale binary64 rotations.
          assert.ok(V.distance(neutral.frames![joint]!.position, point) < 1e-9, joint);
        }
    assert.equal(count("human.skinSurface"), 1);
    assert.equal(count("human.boundSkin"), 0);
  }, 120_000);

  beforeAll(() => {
    posed = wearer(true);
    assert.equal(count("human.boundSkin"), 1);
    assert.equal(count("human.skinArchive"), 0);
    // A fitting stance reads the live joints. Its pose supplies the frames.
    assert.equal(posed.frames, undefined);
    const span = ({ joints }: typeof posed): number =>
      V.distance(joints.rightHand!, joints.rightLowerArm!);
    // The same rigid segment in the native and posed frames, in metres.
    assert.ok(Math.abs(span(neutral) - span(posed)) < 1e-12);
    assert.notDeepEqual(posed.joints.rightHand, neutral.joints.rightHand);
    assert.deepEqual(posed.indices, neutral.indices);
  }, 120_000);

  beforeAll(() => {
    const saved = compiler.model.archive("skin", structuredClone(preparation));
    if (!saved.success) assert.fail(JSON.stringify(saved.errors));
    archive = saved.value.archive;
    assert.equal(saved.value.identity, preparation.identity);
    assert.ok(verifyHumanArchive(preparation, archive));
  }, 120_000);

  afterAll(() => compiler.close());

  test("every restored weight and posed vertex belongs to the same edited person", () => {
    // The archive reader validates the index and weight of every influence.
    const restored = decodeHumanSkin(archive, preparation.identity, archive.length);
    assert.equal(restored.revision, preparation.identity);
    assert.deepEqual(restored.bodyMesh.positions, neutral.positions);
    const instance = restored.instantiate();
    try {
      const applied = instance.applyPose({ root: null, values: stance });
      if (!applied.success) assert.fail(JSON.stringify(applied.errors));
      assert.equal(instance.valueOf(stance[0].coordinate), stance[0].value);
      assert.deepEqual(instance.positions(), posed.positions);
      for (const bone of instance.resolvedBones())
        assert.deepEqual(posed.joints[bone.bone], bone.worldPosition, bone.bone);
    } finally {
      instance.dispose();
    }
    const { parameters, massKg } = Human.fromRecord({ sex: "male", measures: { stature: 1790 } });
    const omitted = compiler.model.product({
      ...skin, human: { type: "human", id: "subject", parameters, massKg },
    }, { type: "skinPreparation" });
    if (!omitted.success) assert.fail(JSON.stringify(omitted.errors));
    assert.notEqual(omitted.value.identity, preparation.identity);
    assert.equal(verifyHumanArchive(omitted.value, archive), false);
    assert.equal(count("human.skinSurface"), 1);
    assert.equal(count("human.boundSkin"), 1);
    assert.equal(count("human.posedWearer"), 1);
    assert.equal(count("human.skinArchive"), 1);
  });
});
