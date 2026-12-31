import {
  AutoMovieGeometryGarment,
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometrySkinKeys,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type { IAutoMovieGarmentTopology, IAutoMovieModelProducts, IAutoMovieSkinSurface, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { grip } from "../../../internal/handling/grip";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { clockOf } from "../../../internal/test/staging/clockOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { barGrip } from "./barGrip";
import { requireFixture } from "./places/requireFixture";
import { wardrobeCases } from "./wardrobeCases";

const { compiler } = useStageCompiler();

test("the neutral fitted glove carries both grips on the drawn layer", () => {
  const example = wardrobeCases().find(({ name }) => name === "wardrobe-glove-on");
  assert.ok(example);
  const { declarations } = example.stage("f-average");
  const dressing = declarations?.find(({ id }) => id === "glove");
  assert.ok(declarations && dressing?.type === "dressing");
  const session = compiler();
  requireFixture(session.replace(declarations));
  const layers = requireFixture(session.model.product(dressing, { type: "layers" }));
  assert.deepEqual(layers.map(({ id }) => id), ["glove"]);
  const { cut, surface } = layers[0]!;
  assert.ok(cut.topology);
  assert.equal(surface.mesh.positions.length, 3 * cut.topology.particles.length);
  const { indices } = surface.mesh;
  assert.ok(indices && indices.length > 0);
  assert.deepEqual(Array.from(indices), cut.topology.indices);
  for (const id of ["cuffPull", "middleTipPull", "mouth"])
    assert.ok(cut.topology.sites?.some((site) => site.id === id), id);
  const fit = requireFixture(session.model.product(dressing, { type: "fit" }));
  assert.deepEqual(fit.layers.map(({ name }) => name), ["glove"]);
  assert.deepEqual(fit.layers[0]!.color, AutoMovieGeometryMath.srgbHexToLinearColor("#5b6b7a"));
  assert.deepEqual(fit.layers[0]!.indices, cut.topology.indices);
  checkPosedGlove(requireFixture(session.model.product(dressing, { type: "fittedLayers" })));
});

/** Check the same material rows before and after the drawing applies its skin shifts. */
function checkPosedGlove({ scene, layers, fit }: IAutoMovieModelProducts["fittedLayers"]): void {
  const layer = layers[0]!;
  const topology: IAutoMovieGarmentTopology | null = layer.cut.topology;
  assert.ok(topology && fit.wearer);
  const id = AutoMovieGeometryGarment.namePart(layer.id);
  const part = scene.parts.find((item) => item.id === id);
  assert.ok(part?.geometry.type === "mesh" && part.geometry.mesh.skin);
  const mesh = part.geometry.mesh;
  const skins = AutoMovieGeometrySkinKeys.prepareModel(scene);
  const read = AutoMovieGeometrySkinKeys.prepareGarmentFit(scene, skins, fit);
  const { poser } = skins;
  assert.ok(read && poser);
  const dressed = AutoMovieGeometrySkinKeys.dressModel(scene, skins, fit);
  const rest = AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.rest.frames);
  const index = { of: "leftIndexProximal", axis: "flexion" };
  const angle = poser.valueOf(index);
  assert.ok(angle);
  const bends = (fingers: grip.IFingers) => grip.bends({ body: "a", side: "left" }, fingers)
    .map(({ coordinate: { of, axis }, value }) => {
      assert.ok(typeof value === "number");
      return { coordinate: { of, axis }, value };
    });
  const stages = [
    ["open", [], ""],
    ["isolated bend", [{ coordinate: index, value: angle(poser.rest) + 10 }], "finger0.tip"],
    ["thumb", bends({ Thumb: FINGERS.pinched.Thumb }), "thumb.tip"],
    ["bar grip", bends(barGrip.closed(0.0125)), "finger1.tip"],
    ["reopened", [], ""],
  ] as const;
  type IFitted = ReturnType<NonNullable<typeof read>>;
  let original: IFitted | undefined;
  for (const [name, values, tip] of stages) {
    for (const { coordinate } of values) assert.ok(poser.valueOf(coordinate), JSON.stringify(coordinate));
    const posed: AutoMovieGeometryRigPoseOperations.IPosedRig = poser.pose({ root: null, values });
    const result: IFitted = read(posed);
    const { report, layers: [points] }: IFitted = result;
    assert.ok(report.success, JSON.stringify({ name, report }));
    assert.deepEqual(report.findings ?? [], []);
    assert.deepEqual(report.contacts?.map(({ inner, outer }) => [inner, outer]), [[null, layer.id]]);
    assert.ok(report.contacts![0]!.gap >= 0, JSON.stringify({ name, contacts: report.contacts }));
    assert.ok(points && points.length === 3 * topology.particles.length && points.every(Number.isFinite));
    checkStitches(name, topology, points, layer.support.stretch);
    if (!original) original = structuredClone(result);
    else if (!tip) assert.deepEqual(result, original);
    else {
      const seam = topology.seams.find((item) => item.id === tip);
      assert.ok(seam, tip);
      const before = original.layers[0]!;
      assert.ok(seam.a.some((row) => [0, 1, 2].some((axis) =>
        points[3 * row + axis] !== before[3 * row + axis])), name);
    }

    const surface: IAutoMovieSkinSurface | undefined = dressed.solve(posed).find((track) => track.part === id)?.keys[0]?.surface;
    assert.ok(surface, name);
    assert.deepEqual(surface.missed?.faults ?? [], []);
    const positions = Array.from(mesh.positions);
    for (const [i, row] of surface.vertices.entries())
      for (let axis = 0; axis < 3; ++axis)
        positions[3 * row + axis]! += surface.shifts[3 * i + axis]!;
    const bones = AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, posed.frames);
    const drawn = AutoMovieGeometrySkinning.prepareSkinMesh({ ...mesh, positions }, rest)(bones);
    assert.equal(drawn.length, points.length);
    // The same binary32 draw tolerance as the dressed skin and full handwear checks.
    for (const [i, value] of drawn.entries())
      assert.ok(Math.abs(value - points[i]!) < 1e-6, `${name} component ${i}: ${value} vs ${points[i]}`);
  }
}

