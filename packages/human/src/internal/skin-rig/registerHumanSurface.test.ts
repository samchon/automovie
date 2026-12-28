import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import { resolveHumanHeadCharts } from "../hair-surface/resolveHumanHeadCharts";
import type { IHumanFace } from "../profile-loft/face/IHumanFace";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { createHumanClosedGrid } from "../test/skin-rig/createHumanClosedGrid";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SKIN_ACCURACY } from "./HUMAN_SKIN_ACCURACY";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { humanSurfaceOwners } from "./humanSurfaceOwners";
import { registerHumanEye } from "./registerHumanEye";
import { registerHumanSkinFace } from "./registerHumanSkinFace";
import { registerHumanSurface } from "./registerHumanSurface";

test("every part takes one owner per side and an unknown or one-sided part is refused", (): void => {
  assert.deepEqual(
    humanSurfaceOwners(["trunk", "globe", "globe.right", "bigtoe", "bigtoe.right", "bigtoeNail", "bigtoeNail.right"]),
    ["trunk", "eye.pocket.mirror", "eye.pocket", "toe.left.1", "toe.right.1", "toe.left.1.nail", "toe.right.1.nail"],
  );
  assert.deepEqual(humanSurfaceOwners(["lipSlit", "mouth.sac"]), ["mouth.slit", "mouth.sac"]);
  assert.deepEqual(
    humanSurfaceOwners(["head", "ear", "ear.right", "foot", "foot.right"]),
    ["head.mass", "auricle.left", "auricle.right", "leg.left.foot", "leg.right.foot"],
  );
  assert.throws(() => humanSurfaceOwners(["tail"]), /tail/u);
  assert.throws(() => humanSurfaceOwners(["arm"]), /arm/u);
  assert.throws(() => humanSurfaceOwners(["trunk", "trunk.right"]), /trunk/u);
});

test("every part of a whole body has an owner", (): void => {
  const digits: string[] = [
    "thumb", "index", "middle", "ring", "pinky", "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe",
  ];
  const pairs: string[] = [
    "ear", "earHollow", "lids", "globe", "noseWing", "nostril", "arm", "leg", "foot", ...digits, ...digits.map((digit) => `${digit}Nail`),
  ];
  const parts: string[] = [
    "trunk", "head", "nose", "columella", "lips", "lipSlit", "mouth.sac", ...pairs, ...pairs.map((pair) => `${pair}.right`),
  ];
  const owners: string[] = humanSurfaceOwners(parts);
  // A chart is read by its owner's name, so no two parts share one.
  assert.equal(new Set(owners).size, parts.length);
  // The slit and the cavity are one mouth.
  assert.deepEqual(parts.filter((_, i) => HUMAN_MOUTH_LINING_OWNERS.has(owners[i]!)), ["lipSlit", "mouth.sac"]);
  // The hair and the skin read the whole head and both whole ears.
  assert.deepEqual(
    [...resolveHumanHeadCharts(owners)].map((i) => parts[i]).sort(),
    ["head", "trunk"],
  );
  assert.deepEqual(
    parts.filter((_, i) => HUMAN_EAR_OWNERS.has(owners[i]!)).sort(),
    ["ear", "ear.right", "earHollow", "earHollow.right"],
  );
});

