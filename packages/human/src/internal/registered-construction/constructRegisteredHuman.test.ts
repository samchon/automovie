import assert from "node:assert/strict";

import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { test } from "vitest";

import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import { readHumanMouthRimSides } from "../skin-rig/readHumanMouthRimSides";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { constructRegisteredHuman } from "./constructRegisteredHuman";
import { registeredHumanBind } from "./registeredHumanBind";

test("missing chart observations and incompatible sampling requests are reported before lofting", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = {
    identity: "synthetic",
    skeleton: { bones: [], centerlines: [], helpers: [] },
    parameters: createHumanParameterExample(),
    construction: {
      detail: "draw", chord: 0.001, piecesChord: 0.001,
      mouth: { chord: 0.001 }, eyeGrid: { globe: { phases: 24 } },
    },
  };
  const result: ReturnType<typeof constructRegisteredHuman> = constructRegisteredHuman(input, "human.skin");
  assert.ok(!result.success);
  const paths: string[] = result.errors.map((error) => error.segments.join("."));
  assert.equal(paths[0], "human.observations");
  assert.ok(paths.includes("human.parameters.body.anatomy.sex"));
  assert.ok(!paths.includes("human.parameters.body.anatomy.stature"));
  assert.deepEqual(paths.slice(-4), [
    "human.parameters.extremities.hands", "human.parameters.extremities.feet", "mouth", "eyeGrid.globe",
  ]);
  const cage: ReturnType<typeof constructRegisteredHuman> = constructRegisteredHuman({
    ...input, construction: { ...input.construction, construction: "cage", grid: {}, chords: { trunk: 0.001 } },
  }, "human.encodeSkin");
  assert.ok(!cage.success);
  assert.deepEqual(cage.errors.map((error) => error.segments.join(".")), [
    ...paths, "chord", "grid", "chords.trunk",
  ]);
  assert.ok(cage.errors.every((error) => error.producer === "human.encodeSkin"));
});

test("registered head, limb and toe charts share directed rim edges and the original native frames", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const result: ReturnType<typeof constructRegisteredHuman> = constructRegisteredHuman(input, "human.skin");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { mesh, frames, options, bind, skeleton } = result.value;
  assert.equal(skeleton, input.skeleton);
  assert.equal(bind, input.bind);
  const hand: IAutoMovieHumanSharedSkeleton.IStation = bind.flatMap((line) => line.stations)
    .find((station) => station.joints.includes("leftHand"))!;
  const wrist: AutoMovieVector3Tuple = options.leftFrames!.get("hand")!.origin;
  assert.equal(wrist[0], hand.position.z * 1000);
  assert.equal(wrist[2], -hand.position.x * 1000);
  assert.ok(wrist[2] < 0 && frames.get("hand")!.origin[2] > 0);
  assert.equal(deriveHumanLidMargins(mesh, options.lidMargins).margins.size, 2);
  const count: number = mesh.positions.length / 3;
  const edges: Map<number, number> = new Map();
  const charts: Set<string> = new Set();
  for (let i = 0; i < mesh.indices.length; i += 3)
    for (let j = 0; j < 3; ++j) {
      const a: number = mesh.indices[i + j]!;
      const b: number = mesh.indices[i + (j + 1) % 3]!;
      assert.ok(a !== b && a >= 0 && b >= 0 && a < count && b < count);
      const owner: string = mesh.owners[mesh.coordinates[3 * a]!]!;
      assert.ok(owner);
      charts.add(owner);
      const edge: number = Math.min(a, b) * count + Math.max(a, b);
      const direction: number = a < b ? 1 : -1;
      const previous: number | undefined = edges.get(edge);
      if (previous !== undefined) assert.equal(previous, -direction);
      edges.set(edge, previous === undefined ? direction : 0);
    }
  for (const unmatched of edges.values()) assert.equal(unmatched, 0);
  for (const side of ["left", "right"])
    for (let toe = 1; toe <= 5; ++toe) assert.ok(charts.has(`toe.${side}.${toe}`));
});

