import type { AutoMovieVector3Tuple, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_EAR_OWNERS } from "../hair-surface/HUMAN_EAR_OWNERS";
import { resolveHumanHeadCharts } from "../hair-surface/resolveHumanHeadCharts";
import type { IHumanLoftPreset } from "../profile-loft/IHumanLoftPreset";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { createHumanClosedGrid } from "../test/skin-rig/createHumanClosedGrid";
import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";
import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";
import { humanSurfaceOwners } from "./humanSurfaceOwners";
import { registerHumanSkinFace } from "./registerHumanSkinFace";
import { registerHumanSurface } from "./registerHumanSurface";

test("every part takes one owner per side and an unknown or one-sided part is refused", (): void => {
  assert.deepEqual(
    humanSurfaceOwners(["trunk", "globe", "globe.right", "bigtoe", "bigtoe.right", "bigtoeNail", "bigtoeNail.right"]),
    ["trunk", "eye.pocket.mirror", "eye.pocket", "toe.left.1", "toe.right.1", "toe.left.1.nail", "toe.right.1.nail"],
  );
  assert.deepEqual(humanSurfaceOwners(["lipSlit", "mouth.sac"]), ["mouth.slit", "mouth.sac"]);
  assert.deepEqual(
    humanSurfaceOwners(["head", "ear", "ear.right", "crotch", "armpit", "armpit.right", "bigtoeWeb", "bigtoeWeb.right"]),
    ["head.mass", "auricle.left", "auricle.right", "trunk.crotch", "arm.left.pit", "arm.right.pit", "leg.left.web.1", "leg.right.web.1"],
  );
  assert.throws(() => humanSurfaceOwners(["tail"]), /tail/u);
  assert.throws(() => humanSurfaceOwners(["armpit"]), /armpit/u);
  assert.throws(() => humanSurfaceOwners(["arm"]), /arm/u);
  assert.throws(() => humanSurfaceOwners(["trunk", "trunk.right"]), /trunk/u);
});

test("every part of a whole body has an owner", (): void => {
  const digits: string[] = [
    "thumb", "index", "middle", "ring", "pinky", "bigtoe", "indextoe", "middletoe", "ringtoe", "littletoe",
  ];
  const pairs: string[] = [
    "ear", "earFloor", "earFold", "lids", "globe", "nostril", "arm", "armpit", "leg",
    ...digits, ...digits.map((digit) => `${digit}Nail`),
    ...digits.filter((digit) => !["pinky", "littletoe"].includes(digit)).map((digit) => `${digit}Web`),
  ];
  const parts: string[] = [
    "trunk", "crotch", "head", "nose", "noseTip", "lips", "lipSlit", "mouth.sac", ...pairs, ...pairs.map((pair) => `${pair}.right`),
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
    ["ear", "ear.right", "earFloor", "earFloor.right", "earFold", "earFold.right"],
  );
});

