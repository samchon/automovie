import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModelPart, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { prepareEquineHeadClearance } from "./prepareEquineHeadClearance";

const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** A quarter turn about +Z lays a bar's +Y along -X. */
const ACROSS: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
const FORELIMB: readonly string[] = [
  "leftForeHumerus",
  "leftForeRadius",
  "leftForeCannon",
  "leftForePastern",
  "rightForeHumerus",
  "rightForeRadius",
  "rightForeCannon",
  "rightForePastern",
];

function bar(id: string, radius: number, height: number, translation: IAutoMovieVector3, rotation: IAutoMovieQuaternion): IAutoMovieModelPart {
  return {
    id,
    name: null,
    geometry: { type: "primitive", shape: { type: "capsule", radius, height } },
    material: null,
    attachedBone: null,
    transform: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
}

/** An upright neck from y 1 to 1.6 and head from 1.6 to 2.1, every forelimb bar a metre aside but the cannon placed at a height. */
function horse(cannon: number | null): IAutoMovieModelPart[] {
  return [
    bar("neck", 0.12, 0.6, { x: 0, y: 1.3, z: 0 }, UPRIGHT),
    bar("head", 0.1, 0.5, { x: 0, y: 1.85, z: 0 }, UPRIGHT),
    ...FORELIMB.map((id: string): IAutoMovieModelPart =>
      id === "leftForeCannon" && cannon !== null
        ? bar(id, 0.04, 1, { x: 0, y: cannon, z: 0 }, ACROSS)
        : bar(id, 0.04, 0.3, { x: id.startsWith("left") ? 1 : -1, y: 0.5, z: 0 }, UPRIGHT),
    ),
  ];
}

const FAR: IAutoMovieVector3 = { x: 0, y: 3, z: 0 };

describe("prepareEquineHeadClearance", (): void => {
  const check = prepareEquineHeadClearance({ archetype: "horse", parts: horse(null) });

  // Work-count guard: the bars' slots are found in the source once, so a
  // check reads one slot per bar, the head, eight forelimb bars and the neck
  // for the forelimbs that do not bear the target, however many other parts
  // the pose carries. A reordered pose, whose slots no longer match, must
  // search instead.
  test("reads one slot per bar per check regardless of the pose's other parts, and searches only a reordered pose", (): void => {
    const extra: IAutoMovieModelPart[] = Array.from({ length: 200 }, (_unused: unknown, k: number): IAutoMovieModelPart =>
      bar(`mane${k}`, 0.01, 0.1, { x: 5, y: 1, z: k }, UPRIGHT));
    const sourced = prepareEquineHeadClearance({ archetype: "horse", parts: [...horse(null), ...extra] });
    function counted(parts: IAutoMovieModelPart[]): { parts: IAutoMovieModelPart[]; reads: () => number } {
      let reads: number = 0;
      const view: IAutoMovieModelPart[] = new Proxy(parts, {
        get(target: IAutoMovieModelPart[], prop: string | symbol, receiver: unknown): unknown {
          if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
          return Reflect.get(target, prop, receiver);
        },
      });
      return { parts: view, reads: () => reads };
    }
    for (const [cannon, refused] of [[null, false], [1.9, true], [null, false], [1.9, true]] as const) {
      const pose = counted([...horse(cannon), ...extra]);
      const errors = sourced({ parts: pose.parts }, FAR);
      assert.equal(errors.length !== 0, refused, `${cannon}`);
      // No forelimb bears the far target, so the neck is read too.
      assert.equal(pose.reads(), 10, `${cannon}`);
    }
    const reordered = counted([...extra, ...horse(null)]);
    assert.deepEqual(sourced({ parts: reordered.parts }, FAR), []);
    assert.ok(reordered.reads() > 200, String(reordered.reads()));
  });

  test("admits a reach clear of the forelimbs", (): void => {
    assert.deepEqual(check({ parts: horse(null) }, FAR), []);
  });

  test("refuses a head passing through a forelimb bar that does not bear the target", (): void => {
    const [error] = check({ parts: horse(1.9) }, FAR);
    assert.ok(error !== undefined && error.domain === "archetype");
    assert.match(error.reason, /^the head reaches the target only through the leftForeCannon/);
  });

  test("admits the forelimb bar that bears the target", (): void => {
    assert.deepEqual(check({ parts: horse(1.9) }, { x: 0.3, y: 1.9, z: 0 }), []);
  });

  test("checks the neck against the forelimb bars the head cleared", (): void => {
    const [error] = check({ parts: horse(1.2) }, FAR);
    assert.ok(error !== undefined && error.domain === "archetype");
    assert.match(error.reason, /^the neck reaches the target only through the leftForeCannon/);
  });
});
