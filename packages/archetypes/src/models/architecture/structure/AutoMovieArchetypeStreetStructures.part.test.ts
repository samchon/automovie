import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeBollard as Bollard } from "./AutoMovieArchetypeBollard";
import { AutoMovieArchetypeCrosstie as Crosstie } from "./AutoMovieArchetypeCrosstie";
import { AutoMovieArchetypeCrowdBarrier as CrowdBarrier } from "./AutoMovieArchetypeCrowdBarrier";
import { AutoMovieArchetypeFireHydrant as FireHydrant } from "./AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeFloorHazardPatch as FloorHazard } from "./AutoMovieArchetypeFloorHazardPatch";
import { AutoMovieArchetypeJerseyBarrier as JerseyBarrier } from "./AutoMovieArchetypeJerseyBarrier";
import { AutoMovieArchetypeKerb as Kerb } from "./AutoMovieArchetypeKerb";
import { AutoMovieArchetypeLampPost as LampPost } from "./AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeSandbag as Sandbag } from "./AutoMovieArchetypeSandbag";
import { AutoMovieArchetypeSignPost as SignPost } from "./AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeTrafficCone as TrafficCone } from "./AutoMovieArchetypeTrafficCone";

test("preserves physical measures and distinct high-detail surfaces across street structures", (): void => {
  assertPartDualDetail(
    {
      bollard: Bollard.part({ model: "R-1007-06" }),
      kerb: Kerb.part({ kind: "kerb" }),
      step: Kerb.part({ kind: "step" }),
      jerseyBarrier: JerseyBarrier.part(),
      trafficCone28: TrafficCone.part({ model: "cone 28 in" }),
      trafficCone18: TrafficCone.part({ model: "cone 18 in" }),
      crowdBarrier: CrowdBarrier.part(),
      lampPost: LampPost.part(),
      signPost: SignPost.part({ model: "STOP 30 in" }),
      fireHydrant: FireHydrant.part(),
      crosstie: Crosstie.part({ section: "7x9in", tieLength: "8ft6in" }),
      sandbag: Sandbag.part(),
      puddle: FloorHazard.part({ kind: "puddle" }),
      wetFloorPatch: FloorHazard.part({ kind: "wetFloorPatch" }),
      wetFloorSign: FloorHazard.part({ kind: "wetFloorSign" }),
    },
    new Set(["puddle", "wetFloorPatch"]),
  );
});

test("exposes bollard, kerb, jersey barrier and crosstie sites at published sizes", (): void => {
  readPart(Bollard.part({ model: "R-1007-04" }), (part) => {
    const height: number = 36 * 0.0254;
    const mass: number = 76 * 0.45359237;
    assert.deepEqual(part.sites(), ["post", "top"]);
    part.stands("top", [0, height, 0], [0, 1, 0]);
    part.stands("post", [0, 0.5 * height, 0], [0, 0, 1]);
    assert.ok(Math.abs(part.weigh().mass - mass) <= 1e-6);
  });

  readPart(Kerb.part({ kind: "kerb", height: 0.125 }), (part) => {
    assert.deepEqual(part.sites(), ["edge", "top"]);
    part.stands("top", [0, 0.125, 0.0625], [0, 1, 0]);
    part.stands("edge", [0, 0.125, 0.125], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - 72) <= 1e-6);
  });

  readPart(Kerb.part({ kind: "step", batterWidth: 0.03, batterHeight: 0.1 }), (part) => {
    part.stands("top", [0, 0.196, 0.5 * (0.254 - 0.03)], [0, 1, 0]);
    part.stands("edge", [0, 0.196, 0.254 - 0.03], [0, 1, 0]);
  });

  readPart(JerseyBarrier.part({ length: 3 }), (part) => {
    const height: number = 32 * 0.0254;
    const width: number = 24 * 0.0254;
    const top: number = 6 * 0.0254;
    assert.deepEqual(part.sites(), ["edge", "top"]);
    part.stands("top", [0, height, 0.5 * width], [0, 1, 0]);
    part.stands("edge", [0, height, 0.5 * (width + top)], [0, 1, 0]);
  });

  readPart(Crosstie.part({ section: "6x8in", tieLength: "8ft" }), (part) => {
    const height: number = 6 * 0.0254;
    const width: number = 8 * 0.0254;
    assert.deepEqual(part.sites(), ["edge", "top"]);
    part.stands("top", [0, height, 0.5 * width], [0, 1, 0]);
    part.stands("edge", [0, height, width], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - 90) <= 1e-6);
  });
});

