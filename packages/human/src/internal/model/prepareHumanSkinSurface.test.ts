import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieConstructionDiagnostic, IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bareHumanParameters } from "../../executable/capture/bareHumanParameters";
import { longestHumanShapeEdge } from "../../executable/capture/longestHumanShapeEdge";
import { HUMAN_CAST } from "../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyPrepare } from "../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { HUMAN_MEASURE_PLANES } from "../measure-landmarks/HUMAN_MEASURE_PLANES";
import type { IHumanSkinSketch } from "../profile-loft/IHumanSkinSketch";
import type { IHumanSurface } from "../profile-loft/IHumanSurface";
import { prepareHumanHeadMap } from "../profile-loft/face/prepareHumanHeadMap";
import type { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { HUMAN_SURFACE_PARTS } from "../skin-rig/HUMAN_SURFACE_PARTS";
import { smoothSkinNormals } from "../skin-rig/smoothSkinNormals";
import { trimHumanSkin } from "../skin-rig/trimHumanSkin";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { inspectHumanLoftEffects } from "../test/stage-witness/inspectHumanLoftEffects";
import { inspectHumanStageMesh } from "../test/stage-witness/inspectHumanStageMesh";
import { slicePhysicalPlane } from "../test/stage-witness/inspectHumanStageSection";
import { layHumanHeadLayout } from "./layHumanHeadLayout";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";
import { readHumanSkinJoints } from "./readHumanSkinJoints";

// Keep the exact input to the production join. Inspect the finished
// surface without redrawing the subject or trusting the vertex labels.
function observeAssembly() {
  let drawing: ReturnType<typeof sketchHumanSkin> | undefined;
  let lining: IHumanSkinSketch | undefined;
  let composed: Omit<IHumanSurface, "normals"> | undefined;
  let clearance: readonly IAutoMovieConstructionDiagnostic[] | undefined;
  const observe: NonNullable<prepareHumanSkinSurface.IRequest["observe"]> = (name, construct) => {
    const result = construct();
    if (name === "human.sketchSkin") drawing = result as ReturnType<typeof sketchHumanSkin>;
    if (name === "human.oralLining") lining = result as IHumanSkinSketch;
    if (name === "human.buildSurface") composed = result as Omit<IHumanSurface, "normals">;
    if (name === "human.sealedClearance") {
      assert.ok(composed);
      assert.equal(clearance, undefined, "only one refit per seal");
      clearance = result as readonly IAutoMovieConstructionDiagnostic[];
    }
    return result;
  };
  return {
    observe,
    inspect(surface: Extract<ReturnType<typeof prepareHumanSkinSurface>, { success: true }>["value"], accuracy: number) {
      assert.ok(drawing && lining && composed && composed.pairedLipMargins && clearance);
      assert.equal(surface.options.accuracy, accuracy);
      const expected = [...composed.notes, ...clearance];
      const delivered = surface.options.diagnostics ?? [];
      const begin = expected.length ? delivered.indexOf(expected[0]!) : 0;
      assert.ok(begin >= 0);
      assert.deepEqual(delivered.slice(begin, begin + expected.length), expected);
      const trimmed = trimHumanSkin(surface.mesh, "geometry");
      const normals = smoothSkinNormals(trimmed.positions, trimmed.indices);
      const mesh = { ...trimmed, normals };
      const failures = inspectHumanLoftEffects({ ...drawing.sketches, "mouth.sac": lining }, mesh, accuracy);
      const report = inspectHumanStageMesh("sealedTrimmed", mesh, {
        expectedComponents: 1, expectedEuler: 2, boundaries,
      });
      assert.deepEqual({
        construction: surface.options.diagnostics?.filter(({ node }) => node === "skin") ?? [],
        geometry: report.findings,
        sections: failures,
      }, { construction: [], geometry: [], sections: [] });
      // Registration relabels openings. Every retained physical point,
      // triangle and path still belongs to the same sealed drawing.
      assert.deepEqual(mesh.positions, Array.from(composed.positions));
      assert.deepEqual(mesh.indices, Array.from(composed.indices));
      assert.deepEqual(mesh.boundaries, composed.boundaries);
      assert.deepEqual(mesh.openBoundaries, composed.openBoundaries);
      return mesh;
    },
  };
}

const boundaries = [
  ...["jaw", "neck", "throat", "lip.upper", "lip.lower", "slit.upper", "slit.lower", "floor"].map(
    (name) => ({ name, side: "midline" as const, closed: ["neck", "jaw", "throat"].includes(name) }),
  ),
  ...["index", "middle", "ring", "bigtoe", "indextoe", "middletoe", "ringtoe"].flatMap((name) => [
    { name: name + ".web", side: "left" as const, closed: false },
    { name: name + ".web.right", side: "right" as const, closed: false },
  ]),
  ...["shoulder", "acromion", "deltoid", "wrist", "palmWrist", "knuckle", "palm",
    "hip", "thigh", "lowerThigh", "knee", "lowerPatella", "tibialTuberosity", "calf", "ankle",
    "lid.front", "lid.back", "lid.crease", "alar", "nostril", "concha", "earCanal"].flatMap((name) => [
    { name, side: "left" as const, closed: true },
    { name: name + ".right", side: "right" as const, closed: true },
  ]),
];

test("the direct surface rejects invalid accuracy before drawing", () => {
  const input = createRegisteredHumanSurvey();
  for (const accuracy of [0, -1, NaN, Infinity]) {
    const result = prepareHumanSkinSurface.shell({ ...input, construction: { accuracy } }, {
      observe: (stage) => assert.fail(`Started ${stage} with invalid accuracy.`),
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ segments }) => segments), [["accuracy"]]);
  }
});