function gridRegistration(size: number) {
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  // Millimetres left, up and forward.
  const joint = (name: string): AutoMovieVector3Tuple => {
    const { x, y, z } = survey.bind!.flatMap(({ stations }) => stations)
      .find((station) => (station.joints as readonly string[]).includes(name))!.position;
    return [1000 * x, 1000 * y, 1000 * z];
  };
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = { head: joint("head"), leftEye: joint("leftEye"), rightEye: joint("rightEye") };
  const [side, up, forward] = joints.leftEye!;
  const mark = (x: number, y: number, z: number): AutoMovieVector3Tuple => [x, up + y, forward + z];
  const landmarks: IHumanFace["landmarks"] = {
    nasion: mark(0, 5, 18), pronasale: mark(0, -35, 38), subnasale: mark(0, -45, 25),
    labraleSuperius: mark(0, -57, 27), stomion: mark(0, -65, 23), labraleInferius: mark(0, -74, 25),
    sublabiale: mark(0, -83, 19), pogonion: mark(0, -98, 20), menton: mark(0, -108, 12), cervical: mark(0, -105, -30),
    endocanthion: mark(side - 15, -1, 8), exocanthion: mark(side + 15, 1, 2), cheilion: mark(25, -65, 12),
    tragion: mark(70, -10, -90), gonion: mark(50, -85, -70), vertex: mark(0, 115, -70),
  };
  const right: IHumanFace["right"] = { endocanthion: mark(15 - side, -1, 8), exocanthion: mark(-15 - side, 1, 2) };
  const vermilion: IHumanFace["vermilion"] = {
    upper: [mark(-25, -65, 12), mark(0, -57, 27), mark(25, -65, 12)], lower: [mark(-25, -65, 12), mark(0, -74, 25), mark(25, -65, 12)],
  };

  const { positions, indices } = createHumanClosedGrid(size);
  const parts: string[] = ["head", "globe", "globe.right", "lipSlit", "mouth.sac"];
  const owners: Int32Array = new Int32Array(size * size);
  for (let v = 0; v < owners.length; ++v) {
    const [row, column] = [Math.floor(v / size), v % size];
    if (column >= 3 && column < 9) owners[v] = row >= 2 && row < 7 ? 1 : row >= 9 && row < 14 ? 2 : row >= 16 && row < 21 ? (row < 18 ? 3 : 4) : 0;
    if (owners[v] !== 1 && owners[v] !== 2) continue;
    // The pockets lie on spheres around the eye joints.
    const [x, y, z] = owners[v] === 1 ? joints.leftEye! : joints.rightEye!;
    const [yaw, pitch] = [column, row];
    positions[3 * v] = (z + 12.5 * AutoMovieGeometryMath.cos(yaw) * AutoMovieGeometryMath.cos(pitch)) / 1000;
    positions[3 * v + 1] = (y + 12.5 * AutoMovieGeometryMath.sin(pitch)) / 1000;
    positions[3 * v + 2] = (-x + 12.5 * AutoMovieGeometryMath.sin(yaw) * AutoMovieGeometryMath.cos(pitch)) / 1000;
  }
  const registration: Parameters<typeof registerHumanSurface>[0] = {
    surface: { positions, indices, owners, parts, charts: new Float64Array(2 * owners.length).fill(0.25), notes: [] },
    face: registerHumanSkinFace(
      { landmarks, right, vermilion, mouth: { middle: () => landmarks.stomion[1] } },
      { ...joints, jaw: joint("jaw") }, "female", 1e-4,
    ),
    skeleton: survey.skeleton, bind: survey.bind!, sex: "female",
    options: { revision: "synthetic", contact: false },
  };
  return { survey, registration, landmarks, joints, up, forward };
}

