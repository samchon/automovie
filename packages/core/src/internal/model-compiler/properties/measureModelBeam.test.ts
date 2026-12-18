import type {
  IAutoMovieAffordance,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { articulationJoint } from "../../entity-preparation/articulationJoint";
import { compileModelDeclaration } from "../compileModelDeclaration";

const WOOD: IAutoMovieModelJointTravel.IBeam = {
  stiffness: 7e9,
  density: 900,
  leaves: 0.5,
  damping: 0.1,
};

function compile(
  joint: Partial<IAutoMovieModelJoint>,
  to: { x: number; y: number; z: number } = { x: 2, y: 1, z: 0 },
): ReturnType<typeof compileModelDeclaration> {
  const declaration: IAutoMovieModelDeclaration = {
    name: "limb",
    dimensions: { family: "limb", values: {}, choices: {}, bands: {}, figures: {}, units: {} },
    parts: [
      {
        id: "limb",
        shape: {
          type: "strut",
          radius: 0.05,
          from: { part: null, offset: { y: 1 } },
          to: { part: null, offset: to },
        },
      },
    ],
    connections: [],
    joints: [
      {
        id: "limb",
        kind: "hinge",
        at: { part: null, offset: { y: 1 } },
        carries: ["limb"],
        rides: null,
        travel: 90,
        beam: WOOD,
        ...joint,
      } as IAutoMovieModelJoint,
    ],
    physics: null,
  };
  return compileModelDeclaration(declaration, new Map());
}

function refused(result: ReturnType<typeof compileModelDeclaration>): string {
  assert.ok(!result.success);
  return result.errors.map(({ reason }) => reason).join("\n");
}

describe("measureModelBeam", () => {
  it("measures a hinge's limb from the bar it carries and keeps its material", () => {
    const result = compile({});
    if (!result.success) throw new Error(result.errors[0]!.reason);
    const hinge: IAutoMovieAffordance = result.value.model.affordances.find(
      ({ id }) => id === "limb",
    )!;
    const beam = { length: 2, radius: 0.05, tip: 0.05, ...WOOD };
    assert.deepEqual(hinge.beam, beam);
    const joint = articulationJoint(hinge);
    assert.equal(joint.type, "revolute");
    assert.deepEqual(joint.type === "revolute" ? joint.beam : null, beam);
  });

  it("refuses a limb that is not one bar from the hinge along its +X", () => {
    assert.match(refused(compile({}, { x: 0, y: 3, z: 0 })), /does not start at it along its \+X/);
    assert.match(refused(compile({ kind: "knob" } as never)), /a knob bends no limb/);
    assert.match(refused(compile({ beam: { ...WOOD, damping: 1 } })), /damping is 1, not under 1/);
    assert.match(refused(compile({ beam: { ...WOOD, stiffness: 0 } })), /stiffness is 0, out of its range/);
  });
});