test("a preparation without a needed bind station is refused", (): void => {
  const input: IAutoMovieModelProducts.ISkinPreparation = createRegisteredHumanSurvey();
  const kinds = (result: ReturnType<typeof prepareHumanSkinSurface>): unknown[] =>
    result.success ? [] : result.errors.map(({ kind, segments, value }) => [kind, segments, value]);

  const { bind, ...loose } = input;
  assert.ok(bind);
  for (const none of [loose, { ...loose, bind: [] }])
    assert.deepEqual(kinds(prepareHumanSkinSurface(none)), [["unsupported", ["human", "observations"], null]]);
  const [first] = bind;
  assert.deepEqual(kinds(prepareHumanSkinSurface({ ...loose, bind: bind.slice(1) })), [["reference", ["bind"], first!.id]]);
});

test.each(["averageMan", "smallWoman"] as const)("the %s seat and fold survive the final hip join", (id) => {
  const input = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE[id]);
  const read = readHumanSkinJoints(input.bind!, "human.skin");
  assert.ok(read.success);
  const joints = read.value;
  const body = humanBodyAnatomyPrepare(input.parameters, undefined, "measures");
  const surface = prepareHumanSkinSurface.shell(input);
  if (!surface.success) assert.fail(JSON.stringify(surface.errors));
  const { positions, indices } = trimHumanSkin(surface.value.mesh, "geometry");
  // Recut triangles in the same planes as the independent sketch controls
  // in sketchHumanBody.hip. No owner, chart or saved seat row chooses a hit.
  function section(height: number) {
    const lines = slicePhysicalPlane(positions, indices, {
      origin: [0, height / 1000, 0], normal: [0, 1, 0],
      uAxis: [0, 0, -1], vAxis: [1, 0, 0],
    });
    return (share: number) => {
      const column = share * body.hipBreadth / 2000;
      const depths: number[] = [];
      for (const [x, z, next, on] of lines)
        if ((x <= column) !== (next <= column))
          depths.push(1000 * (z + (column - x) / (next - x) * (on - z)));
      assert.ok(depths.length >= 2, `${id} has no section at ${column} m, ${height} mm`);
      return { back: Math.min(...depths), front: Math.max(...depths) };
    };
  }
  const seat = section(body.buttockHeight);
  const above = section(body.buttockHeight + 40);
  const fold = section(HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1]);
  for (const sign of [-1, 1]) {
    const depth = (cut: typeof seat) => cut(0).back -
      Math.min(...[0.2, 0.3, 0.4, 0.5].map((share) => cut(sign * share).back));
    const recess = (share: number) => fold(sign * share).back - seat(sign * share).back;
    assert.ok(depth(seat) > body.hipBreadth / 12, `${id} side ${sign}: cleft ${depth(seat)} mm`);
    assert.ok(depth(above) > depth(seat) / 2, `${id} side ${sign}: sacrum ${depth(above)} mm`);
    assert.ok(recess(0.8) < 0.4 * recess(0.35), `${id} side ${sign}: fold ${recess(0.8)} / ${recess(0.35)} mm`);
  }
  const drop = body.buttockHeight - (joints.leftFoot![1] + body.inseam);
  assert.ok(seat(0).front - section(body.buttockHeight - drop / 2)(0).front < drop / 4);
});

