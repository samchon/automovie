import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createStageHandBowPropArchetype } from "./createStageHandBowPropArchetype";

const INCH: number = 0.0254;

type Bow = ReturnType<typeof createStageHandBowPropArchetype>;

function figures(bow: Bow): { length: number; r: number; string: number } {
  const { length, depth, brace } = bow.dimensions;
  assert.ok(length !== undefined && depth !== undefined);
  return { length, r: depth / 2, string: depth / 2 + (brace ?? length / 12) };
}

test("braces the string a brace height in front of the belly at the stave's middle and draws it to the kind's draw length", (): void => {
  for (const [kind, draw] of [["longbow", 30], ["recurve", 28], ["horseBow", 31]] satisfies ["longbow" | "recurve" | "horseBow", number][]) {
    const bow: Bow = createStageHandBowPropArchetype({ kind }, 2);
    const { string } = figures(bow);
    const slider = bow.affordance("string");
    const grip = bow.affordance("grip");
    assert.ok(Math.abs(slider.frame.translation.z - string) <= 1e-15, kind);
    assert.equal(slider.frame.translation.y, grip.frame.translation.y);
    assert.ok(Math.abs((slider.travel ?? Number.NaN) - (draw * INCH - string)) <= 1e-15, kind);
    assert.ok(Math.abs(bow.affordance("upperLimb").frame.translation.y - grip.frame.translation.y) <= 1e-15, kind);
  }
});

test("rests the lower limb's tilted capsule on the floor", (): void => {
  for (const kind of ["longbow", "recurve", "horseBow"] satisfies ("longbow" | "recurve" | "horseBow")[]) {
    const bow: Bow = createStageHandBowPropArchetype({ kind }, 5);
    const { length, r, string } = figures(bow);
    const limb = bow.parts.find((part): boolean => part.id === "lowerLimb");
    if (limb?.geometry.type !== "primitive" || limb.transform === null) assert.fail(kind);
    const axis = AutoMovieEngineQuaternion.rotateVector(limb.transform.rotation, { x: 0, y: 1, z: 0 });
    const half: number = Math.hypot(length / 2, string) / 2;
    const low: number = limb.transform.translation.y - Math.abs(axis.y) * half;
    assert.ok(Math.abs(low + r * Math.abs(axis.y) - r) <= 1e-12, kind);
  }
});

test("sets the rest on the stave's side the nocking height below the nocking point", (): void => {
  const bow: Bow = createStageHandBowPropArchetype({ kind: "recurve" }, 3);
  const { r } = figures(bow);
  const nockHeight: number | undefined = bow.dimensions.nockHeight;
  assert.ok(nockHeight !== undefined);
  const rest = bow.affordance("rest");
  assert.equal(rest.frame.translation.x, -r);
  assert.ok(Math.abs(bow.affordance("nock").frame.translation.y - nockHeight - rest.frame.translation.y) <= 1e-15);
});
