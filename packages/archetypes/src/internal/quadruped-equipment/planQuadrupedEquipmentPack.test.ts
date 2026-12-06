import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import { DOG_RECIPE_UNITS } from "../quadruped-anatomy/DOG_RECIPE_UNITS";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedEquipmentPlan } from "./IQuadrupedEquipmentPlan";
import { planQuadrupedEquipmentPack } from "./planQuadrupedEquipmentPack";
import { prepareQuadrupedEquipmentPlan } from "./prepareQuadrupedEquipmentPlan";

// The barrel's axis lies 0.25 m below a 1.5 m back, behind a neck root 0.9 m forward.
const RIG: Parameters<typeof planQuadrupedEquipmentPack>[1] = {
  neck: { x: 0, y: 1, z: 0.9 },
  neckRadius: 0.12,
  back: 1.5,
  trunk: 1,
  barrel: { halfWidth: 0.3, halfDepth: 0.25 },
};

const HOOK: AutoMovieArchetypeQuadrupedEquipment.IHook = { radius: 0.01, opening: 0.06, depth: 0.08 };

const PACK: AutoMovieArchetypeQuadrupedEquipment.IPack = { length: 0.6, width: 0.3, thickness: 0.06, railRadius: 0.02, clearance: 0.005, hook: HOOK };

function parts(pack: AutoMovieArchetypeQuadrupedEquipment.IPack): IAutoMovieModelPart[] {
  const plan: IQuadrupedEquipmentPlan = prepareQuadrupedEquipmentPlan("ox");
  planQuadrupedEquipmentPack(plan, RIG, pack);
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeQuadrupedEquipment.Affordance, AutoMovieArchetypeQuadrupedBody.Dimension>({
    material: "wood",
    name: "equipment",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeQuadrupedBody.Dimension>("equipment", DOG_RECIPE_UNITS, undefined),
  });
  plan.emit(builder);
  return builder.build(10).parts;
}

function at(list: readonly IAutoMovieModelPart[], id: string): IAutoMovieVector3 {
  const part: IAutoMovieModelPart | undefined = list.find((candidate: IAutoMovieModelPart): boolean => candidate.id === id);
  assert.ok(part !== undefined, id);
  const transform: IAutoMovieModelPart["transform"] = part.transform;
  assert.ok(transform !== undefined && transform !== null, `${id} is placed`);
  return transform.translation;
}

function refusal(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.archetype === "ox" && error.axis === axis;
}

describe("planQuadrupedEquipmentPack", (): void => {
  test("hangs a pad on each flank, its rail over it and a bridge over the back", (): void => {
    const list: IAutoMovieModelPart[] = parts(PACK);
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      // Half-width, clearance and half the pad's thickness out, at the axis.
      const pad: IAutoMovieVector3 = at(list, `pack-${side}-pad`);
      assert.ok(Math.abs(pad.x - sign * (0.3 + 0.005 + 0.03)) <= 1e-12);
      assert.equal(pad.y, 1.25);
      // The rail sits on the pad's top edge.
      const rail: IAutoMovieVector3 = at(list, `pack-${side}-rail`);
      assert.ok(Math.abs(rail.y - (1.25 + 0.15 + 0.02)) <= 1e-12);
      for (const id of ["bearing", "post--1", "post-1", "hook-link", "hook-base"]) at(list, `pack-${side}-${id}`);
    }
    // The bridge clears the back by a rail radius and the clearance.
    for (const end of [-1, 1]) assert.ok(at(list, `pack-bridge-${end}`).y >= 1.5 + 0.02 + 0.005);
  });

  test("refuses a pack the barrel cannot carry", (): void => {
    assert.throws(() => parts({ ...PACK, width: 0.51 }), refusal("pack.width"));
    // The trunk's 1 m less a rail radius at each end.
    assert.throws(() => parts({ ...PACK, length: 0.97 }), refusal("pack.length"));
    assert.throws(() => parts({ ...PACK, railRadius: 0.031 }), refusal("pack.railRadius"));
    assert.throws(() => parts({ ...PACK, hook: { ...HOOK, opening: 0.57 } }), refusal("pack.hook.opening"));
  });
});