test("one closed cage retains its anatomical paths and ordered lip and lid boundaries", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const result: ReturnType<typeof constructRegisteredHuman> = constructRegisteredHuman({
    ...input,
    construction: { construction: "cage", detail: "coordinates", piecesChord: input.construction.piecesChord },
  }, "human.skin");
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const { mesh, loops, options } = result.value;
  assert.ok(loops);
  // Include the mixed-owner bridge triangles at both thumb openings.
  const arms: number[] = [];
  const owners = new Set(["arm.left", "arm.right", "thumb.left", "thumb.right"]);
  const charts = new Set<number>();
  for (const name of owners) {
    const chart = mesh.owners.indexOf(name);
    assert.ok(chart >= 0, name);
    charts.add(chart);
  }
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const a = mesh.indices[i]!, b = mesh.indices[i + 1]!, c = mesh.indices[i + 2]!;
    if (charts.has(mesh.coordinates[3 * a]!) && charts.has(mesh.coordinates[3 * b]!)
      && charts.has(mesh.coordinates[3 * c]!)) arms.push(a, b, c);
  }
  assert.ok(arms.length > 0);
  const crossing = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions: Array.from(mesh.positions), indices: arms, normals: null, uvs: null, skin: null,
  });
  assert.deepEqual(crossing(mesh.positions).crossings, []);
  const count: number = mesh.positions.length / 3;
  const directed: Set<number> = new Set();
  for (let i = 0; i < mesh.indices.length; i += 3)
    for (let k = 0; k < 3; ++k) {
      const a: number = mesh.indices[i + k]!;
      const b: number = mesh.indices[i + (k + 1) % 3]!;
      assert.ok(a !== b && !directed.has(count * a + b));
      directed.add(count * a + b);
    }
  for (const key of directed)
    assert.ok(directed.has((key % count) * count + Math.floor(key / count)));
  assert.equal(count - directed.size / 2 + mesh.indices.length / 3, 2);
  for (const [name, loop] of Object.entries(loops))
    for (let i = 1; i < loop.length; ++i) assert.ok(directed.has(loop[i - 1]! * count + loop[i]!), name);
  assert.equal(deriveHumanLidMargins(mesh, options.lidMargins).margins.size, 2);
  assert.equal(loops["nose.base"]!.length, 28);
  assert.ok(mesh.owners.includes("nose.lobule"));
  for (const side of ["left", "right"]) {
    assert.ok(mesh.owners.includes(`nose.ala.${side}`));
    assert.equal(loops[`nose.nostril.${side}`]!.length, 16);
    const upper: Int32Array = loops[`eyelid.upper.posterior.${side}`]!;
    const lower: Int32Array = loops[`eyelid.lower.posterior.${side}`]!;
    assert.equal(upper[0], lower[0]);
    assert.equal(upper.at(-1), lower.at(-1));
    assert.equal(upper.length + lower.length - 2, loops[`eye.${side}.posterior`]!.length);
    assert.ok(mesh.positions[3 * upper[0]! + 2]! * (side === "left" ? -1 : 1) > 0);
    for (let i = 1; i <= 5; ++i) assert.equal(loops[`toe.${side}.${i}`]!.length, 16);
  }
  const crease: Map<number, number> = new Map();
  const signs: Int8Array = readHumanMouthRimSides(mesh.indices, mesh.coordinates, mesh.owners, crease);
  const lip: Int32Array = loops["lip.wet"]!;
  assert.equal(crease.size, lip.length);
  assert.equal(signs[lip[0]!], 1);
  assert.equal(signs[lip[lip.length / 2]!], -1);
});

test("a unilateral hand edit cannot reuse the other hand or stale finger landmarks", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const hands: NonNullable<NonNullable<IAutoMovieHumanParameters["extremities"]>["hands"]> =
    input.parameters.extremities!.hands!;
  const result: ReturnType<typeof constructRegisteredHuman> = constructRegisteredHuman({
    ...input,
    parameters: {
      ...input.parameters,
      extremities: {
        ...input.parameters.extremities,
        hands: { ...hands, left: { ...hands.left, handLength: 185 } },
      },
    },
  }, "human.encodeSkin");
  assert.ok(!result.success);
  assert.ok(result.errors.some((error) => error.reason.includes("leftMiddle")));
  assert.ok(result.errors.every((error) => error.segments[0] === "bind" && !error.reason.includes("right")));
});

test("a bind keeps the survey atlas and jaw independently of the T translation", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const observations: IAutoMovieHumanSharedSkeleton.ILine[] = input.bind!.map((line) => ({
    ...line,
    stations: line.stations.map((station) => station.joints.includes("atlas") || station.joints.includes("jaw")
      ? { ...station, position: { x: 0, y: station.joints.includes("jaw") ? 1.5 : 1.25, z: 0.125 } }
      : station),
  }));
  const result: ReturnType<typeof registeredHumanBind> = registeredHumanBind(
    input.skeleton, observations, new Map(), "human.skin",
  );
  assert.ok(result.success);
  const marks: Map<string, IAutoMovieHumanCalibrationBone> = new Map(result.value.map((item) => [item.bone, item]));
  assert.deepEqual(marks.get("atlas")!.position, [125, 1250, 0]);
  assert.deepEqual(marks.get("jaw")!.position, [125, 1500, 0]);
  assert.equal(marks.get("leftUpperArm")!.parent, "leftScapula");
  assert.equal(marks.get("leftUpperArm")!.position, marks.get("leftScapula")!.position);
});
