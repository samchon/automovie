import assert from "node:assert/strict";

import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import {
  AutoMovieGeometryPlainContentOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieHumanInput } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanParameters as Human } from "../../index";
import { humanBindFindings } from "./humanBindFindings";
import { verifyHumanPreparation } from "./verifyHumanPreparation";

test("Human design drives both registrations and partial reads without observing paint", (): void => {
  const runs: string[] = [];
  const compiler = new AutoMovieCompiler({
    observe: (event) => {
      if (event.type === "execute") runs.push(event.name);
    },
  });
  const { parameters } = Human.fromRecord({ sex: "female", measures: { stature: 1540 } });
  const subject = {
    type: "human", id: "sketch", parameters, massKg: 55,
    prior: { type: "mass", massKg: 55, ageYears: 34 },
  } as const;
  const read = (human: IAutoMovieHumanInput) => {
    const result = compiler.model.product(
      { type: "skin", id: "skin", human, detail: "draw" }, { type: "skinPreparation" },
    );
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  };
  try {
    const neutral = read(subject);
    const human = { ...subject, parameters: { ...parameters, design: { targets: [
      { name: "headHeight", reference: "stature", ratio: 0.16 },
      { name: "forearmLength", side: "right", mm: 270 },
      { name: "footLength", mm: 245 },
      { name: "inseam", mm: 650 },
    ] } } } as const;
    const shape = read(human);
    assert.equal(shape.parameters.head.height, 1540 * 0.16);
    assert.notEqual(shape.identity, neutral.identity);
    assert.notDeepEqual(shape.skeleton, neutral.skeleton);
    assert.deepEqual(shape.skeleton.bones.map(({ bone }) => bone), neutral.skeleton.bones.map(({ bone }) => bone));
    assert.deepEqual(humanBindFindings(shape), []);
    assert.ok(shape.bind);
    const arm = (lines: typeof shape.skeleton.centerlines, side: "left" | "right"): number => {
      const stations = lines.flatMap((line) => line.stations);
      const elbow = stations.find((station) => station.joints.includes(`${side}LowerArm`))!.position;
      const wrist = stations.find((station) => station.joints.includes(`${side}Hand`))!.position;
      return V.distance(elbow, wrist);
    };
    // Same rigid links in two frames. The calibration gate compares metres at 1e-12.
    for (const side of ["left", "right"] as const)
      assert.ok(nclose(arm(shape.skeleton.centerlines, side), arm(shape.bind, side), 1e-12));
    assert.ok(arm(shape.bind, "right") > arm(neutral.bind!, "right"));
    const skeleton = compiler.model.product(human, { type: "skeleton" });
    assert.deepEqual(skeleton.value, shape.skeleton);
    const measure = compiler.model.product(human, { type: "measure" });
    if (!measure.success) assert.fail(JSON.stringify(measure.errors));
    assert.equal(measure.value.mass, subject.massKg);
    assert.equal(measure.value.footLength, 0.245);
    for (const name of ["footLength", "headRadius", "forearm"] as const)
      assert.equal(compiler.model.product(human, { type: "bodyMeasure", name }).value, measure.value[name]);
    assert.equal(compiler.model.product(human, { type: "tailorMeasurements" }).value?.inseam, 0.65);
    assert.deepEqual(compiler.model.product(human, { type: "anthropometry" }),
      compiler.model.product(subject, { type: "anthropometry" }));
    const digest = AutoMovieGeometryPlainContentOperations.digestPlainContent;
    assert.ok(verifyHumanPreparation(structuredClone(shape), digest));
    assert.equal(verifyHumanPreparation({ ...shape, identity: neutral.identity }, digest), false);
    const painted = read({ ...human, parameters: { ...human.parameters,
      pigmentation: { melanin: 0.2, eumelaninShare: 0.7, haemoglobin: 0.02, iris: "brown" } } });
    assert.deepEqual(painted, shape);
    assert.deepEqual(read(subject), neutral);
    assert.equal(runs.filter((name) => name === "human.admittedParameters").length, 2);
  } finally {
    compiler.close();
  }
});