test("a finished surface keeps its geometry and seats one globe in each pocket", (): void => {
  const survey: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  // Millimetres left, up and forward, as presets hold their joints.
  const joint = (name: string): AutoMovieVector3Tuple => {
    const { x, y, z } = survey.bind!.flatMap(({ stations }) => stations)
      .find((station) => (station.joints as readonly string[]).includes(name))!.position;
    return [1000 * x, 1000 * y, 1000 * z];
  };
  const joints: IHumanLoftPreset["joints"] = { head: joint("head"), leftEye: joint("leftEye"), rightEye: joint("rightEye") };
  const [side, up, forward] = joints.leftEye!;
  const mark = (x: number, y: number, z: number): AutoMovieVector3Tuple => [x, up + y, forward + z];
  const landmarks: IHumanLoftPreset["landmarks"] = {
    nasion: mark(0, 5, 18), pronasale: mark(0, -35, 38), subnasale: mark(0, -45, 25),
    labraleSuperius: mark(0, -57, 27), stomion: mark(0, -65, 23), labraleInferius: mark(0, -74, 25),
    sublabiale: mark(0, -83, 19), pogonion: mark(0, -98, 20), menton: mark(0, -108, 12), cervical: mark(0, -105, -30),
    endocanthion: mark(side - 15, -1, 8), exocanthion: mark(side + 15, 1, 2), cheilion: mark(25, -65, 12),
    tragion: mark(70, -10, -90), gonion: mark(50, -85, -70),
    vertex: mark(0, 115, -70), opisthocranion: mark(0, 30, -170), eurion: mark(75, 45, -90),
    glabella: mark(0, 25, 20), frontotemporale: mark(52, 35, 2), zygion: mark(64, -20, -40),
    alare: mark(17, -42, 22), palpebraleSuperius: mark(side, 6, 12), palpebraleInferius: mark(side, -5, 12.5),
    superaurale: mark(88, 24, -105), subaurale: mark(74, -38, -98), postaurale: mark(88, 8, -125),
    otobasionSuperius: mark(77, 15, -95), helix: mark(90, -10, -118), mastoid: mark(70, -10, -118),
  };

  const size: number = 24;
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
    positions[3 * v] = (z + 12.5 * Math.cos(yaw) * Math.cos(pitch)) / 1000;
    positions[3 * v + 1] = (y + 12.5 * Math.sin(pitch)) / 1000;
    positions[3 * v + 2] = (-x + 12.5 * Math.sin(yaw) * Math.cos(pitch)) / 1000;
  }
  const built: IRegisteredHumanConstruction.IPacked = registerHumanSurface({
    surface: { positions, indices, owners, parts, normals: new Float64Array(positions.length), charts: new Float64Array(2 * owners.length).fill(0.25) },
    face: registerHumanSkinFace({ joints, landmarks, parts: {} }, { ...joints, jaw: joint("jaw") }, "female"),
    skeleton: survey.skeleton, bind: survey.bind!, sex: "female",
    options: { revision: "synthetic", contact: false },
  });
  assert.equal(built.mesh.positions, positions);
  assert.equal(built.mesh.indices, indices);
  // Each part of the mouth keeps its own owner.
  for (const [row, owner] of [[17, "mouth.slit"], [19, "mouth.sac"]] as const)
    assert.equal(built.mesh.owners[built.mesh.coordinates[3 * (row * size + 5)]!], owner);
  assert.deepEqual([...built.mesh.coordinates.subarray(1, 3)], [0.25, Math.PI / 2]);
  const { eyePieces, faceLandmarks, revision, contact } = built.options;
  assert.deepEqual([revision, contact], ["synthetic", false]);
  assert.deepEqual(eyePieces!.map(({ name }) => name), ["eye.globe.mirror", "eye.globe"]);
  for (const [i, name] of ["leftEye", "rightEye"].entries()) {
    const [x, y, z] = joints[name]!;
    const lateral: number[] = eyePieces![i]!.positions.filter((_, k) => k % 3 === 2);
    const height: number[] = eyePieces![i]!.positions.filter((_, k) => k % 3 === 1);
    // Turned about the gaze through the joint, the globe is centred on it both ways.
    assert.ok(Math.abs((Math.max(...lateral) + Math.min(...lateral)) / 2 + x / 1000) < 1e-9);
    assert.ok(Math.abs((Math.max(...height) + Math.min(...height)) / 2 - y / 1000) < 1e-9);
    assert.ok(Math.max(...eyePieces![i]!.positions.filter((_, k) => k % 3 === 0)) > z / 1000);
  }
  // The teeth, the gums and the tongue lie behind the lips, in the surface's metres.
  assert.equal(built.options.mouthPieces!.length, 5);
  for (const { name, positions: places } of built.options.mouthPieces!)
    for (let i = 0; i < places.length; i += 3) {
      const [ahead, above] = [1000 * places[i]! - forward - 23, 1000 * places[i + 1]! - up + 65];
      assert.ok(ahead < 4 && ahead > -110 && Math.abs(above) < 45, `${name}: ${ahead}, ${above} mm from the stomion`);
    }
  assert.deepEqual(faceLandmarks.stomion, [forward + 23, up - 65, 0].map((value, i) => (i === 2 ? -0 : value)));
});