/** Check stretch along each seam and coincidence across its two sewn edges. */
function checkStitches(name: string, topology: IAutoMovieGarmentTopology, points: Float32Array, stretch: number): void {
  for (const { a, b, id: seam } of topology.seams) {
    assert.equal(a.length, b.length, seam);
    for (const [i, row] of a.entries()) {
      const other: number = b[i]!;
      if (i) {
        const previous = a[i - 1]!;
        const from = topology.flat[previous]!, to = topology.flat[row]!;
        const flat = Math.hypot(to.x - from.x, to.y - from.y);
        const length = Math.hypot(
          points[3 * row]! - points[3 * previous]!,
          points[3 * row + 1]! - points[3 * previous + 1]!,
          points[3 * row + 2]! - points[3 * previous + 2]!,
        );
        assert.ok(length <= flat * (1 + stretch), `${name} ${seam} stitch ${i}: ${length} m`);
      }
      assert.equal(topology.particles[row], topology.particles[other], seam);
      for (let axis = 0; axis < 3; ++axis)
        assert.equal(points[3 * row + axis], points[3 * other + axis], seam);
    }
  }
}

test("the sewn glove keeps every material point as support leaves the wearer", () => {
  const example = wardrobeCases().find(({ name }) => name === "wardrobe-glove-off");
  assert.ok(example);
  const { declarations, bodies } = example.stage("f-average");
  const wearer = bodies.find(({ id }) => id === "a");
  const glove = bodies.find(({ id }) => id === "glove");
  assert.ok(wearer && glove);
  // Isolate one release on the actual wearer, with a frame of cloth motion on each side.
  const played = playActs({
    declarations: declarations!.filter(({ id }) => id === "a" || id === "glove"),
    bodies: [{ ...wearer, fixed: true }, glove],
    seconds: 2 / 60,
    statements: [{ type: "group", id: "takes", statements: [
      { type: "instant", id: "lifts", at: { type: "second", second: 1 / 60 } },
    ] }],
  });
  const second = played.second("takes/lifts");
  const points = (side: "left" | "right") => {
    const body = played.reader.read({ second, side }).bodies[1];
    assert.ok(body?.type === "present");
    assert.equal(body.loose.length, 1);
    const positions = body.loose[0]!;
    assert.ok(positions.length > 0 && positions.every(Number.isFinite));
    return positions;
  };
  assert.deepEqual(points("right"), points("left"));
});

/** The edge must carry the entire grip, including when its face has a third corner inside the panel. */
function gripOn(topology: IAutoMovieGarmentTopology, id: string, edge: readonly number[]): IAutoMovieGarmentTopology.IFaceSite {
  const site = topology.sites?.find((entry) => entry.id === id);
  assert.ok(site?.type === "face", id);
  const share = site.particles.reduce((sum, point, i) => edge.includes(point) ? sum + site.weights[i]! : sum, 0);
  assert.equal(share, 1, id);
  return site;
}