test.each(["jun", "heavyMan", "largeMan"] as const)("the %s shoulder, hand and head joins retain their physical edges", (id) => {
  const input = createRegisteredHumanSurvey(id === "jun"
    ? { params: bareHumanParameters(HUMAN_CAST.jun!.parameters) }
    : HUMAN_TEST_PEOPLE[id]);
  let vertexHeight: number | undefined;
  const source = prepareHumanSkinSurface.shell(input, {
    readLayout(key) {
      const layout = layHumanHeadLayout(key);
      vertexHeight = layout.head.landmarks.vertex[1] / 1000;
      return layout;
    },
  });
  if (!source.success) assert.fail(JSON.stringify(source.errors));
  const mesh = trimHumanSkin(source.value.mesh, "geometry");
  const report = inspectHumanStageMesh("sealedTrimmed", mesh, {
    expectedComponents: 1, expectedEuler: 2,
    boundaries: [
      ...boundaries,
      ...["thumb", "index", "middle", "ring", "pinky"].flatMap((finger) => [
        { name: finger + ".root", side: "left" as const, closed: true },
        { name: finger + ".root.right", side: "right" as const, closed: true },
      ]),
    ],
  });
  assert.deepEqual(report.findings, []);
  let top = -Infinity;
  for (let i = 1; i < mesh.positions.length; i += 3) top = Math.max(top, mesh.positions[i]!);
  assert.ok(vertexHeight !== undefined && Math.abs(top - vertexHeight) <= input.construction.accuracy,
    `${id} crown at ${top} m, landmark at ${vertexHeight} m`);
});

test("the assembled shell carries a head map refusal through registration in source order", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const field = prepareHumanHeadMap([
    [[0, 10, 40], [0, 10, 42], 1, "menton"],
    [[0, 10, 40], [0, 10, 39], 2, "cervical"],
    [[0, 30, 40], [0, 30, 40], 3, "glabella"],
  ], ["menton", "cervical", "glabella"], notes);
  field.fit();
  assert.ok(field.refused);
  const source = prepareHumanSkinSurface.shell(createRegisteredHumanSurvey(), {
    readLayout(input) {
      const layout = layHumanHeadLayout(input);
      return { ...layout, headNotes: [...layout.headNotes, ...notes] };
    },
  });
  if (!source.success) assert.fail(JSON.stringify(source.errors));
  const received = source.value.options.diagnostics?.filter(({ contract }) =>
    contract === "a map from the form to the person");
  assert.deepEqual(received, notes);
  assert.match(received[0]!.detail, /unmeasured.*menton.*cervical.*shifts/u);
  assert.ok(source.value.mesh.indices.length > 0);
  const stopped = prepareHumanSkinSurface.shell(createRegisteredHumanSurvey(), {
    readLayout(input) {
      const layout = layHumanHeadLayout(input);
      return { ...layout, headNotes: [...layout.headNotes, ...notes] };
    },
    observe(name, operation) {
      if (name === "human.oralLining") throw new RangeError("no lining");
      return operation();
    },
  });
  assert.equal(stopped.success, false);
  assert.deepEqual(stopped.errors.map(({ segments }) => segments), [["surface", "lining"]]);
  assert.deepEqual(stopped.warnings?.filter(({ expected }) => expected === notes[0]!.contract)
    .map(({ reason }) => reason), [notes[0]!.detail]);
});