test.each([16, 32])("registration visits only one grid of corners with %i extra strips", (extra) => {
  const size = 24 + extra;
  const { registration, joints } = gridRegistration(size);
  const { indices, owners, charts, positions } = registration.surface;
  const [left, up, forward] = joints.leftEye!;
  const centre: AutoMovieVector3Tuple = [forward / 1000, up / 1000, -left / 1000];
  // Only this triangle penetrates to the axis. All three of its vertices
  // clear the globe and all lie inside the island when it is repainted.
  const triangle: AutoMovieVector3Tuple[] = [
    [centre[0] + 0.005, centre[1] - 0.02, centre[2] - 0.02],
    [centre[0] + 0.005, centre[1] + 0.02, centre[2] - 0.02],
    [centre[0] + 0.005, centre[1], centre[2] + 0.02],
  ];
  for (let v = 0; v < owners.length; ++v)
    if (owners[v] === 1 || owners[v] === 2) positions[3 * v] = centre[0] + 0.05;
  const a = 4 * size + 5;
  [a, a + 1, a + size + 1].forEach((v, i) => positions.set(triangle[i]!, 3 * v));
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const globe = registerHumanEye(HUMAN_SKIN_ACCURACY)(centre, triangle, notes, [0, 1, 2]);
  assert.equal(notes.length, 1);
  assert.match(notes[0]!.detail, /mm through/u);

  const draws: number[] = [];
  const original = owners.slice();
  const sourceCharts = charts.slice();
  for (const island of [false, true, false]) {
    owners.set(original);
    if (island)
      for (let row = 3; row <= 5; ++row)
        owners.fill(0, row * size + 4, row * size + 7);
    const sourceOwners = owners.slice();
    let reads = 0;
    const counted = new Proxy(indices, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    const built = registerHumanSurface({
      ...registration,
      surface: { ...registration.surface, indices: counted },
      preparedMouth: { pieces: [], notes: [] },
    });
    assert.equal(built.mesh.indices, counted);
    assert.equal(built.mesh.positions, positions);
    assert.deepEqual(owners, sourceOwners);
    assert.deepEqual(charts, sourceCharts);
    assert.deepEqual(Int32Array.from(owners, (_, v) => built.mesh.coordinates[3 * v]!), original);
    assert.deepEqual(built.options.diagnostics, notes);
    assert.deepEqual(built.options.eyePieces![0]!.positions, globe.positions);
    if (!island) draws.push(reads);
  }
  assert.ok(draws.every((reads) => reads <= indices.length), JSON.stringify({ draws, corners: indices.length }));
});

test("a finished surface keeps its geometry and seats one globe in each pocket", (): void => {
  const size = 24;
  const { survey, registration, landmarks, joints, up, forward } = gridRegistration(size);
  const { positions, indices } = registration.surface;
  const built: IRegisteredHumanConstruction.IPacked = registerHumanSurface(registration);
  assert.equal(built.mesh.positions, positions);
  // The arms hang in the posture of the surface and stand out in the T posture of the skeleton,
  // so handing on the lines of the skeleton as the bind would lift the wrist by more than 0.3 m.
  const wristOf = (lines: NonNullable<typeof survey.bind>): number =>
    lines.flatMap(({ stations }) => stations).find(({ joints: at }) => at.includes("leftHand"))!.position.y;
  assert.ok(wristOf(built.skeleton.centerlines) - wristOf(built.bind) > 0.3);
  assert.equal(built.bind, survey.bind);
  assert.equal(built.skeleton, survey.skeleton);
  const prior = { node: "surface", contract: "surface drawing", detail: "Earlier skin finding" };
  const dental = { node: "mouth.teeth.lower.left.canine", contract: "lip contact", detail: "Dental finding" };
  const prepared = registerHumanSurface({
    ...registration,
    surface: { ...registration.surface, notes: [prior] },
    preparedMouth: { pieces: built.options.mouthPieces!, notes: [dental] },
  });
  assert.equal(prepared.options.mouthPieces, built.options.mouthPieces);
  assert.deepEqual(prepared.options.diagnostics, [prior, ...built.options.diagnostics!, dental]);
  assert.deepEqual(prepared.mesh, built.mesh);
  assert.equal(built.mesh.indices, indices);
  // Each part of the mouth keeps its own owner.
  for (const [row, owner] of [[17, "mouth.slit"], [19, "mouth.sac"]] as const)
    assert.equal(built.mesh.owners[built.mesh.coordinates[3 * (row * size + 5)]!], owner);
  assert.deepEqual([...built.mesh.coordinates.subarray(1, 3)], [0.25, Math.PI / 2]);
  const { eyePieces, faceLandmarks, revision, contact } = built.options;
  assert.deepEqual([revision, contact], ["synthetic", false]);
  assert.deepEqual(eyePieces!.map(({ name, joint, iris }) => [name, joint, iris?.side]), [
    ["eye.globe.mirror", "leftEye", "left"], ["eye.globe", "rightEye", "right"],
  ]);
  for (const [i, name] of ["leftEye", "rightEye"].entries()) {
    const [x, y, z] = joints[name]!;
    const lateral: number[] = eyePieces![i]!.positions.filter((_, k) => k % 3 === 2);
    const height: number[] = eyePieces![i]!.positions.filter((_, k) => k % 3 === 1);
    // Turned about the gaze through the joint, the globe is centred on it both ways.
    assert.ok(Math.abs((Math.max(...lateral) + Math.min(...lateral)) / 2 + x / 1000) < 1e-9);
    assert.ok(Math.abs((Math.max(...height) + Math.min(...height)) / 2 - y / 1000) < 1e-9);
    assert.ok(Math.max(...eyePieces![i]!.positions.filter((_, k) => k % 3 === 0)) > z / 1000);
  }
  // The teeth, the gums and the tongue lie in the head behind the lips: ahead of the ears,
  // between the root of the nose and the chin, and between both angles of the jaw.
  assert.deepEqual(built.options.mouthPieces!.map(({ name, joint, chain }) => [name, joint, chain]), [
    ["mouth.teeth.upper", "head", undefined], ["mouth.gum.upper", "head", undefined],
    ["mouth.teeth.lower", "jaw", undefined], ["mouth.gum.lower", "jaw", undefined],
    ["mouth.tongue", "jaw", "tongue"],
  ]);
  const { labraleSuperius, tragion, nasion, menton, gonion } = landmarks;
  for (const { name, positions: places } of built.options.mouthPieces!)
    for (let i = 0; i < places.length; i += 3) {
      const [ahead, above, aside] = [places[i]!, places[i + 1]!, places[i + 2]!].map((v) => 1000 * v) as AutoMovieVector3Tuple;
      assert.ok(ahead < labraleSuperius[2] && ahead > tragion[2] && above < nasion[1] && above > menton[1] && Math.abs(aside) < gonion[0],
        `${name}: ${ahead}, ${above}, ${aside} mm`);
    }
  assert.deepEqual(faceLandmarks.stomion, [forward + 23, up - 65, 0]);
  // The borders of the lips run from the left corner to the right one.
  assert.deepEqual(built.options.mouth!.vermilion!.upper.map(([, , right]) => right), [-25, 0, 25]);
});
