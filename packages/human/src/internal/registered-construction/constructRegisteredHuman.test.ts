import assert from "node:assert/strict";

import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanCalibrationBone,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
} from "@automovie/interface";
import { test } from "vitest";

import { deriveHumanLidMargins } from "../eye-rig/deriveHumanLidMargins";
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
    ...input, construction: { ...input.construction, construction: "cage" },
  }, "human.encodeSkin");
  assert.ok(!cage.success);
  assert.deepEqual(cage.errors.map((error) => error.segments), [
    ["human", "observations"], ["human", "observations"], ["construction"],
  ]);
  assert.match(cage.errors[1]!.expected, /ordered anatomical phases/u);
  assert.match(cage.errors[2]!.expected, /branch ports/u);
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
