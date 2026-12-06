import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { EQUINE_SADDLE_TREE_STOCK } from "./EQUINE_SADDLE_TREE_STOCK";
import { EQUINE_SADDLE_TREE_WIDTHS } from "./EQUINE_SADDLE_TREE_WIDTHS";
import type { IEquineSaddleTreeBar } from "./IEquineSaddleTreeBar";
import type { IEquineSaddleTreeProps } from "./IEquineSaddleTreeProps";
import { layEquineSaddleTree } from "./layEquineSaddleTree";

/** A 0.5 m tree centred on the origin, 1.6 m up, over a round barrel 1.25 m up. */
const PROPS: IEquineSaddleTreeProps = {
  centre: 0,
  top: 1.6,
  length: 0.5,
  bar: 0.05,
  trickGripHalf: undefined,
  footrests: { left: "leftStirrup", right: "rightStirrup" },
  barrel: {
    from: { x: 0, y: 1.25, z: -0.5 },
    to: { x: 0, y: 1.25, z: 0.5 },
    section: { halfWidth: 0.3, halfDepth: 0.3 },
  },
  share: 2,
};

/** The grips' rise above the deck to their axes plus their radius: 0.045 m. */
const RISE: number = EQUINE_SADDLE_TREE_STOCK.gripRise + EQUINE_SADDLE_TREE_STOCK.gripRadius;

function lay(props: IEquineSaddleTreeProps): { edge: IEquineSaddleTreeBar; model: AutoMovieArchetype<AutoMovieArchetypeEquine.Affordance, AutoMovieArchetypeEquine.Dimension> } {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeEquine.Affordance, AutoMovieArchetypeEquine.Dimension>({
    name: "saddle",
    material: "leather",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>("saddle", AutoMovieArchetypeEquine.UNITS, undefined, {}),
  });
  const edge: IEquineSaddleTreeBar = layEquineSaddleTree(builder, props);
  return { edge, model: builder.build(1) };
}

describe("layEquineSaddleTree", (): void => {
  test("returns the tree's edge at the stirrup bar: the twist's half width, the deck's middle", (): void => {
    const { edge } = lay(PROPS);
    assert.ok(Math.abs(edge.x - EQUINE_SADDLE_TREE_WIDTHS.twist / 2) <= 1e-12);
    assert.ok(Math.abs(edge.y - (PROPS.top - EQUINE_SADDLE_TREE_STOCK.deck / 4)) <= 1e-12);
  });

  test("seats the rider astride over the flat region between the cantle's and the twist's ramps", (): void => {
    const { model } = lay(PROPS);
    const seat = model.affordance("seat");
    const back: number = PROPS.centre - PROPS.length / 2 + RISE;
    const front: number = PROPS.bar - RISE;
    assert.ok(AutoMovieEngineVector3.distance(seat.frame.translation, { x: 0, y: PROPS.top, z: front }) <= 1e-12);
    assert.ok(seat.depth !== undefined && Math.abs(seat.depth - (front - back)) <= 1e-12);
    assert.equal(seat.width, EQUINE_SADDLE_TREE_WIDTHS.broad);
    assert.equal(seat.astride, true);
    assert.equal(seat.mount, "left");
    assert.deepEqual(seat.footrests, PROPS.footrests);
  });

  test("lays the pommel and cantle grips across the tree's ends, a grip's rise above the deck", (): void => {
    const { model } = lay(PROPS);
    for (const [id, z] of [
      ["pommel", PROPS.centre + PROPS.length / 2],
      ["cantle", PROPS.centre - PROPS.length / 2],
    ] satisfies ["pommel" | "cantle", number][]) {
      const grip = model.affordance(id);
      assert.ok(AutoMovieEngineVector3.distance(grip.frame.translation, { x: 0, y: PROPS.top + EQUINE_SADDLE_TREE_STOCK.gripRise, z }) <= 1e-12, id);
      assert.equal(grip.aperture, 2 * EQUINE_SADDLE_TREE_STOCK.gripRadius);
      assert.equal(grip.length, 2 * EQUINE_SADDLE_TREE_STOCK.gripHalf);
    }
  });

  test("lays the panels on both sides over the barrel, and none off its length", (): void => {
    const ids: string[] = lay(PROPS).model.parts.map((part: IAutoMovieModelPart): string => part.id);
    for (const id of ["saddle-panel-pan--1", "saddle-panel-pan-1", "saddle-panel-waist--1", "saddle-panel-waist-1"]) assert.ok(ids.includes(id), id);
    const off: string[] = lay({ ...PROPS, barrel: { ...PROPS.barrel, from: { x: 0, y: 1.25, z: 1 }, to: { x: 0, y: 1.25, z: 2 } } }).model.parts.map((part: IAutoMovieModelPart): string => part.id);
    assert.ok(!off.some((id: string): boolean => id.startsWith("saddle-panel-")));
  });
});
