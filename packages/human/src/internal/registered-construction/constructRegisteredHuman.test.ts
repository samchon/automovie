import assert from "node:assert/strict";

import type {
  AutoMovieHumanJointName,
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieHumanBodyAnatomy } from "../../generation/anatomy/AutoMovieHumanBodyAnatomy";
import { AutoMovieHumanBodyLaw } from "../../generation/anatomy/AutoMovieHumanBodyLaw";
import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
import { humanBindPaths, humanObservedSkeleton } from "../model/humanObservedSkeleton";
import { M_AVERAGE } from "../test/people/M_AVERAGE";
import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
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
    ...input, construction: { ...input.construction, construction: "cage" },
  }, "human.encodeSkin");
  assert.ok(!cage.success);
  assert.deepEqual(cage.errors.map((error) => error.segments), [
    ["human", "observations"], ["human", "observations"], ["construction"],
  ]);
  assert.match(cage.errors[1]!.expected, /ordered anatomical phases/u);
  assert.match(cage.errors[2]!.expected, /branch ports/u);
});

// Treat a generated survey mean as a synthetic scan. Supply a separate T
// origin so using the display skeleton to seat the bind charts fails.
function survey(): IAutoMovieModelProducts.ISkinPreparation {
  const parameters: IAutoMovieHumanParameters = structuredClone(M_AVERAGE.params);
  parameters.body.anatomy = AutoMovieHumanBodyAnatomy.resolve(parameters);
  const source: ReturnType<typeof AutoMovieHumanBodyLaw.prepare> = AutoMovieHumanBodyLaw.prepare(parameters);
  assert.ok(source.success);
  const native: IAutoMovieHumanInput.IObservation[] = source.value.anatomy.bones.map(
    ({ bone, position, toward }): IAutoMovieHumanInput.IObservation => ({
      joint: bone as AutoMovieHumanJointName,
      source: "survey mean", posture: "bind", frame: "forward-up-left-mm",
      center: { x: position[0], y: position[1], z: position[2] },
      toward: { x: toward[0], y: toward[1], z: toward[2] },
      transverse: { x: 0, y: 0.6, z: 0.8 },
    }),
  );
  const rig: ReturnType<typeof humanObservedSkeleton> = humanObservedSkeleton(native.map(
    (item): IAutoMovieHumanInput.IObservation => ({
      ...item, posture: "T",
      center: { ...item.center, x: item.center.x + 100 },
      toward: { ...item.toward!, x: item.toward!.x + 100 },
    }),
  ));
  const bind: ReturnType<typeof humanBindPaths> = humanBindPaths(native);
  assert.ok(rig.success && bind.success);
  return {
    identity: "synthetic", parameters, skeleton: rig.value, bind: [...bind.value].reverse(),
    construction: { detail: "coordinates", chord: 0.0006, piecesChord: 0.0001 },
  };
}

test("registered head, limb and toe charts share directed rim edges and the original native frames", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = survey();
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

test("a unilateral hand edit cannot reuse the other hand or stale finger landmarks", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = survey();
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
  const input: IAutoMovieModelProducts.ISkinPreparation = survey();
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