test.each(["on", "off"] as const)("the glove passes %s the hand with overlapping supports on one sewn cut", (way) => {
  const example = wardrobeCases().find(({ name }) => name === "wardrobe-glove-" + way);
  assert.ok(example);
  const { declarations, bodies, statements, seconds } = example.stage("f-average");
  const dressing = declarations?.find(({ id }) => id === "glove");
  assert.ok(dressing?.type === "dressing");
  assert.deepEqual(dressing.wearer, { type: "reference", target: "human", id: "a" });
  assert.deepEqual(dressing.layers.map(({ id }) => id), ["glove"]);
  const { garment, color } = dressing.layers[0]!;
  assert.equal(color, "#5b6b7a");
  assert.ok(garment.type === "garment");
  const cut = compiler().model.product(garment, { type: "cut" });
  assert.ok(cut.success, JSON.stringify(cut.success ? [] : cut.errors));
  const topology = cut.value.topology;
  assert.ok(topology);
  assert.ok(topology.indices.length > 0);
  assert.equal(topology.indices.length % 3, 0);
  assert.ok(topology.indices.every((row) => Number.isInteger(row) && row >= 0 && row < topology.particles.length));
  const wrist = topology.sites?.find(({ id }) => id === "mouth");
  assert.ok(wrist?.type === "mouth");
  gripOn(topology, "cuffPull", wrist.particles);
  const seam = topology.seams.find(({ id }) => id === "finger1.tip");
  assert.ok(seam);
  for (const rows of [seam.a, seam.b]) {
    const sewn: number[] = rows.map((row): number => topology.particles[row]!);
    const tip = gripOn(topology, "middleTipPull", sewn);
    // Three equal intervals across the tip. The pull is midway between the two inner stitches.
    assert.equal(sewn.length, 4);
    for (const point of sewn.slice(1, 3)) assert.equal(tip.weights[tip.particles.indexOf(point)], 0.5);
    for (const point of tip.particles) assert.ok(!wrist.particles.includes(point));
  }

  const sheets = bodies.filter(({ id }) => id === "glove");
  assert.equal(sheets.length, 1);
  const [sheet] = sheets;
  assert.deepEqual(sheet!.rig, { type: "reference", target: "dressing", id: "glove" });
  assert.deepEqual(sheet!.simulates, ["glove"]);
  const [fit, ...others] = sheet!.fittings ?? [];
  assert.ok(fit && others.length === 0);
  assert.deepEqual([fit.part, fit.layer, fit.carrier], ["glove", "glove", "a"]);
  const acts = statements.filter((one): one is IAutoMovieStagingGroup => one.type === "group");
  const { errors, played } = drawActs({ seconds, bodies: [GROUND], statements: acts.map(clockOf) });
  assert.deepEqual(errors, []);
  const { second } = played;
  const gripAct = acts.find(({ id }) => id === (way === "on" ? "glove held" : "takes"));
  assert.ok(gripAct);
  const relation = findStatement(gripAct, way === "on" ? "way/holds" : "way/takes/way/taken", "relation");
  const edge = way === "on" ? relation.a : relation.b;
  assert.ok(edge.type === "offset");
  assert.deepEqual(edge.from, { type: "body", body: "glove", frame: way === "on" ? "glove/cuffPull" : "glove/middleTipPull" });
  if (way === "on") {
    assert.deepEqual(fit.during, { type: "interval", from: { type: "instant", id: "puts/end" }, to: null });
    assert.equal(fit.closes, 0.3);
    assert.equal(second("glove held/contact"), 0);
    assertNear(second("glove held/end") - second("puts/end"), 0.3, "the grip holds through fitting", 1e-6);
    assert.equal(second("webs/begin"), second("glove held/end"));
  } else {
    assert.deepEqual(fit.during, { type: "interval", from: { type: "instant", id: "start" }, to: { type: "instant", id: "takes/lifts" } });
    assert.equal(fit.closes, undefined);
    assertNear(second("takes/lifts") - second("takes/contact"), 0.15, "the pinch closes before release", 1e-6);
    assertNear(second("takes/way/takes/end") - second("puts/contact"), 0.2, "the bench bears before release", 1e-6);
    assert.equal(second("takes/way/takes/end"), second("puts/leaves"));
  }
});