test("the sealed unequal adult keeps its measured sides and ordered rims at both spacings", () => {
  const input = createRegisteredHumanSurvey(HUMAN_TEST_PEOPLE.unequalWoman);
  const build = (accuracy: number) => {
    const { observe, inspect } = observeAssembly();
    const surface = prepareHumanSkinSurface.shell({ ...input, construction: { accuracy } }, { observe });
    if (!surface.success) assert.fail(JSON.stringify(surface.errors));
    const { mesh, options } = surface.value;
    const trimmed = inspect(surface.value, accuracy);
    const { normals } = trimmed;
    assert.equal(normals.length, trimmed.positions.length);
    assert.ok(normals.every(Number.isFinite));
    const owners = new Set<string>();
    for (const v of mesh.indices) owners.add(mesh.owners[mesh.coordinates[3 * v]!]!);
    assert.deepEqual(Object.values(HUMAN_SURFACE_PARTS).flatMap(({ owners }) => owners)
      .filter((name) => !owners.has(name)), []);
    for (const side of ["left", "right"]) {
      for (const finger of ["thumb", "index", "middle", "ring", "pinky"])
        assert.ok(owners.has(`finger.${side}.${finger}.nail`), `${side} ${finger} plate`);
      for (let toe = 1; toe <= 5; ++toe)
        assert.ok(owners.has(`toe.${side}.${toe}.nail`), `${side} toe ${toe} plate`);
    }
    const { boundaries: rows, positions } = trimmed;
    assert.ok(rows);
    const rim = (name: string): number[] => {
      const ids = rows[name];
      assert.ok(ids && ids.length >= 3, name);
      assert.equal(new Set(ids).size, ids.length, name);
      return Array.from(ids).flatMap((v) => positions.slice(3 * v, 3 * v + 3));
    };
    assert.deepEqual(rim("lip.upper"), rim("lip.lower"));
    const width = (name: string) => {
      const z = rim(name).filter((_, i) => i % 3 === 2);
      return Math.max(...z) - Math.min(...z);
    };
    assert.ok(width("lid.front.right") > width("lid.front"));
    return { rim, landmarks: options.faceLandmarks };
  };
  // Only sampling changes. The admitted measures, joints, eye inclinations
  // and physical join widths remain those of the same registered person.
  const spacing = input.construction.accuracy;
  const original = build(spacing);
  const fine = build(spacing / 2);
  assert.deepEqual(fine.landmarks, original.landmarks);
  for (const { name } of boundaries) {
    const a = original.rim(name);
    const b = fine.rim(name);
    assert.equal(a.length, b.length, name);
    for (let i = 0; i < a.length; i += 3) {
      const distance = Math.hypot(a[i]! - b[i]!, a[i + 1]! - b[i + 1]!, a[i + 2]! - b[i + 2]!);
      assert.ok(distance <= spacing + spacing / 2, `${name} row ${i / 3} moved ${distance} m`);
    }
  }
});

test.each(["caio", "imani"])("the complete %s assembly keeps both sides of the mouth above the neck", (id): void => {
  // Omitting the limbs changes the contour grid and can hide a misplaced corner.
  const parameters = bareHumanParameters(HUMAN_CAST[id]!.parameters);
  const compiler = new AutoMovieCompiler();
  try {
    const input = compiler.model.product({
      type: "skin", id, detail: "contact", human: { type: "human", id, parameters },
    }, { type: "skinPreparation" });
    assert.ok(input.value, input.success ? "" : JSON.stringify(input.errors));
    const joints = readHumanSkinJoints(input.value.bind!, "human.skin");
    assert.ok(joints.success);
    const { observe, inspect } = observeAssembly();
    const surface = prepareHumanSkinSurface(input.value, undefined, undefined, { observe });
    assert.ok(surface.success, surface.success ? "" : JSON.stringify(surface.errors));
    inspect(surface.value, input.value.construction.accuracy);
    const { positions, indices, owners, coordinates } = surface.value.mesh;
    const neck = joints.value.neck![1] / 1000;
    const sides = new Set<number>();
    for (let v = 0; v < positions.length / 3; ++v) {
      if (!HUMAN_MOUTH_LINING_OWNERS.has(owners[coordinates[3 * v]!]!)) continue;
      assert.ok(positions[3 * v + 1]! > neck, `lining vertex ${v} at ${positions[3 * v + 1]} m`);
      sides.add(Math.sign(positions[3 * v + 2]!));
    }
    assert.ok(sides.has(-1) && sides.has(1));
    // Registration can change an owner, so also test the geometry independently.
    const edge = longestHumanShapeEdge(positions, indices);
    assert.ok(edge && edge.length < neck - joints.value.chest![1] / 1000, JSON.stringify(edge));
  } finally {
    compiler.close();
  }
});
