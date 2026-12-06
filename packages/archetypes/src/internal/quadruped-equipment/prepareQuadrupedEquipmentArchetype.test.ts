import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import { DOG_RECIPE_UNITS } from "../quadruped-anatomy/DOG_RECIPE_UNITS";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareQuadrupedEquipmentArchetype } from "./prepareQuadrupedEquipmentArchetype";

// The neck runs (0, 0.6, 0.8) from its root, length 1; the barrel's axis lies
// 0.25 m below a 1.5 m back.
const RIG: Parameters<typeof prepareQuadrupedEquipmentArchetype>[0] = {
  neck: { x: 0, y: 1, z: 0.9 },
  poll: { x: 0, y: 1.6, z: 1.7 },
  neckRadius: 0.12,
  back: 1.5,
  trunk: 1,
  barrel: { halfWidth: 0.3, halfDepth: 0.25 },
};

const HOOK: AutoMovieArchetypeQuadrupedEquipment.IHook = {
  radius: 0.01,
  opening: 0.06,
  depth: 0.08,
};

const YOKE: AutoMovieArchetypeQuadrupedEquipment.IYoke = {
  width: 0.8,
  radius: 0.04,
  neckAt: 0.5,
  clearance: 0.01,
  hook: HOOK,
};

const PACK: AutoMovieArchetypeQuadrupedEquipment.IPack = {
  length: 0.6,
  width: 0.3,
  thickness: 0.06,
  railRadius: 0.02,
  clearance: 0.005,
  hook: HOOK,
};

function parts(params: AutoMovieArchetypeQuadrupedEquipment.IParams, rig = RIG): IAutoMovieModelPart[] {
  const builder = new AutoMovieArchetypeBuilder<
    AutoMovieArchetypeQuadrupedEquipment.Affordance,
    AutoMovieArchetypeQuadrupedBody.Dimension
  >({
    material: "wood",
    name: "equipment",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeQuadrupedBody.Dimension>(
      "equipment",
      DOG_RECIPE_UNITS,
      undefined,
    ),
  });
  prepareQuadrupedEquipmentArchetype(rig, params, "ox").emit(builder);
  return builder.build(10).parts;
}

function at(list: readonly IAutoMovieModelPart[], id: string): IAutoMovieVector3 {
  const part: IAutoMovieModelPart | undefined = list.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(part !== undefined, id);
  // An emitted part is placed; an unplaced one, undefined or null, fails the case.
  const transform: IAutoMovieModelPart["transform"] = part.transform;
  assert.ok(transform !== undefined && transform !== null, `${id} is placed`);
  return transform.translation;
}

function refusal(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieArchetypeRefusal &&
    error.archetype === "ox" &&
    error.axis === axis;
}

describe("prepareQuadrupedEquipmentArchetype", (): void => {
  test("lifts the yoke beam over the neck far enough for its hitch to clear the slope", (): void => {
    const list: IAutoMovieModelPart[] = parts({ yoke: YOKE });
    // The station (0, 1.3, 1.3) rises by the neck radius, clearance and the
    // hitch's forward reach 0.14 m up the 0.6 slope, over the 0.8 run, plus
    // the beam radius.
    const beam: IAutoMovieVector3 = at(list, "yoke-beam");
    assert.ok(Math.abs(beam.y - (1.3 + (0.12 + 0.01 + 0.6 * 0.14) / 0.8 + 0.04)) <= 1e-12);
    assert.equal(beam.x, 0);
    assert.ok(Math.abs(beam.z - 1.3) <= 1e-12);
    for (const id of ["yoke-hitch-link", "yoke-hitch-base", "yoke-bearing", "yoke-bearing-link"])
      at(list, id);
  });

  test("keeps the yoke beam above the back where the back stands higher", (): void => {
    const beam: IAutoMovieVector3 = at(parts({ yoke: YOKE }, { ...RIG, back: 1.7 }), "yoke-beam");
    assert.ok(Math.abs(beam.y - (1.7 + 0.04 + 0.01)) <= 1e-12);
  });

  test("refuses a yoke the neck cannot carry", (): void => {
    assert.throws(() => parts({ yoke: { ...YOKE, width: 0.33 } }), refusal("yoke.width"));
    assert.throws(() => parts({ yoke: { ...YOKE, neckAt: 0.06 } }), refusal("yoke.neckAt"));
    assert.throws(() => parts({ yoke: { ...YOKE, neckAt: 1.01 } }), refusal("yoke.neckAt"));
    assert.throws(() => parts({ yoke: { ...YOKE, hook: { ...HOOK, radius: 0.05 } } }), refusal("yoke.hook.radius"));
    assert.throws(
      () => parts({ yoke: YOKE }, { ...RIG, poll: { ...RIG.poll, x: 0.01 } }),
      refusal("rig.neckAxis"),
    );
    assert.throws(
      () => parts({ yoke: YOKE }, { ...RIG, poll: { ...RIG.poll, z: RIG.neck.z } }),
      refusal("rig.neckAxis"),
    );
  });

  test("hangs a pad on each flank, its rail over it and a bridge over the back", (): void => {
    const list: IAutoMovieModelPart[] = parts({ pack: PACK });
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
      for (const id of ["bearing", "post--1", "post-1", "hook-link", "hook-base"])
        at(list, `pack-${side}-${id}`);
    }
    // The bridge clears the back by a rail radius and the clearance.
    for (const end of [-1, 1])
      assert.ok(at(list, `pack-bridge-${end}`).y >= 1.5 + 0.02 + 0.005);
  });

  test("refuses a pack the barrel cannot carry", (): void => {
    assert.throws(() => parts({ pack: { ...PACK, width: 0.51 } }), refusal("pack.width"));
    // The trunk's 1 m less a rail radius at each end.
    assert.throws(() => parts({ pack: { ...PACK, length: 0.97 } }), refusal("pack.length"));
    assert.throws(() => parts({ pack: { ...PACK, railRadius: 0.031 } }), refusal("pack.railRadius"));
    assert.throws(
      () => parts({ pack: { ...PACK, hook: { ...HOOK, opening: 0.57 } } }),
      refusal("pack.hook.opening"),
    );
  });
});
