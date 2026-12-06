import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeHolster } from "../../weapons/AutoMovieArchetypeHolster";
import { HOLSTER_UNITS } from "../costume-fittings/HOLSTER_UNITS";
import { layCartridgeBox } from "./layCartridgeBox";

type Box = AutoMovieArchetype<AutoMovieArchetypeHolster.Affordance, AutoMovieArchetypeHolster.Dimension>;

const INCH: number = 0.0254;
const D = { length: 0.22, depth: 0.15, thickness: 0.05, width: 0.06 };

function lay(slots: number, hung: IAutoMovieVector3[]): Box {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeHolster.Affordance, AutoMovieArchetypeHolster.Dimension> =
    new AutoMovieArchetypeBuilder({
      name: "box",
      material: "leather",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeHolster.Dimension>("holster", HOLSTER_UNITS, undefined),
    });
  layCartridgeBox(builder, D, slots, (at: IAutoMovieVector3): IAutoMovieTransform => {
    hung.push(at);
    return AutoMovieArchetypeFrame.upright(at);
  });
  return builder.build(1);
}

function slots(box: Box): IAutoMovieVector3[] {
  return box.affordances.filter((affordance): boolean => affordance.id.startsWith("slot")).map((affordance) => affordance.frame.translation);
}

test("lays two tins of ten cells each, centred along the box on its top", (): void => {
  const places: IAutoMovieVector3[] = slots(lay(20, []));
  assert.equal(places.length, 20);
  // Each tin is a 2 in part of 3 by 2 cells and a 1.35 in part of 2 by 2; the box's spare length is shared at both ends.
  const spare: number = (D.length - 2 * 3.35 * INCH) / 2;
  const first: IAutoMovieVector3 | undefined = places[0];
  assert.ok(first !== undefined);
  assert.ok(vclose(first, { x: (D.thickness - 1.35 * INCH) / 2 + (0.5 * 1.35 * INCH) / 2, y: D.depth, z: -D.length / 2 + spare + (0.5 * 2 * INCH) / 3 }, 1e-12));
  // The tins span 3.35 in either side of the middle: the first cell a third-row's half in from one end, the last a second-row's half in from the other.
  const zs: number[] = places.map((at: IAutoMovieVector3): number => at.z);
  assert.ok(Math.abs(Math.min(...zs) - (-3.35 * INCH + (0.5 * 2 * INCH) / 3)) <= 1e-12);
  assert.ok(Math.abs(Math.max(...zs) - (3.35 * INCH - (0.5 * 1.35 * INCH) / 2)) <= 1e-12);
  for (const at of places) {
    assert.equal(at.y, D.depth);
    assert.ok(at.x > 0 && at.x < D.thickness && Math.abs(at.z) < D.length / 2);
  }
});

test("declares only the requested number of slots, in fill order", (): void => {
  const all: IAutoMovieVector3[] = slots(lay(20, []));
  const few: IAutoMovieVector3[] = slots(lay(5, []));
  assert.deepEqual(few, all.slice(0, 5));
  assert.equal(slots(lay(0, [])).length, 0);
});

test("hinges the lid along the back top edge and hangs the strap and belt from the box's middle", (): void => {
  const hung: IAutoMovieVector3[] = [];
  const box: Box = lay(3, hung);
  const lid = box.affordance("lid");
  assert.ok(vclose(lid.frame.translation, { x: 0, y: D.depth, z: 0 }, 1e-15));
  assert.equal(lid.travel, 150);
  assert.deepEqual(hung, [{ x: 0, y: D.depth / 2, z: 0 }, { x: 0, y: D.depth / 2, z: 0 }]);
  assert.ok(vclose(box.affordance("strap").frame.translation, { x: 0, y: D.depth / 2, z: 0 }, 1e-15));
  assert.ok(vclose(box.affordance("belt").frame.translation, { x: 0, y: D.depth / 2, z: 0 }, 1e-15));
});