test("exposes cone, barrier, lamp, sign and sandbag sites and variants", (): void => {
  readPart(TrafficCone.part({ model: "cone 28 in", collars: TrafficCone.NIGHT_COLLARS }), (part) => {
    const height: number = 28 * 0.0254;
    assert.deepEqual(part.sites(), ["top"]);
    part.stands("top", [0, height, 0], [0, 0, 1]);
  });

  readPart(CrowdBarrier.part(), (part) => {
    const r: number = 0.5 * CrowdBarrier.REFERENCE.tube;
    assert.deepEqual(part.sites(), ["rail"]);
    part.stands("rail", [0, CrowdBarrier.REFERENCE.height - r, 0.5 * CrowdBarrier.REFERENCE.foot], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - CrowdBarrier.REFERENCE.mass) <= 1e-6);
  });

  readPart(LampPost.part(), (part) => {
    const height: number = 12 * 0.3048;
    const headHeight: number = 40 * 0.0254;
    assert.deepEqual(part.sites(), ["light", "post"]);
    part.stands("light", [0, height + 0.5 * headHeight, 0], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - 32) <= 1e-6);
  });

  readPart(SignPost.part({ model: "STOP 36 in" }), (part) => {
    const height: number = 7 * 0.3048;
    const head: number = 36 * 0.0254;
    const diameter: number = 2 * 0.0254;
    assert.deepEqual(part.sites(), ["face", "post"]);
    part.stands("face", [0, height + 0.5 * head, 0.5 * diameter + 0.003], [0, 0, 1]);
    part.stands("post", [0, 0.5 * height, 0], [0, 0, 1]);
  });

  readPart(Sandbag.part({ sag: 0.04 }), (part) => {
    assert.deepEqual(part.sites(), ["edge", "leftEnd", "rightEnd", "top"]);
    assert.ok(Math.abs(part.weigh().mass - 18) <= 1e-6);
  });
});

test("turns the hydrant nut and folds the wet floor sign symmetrically", (): void => {
  readPart(FireHydrant.part({ nutTurn: 360 }), (part) => {
    const height: number = 30.5 * 0.0254;
    const nozzleY: number = 18 * 0.0254;
    const pumperReach: number = 8.84 * 0.0254;
    const hoseReach: number = 8.48 * 0.0254;
    assert.deepEqual(part.sites(), ["leftHoseMouth", "nut", "pumper", "rightHoseMouth"]);
    part.stands("nut", [0, height, 0], [0, 1, 0]);
    part.stands("pumper", [0, nozzleY, pumperReach], [0, 0, 1]);
    part.stands("leftHoseMouth", [hoseReach, nozzleY, 0], [1, 0, 0]);
    part.stands("rightHoseMouth", [-hoseReach, nozzleY, 0], [-1, 0, 0]);
    assert.ok(Math.abs(part.weigh().mass - 120) <= 1e-6);
    part.refuses({ nut: 361 }, { nut: -1 });
  });

  readPart(FireHydrant.part({ outlets: ["pumper"] }), (part) => {
    assert.deepEqual(part.sites(), ["nut", "pumper"]);
  });

  readPart(FloorHazard.part({ kind: "wetFloorSign" }), (part) => {
    assert.deepEqual(part.sites(), ["signGrip"]);
    assert.ok(Math.abs(part.weigh().mass - 1.2) <= 1e-6);
    const followed: number = part.follows("backFold", "frontFold", 10);
    assert.ok(Math.abs(followed - 10) <= 1e-6, `backFold followed ${followed}`);
    part.refuses({ frontFold: -1 }, { frontFold: 90 });
  });
});

test("keeps a vertical barrier face and refuses lower faces that cross", (): void => {
  const barrier = {
    length: 2.5, width: 0.6, top: 0.18, height: 0.85, curb: 0.075,
    lowerFace: 0.32, massPerMetre: 700, colors: { block: "#6c6655" },
  };
  readPart(JerseyBarrier.part({ ...barrier, lowerAngle: 90 }), (part) => {
    part.spans([-1.25, 0, 0], [1.25, 0.85, 0.6]);
    part.stands("edge", [0, 0.85, 0.39], [0, 1, 0]);
    assert.ok(Math.abs(part.weigh().mass - 1750) <= 1e-6);
  });
  refusePart(JerseyBarrier.part({ ...barrier, lowerAngle: 45 }), /lower faces|lowerRun/);
});

test("refuses impossible street structure dimensions", (): void => {
  refusePart(Bollard.part({ source: "specimen", diameter: 0, height: 1, mass: 10 }), /positive|diameter/);
  refusePart(Kerb.part({ kind: "kerb", height: 0.4, unitHeight: 0.255 }), /road|unitHeight/);
  refusePart(FloorHazard.part({ kind: "puddle", thickness: 0 }), /positive|thickness/);
  refusePart(FloorHazard.part({ kind: "wetFloorSign", height: 0.05 }), /cap|floor/);
});
