import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFigure } from "./IHumanFigure";
import { figureRelations } from "./figureRelations";
import { figureWarnings } from "./figureWarnings";
import { restFrames } from "./restFrames";

test("each forearm keeps its own rest overlap and a separated palm gets no allowance", () => {
  const zero = { x: 0, y: 0, z: 0 };
  // Binary fractions make the shallow and deep distances exact in metres.
  const offsets = new Map([
    ["hips", 0], ["spine", 1], ["chest", 2],
    ["leftUpperArm", 0], ["leftLowerArm", 63 / 512], ["leftHand", 0.25],
    ["rightLowerArm", -3 / 32], ["rightHand", -0.25],
  ]);
  const solids: IHumanFigure["solids"] = [...offsets].map(([bone, x]) => ({
    carrier: { bone, parent: bone === "hips" ? null : "hips", origin: { x, y: 0, z: 0 } },
    shapes: [{
      kind: "sphere", material: "skin", radius: 1 / 16, id: bone,
      transform: { position: zero, rotation: AutoMovieGeometryQuaternion.identity() },
    }],
  }));
  const joints: IAutoMovieRigJoint[] = solids.slice(1).map(({ carrier: { bone, origin } }) => ({
    id: bone, parent: "hips", child: bone,
    frame: { position: origin, rotation: AutoMovieGeometryQuaternion.identity() },
    motion: { type: "axes", axes: [] },
  }));
  const relations = figureRelations({ solids }, restFrames(joints));
  assert.equal(relations.length, 12);
  const expected = new Map([["leftLowerArm/hips", -1 / 512], ["rightLowerArm/hips", -1 / 32]]);
  const ids = new Set(relations.map(({ id }) => id));
  for (const side of ["left", "right"])
    for (const part of ["LowerArm", "Hand"])
      for (const trunk of ["hips", "spine", "chest"])
        assert.ok(ids.has(`${side}${part}/${trunk}`));
  for (const { id, gap, tolerance } of relations) {
    assert.equal(gap, expected.get(id) ?? 0, id);
    assert.equal(tolerance, 0.001);
  }
  const links = solids.map(({ carrier: { bone }, shapes }) => ({ id: bone, mass: null, solids: shapes }));
  const warnings = figureWarnings({ type: "rig", id: "arms", links, joints, relations });
  const deep = warnings.filter(({ reason }) => reason.includes("32 mm deep"));
  assert.equal(deep.length, 1);
  for (const id of expected.keys()) assert.ok(String(deep[0]!.value).includes(id));
});
