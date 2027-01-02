import type { IAutoMovieGarmentTopology, IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GROUND } from "../../../internal/test/staging/GROUND";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { clockOf } from "../../../internal/test/staging/clockOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { wardrobeCases } from "./wardrobeCases";

const { compiler } = useStageCompiler();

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
