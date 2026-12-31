import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParts } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { layHumanHeadLayout } from "../model/layHumanHeadLayout";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_ARM_FORM } from "./limb/HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "./limb/IHumanLimbForm";
import { sketchHumanSkin } from "./sketchHumanSkin";

test("a back tape shorter than the vertical between its landmarks reports the actual arc", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.child;
  const known = humanBodyAnatomyResolve(params);
  const drop = known.cervicaleHeight - known.waistHeight;
  const body = { ...known, backNeckToWaist: drop / 2 };
  const { sketches, notes } = sketchHumanSkin(
    humanCanonicalJointsOf(params), body, humanHeadAnatomyResolve(params, body),
  );
  const trunk = sketches.trunk!;
  assert.ok(trunk.end);
  const back = [...trunk.rows.map((row) => row[0]!), trunk.end];
  // Cut each end of the polyline at its own height, including partial edges.
  function endpoint(y: number): AutoMovieVector3Tuple {
    const i = back.findIndex((point) => point[1] >= y);
    assert.ok(i > 0, `No crossing at ${y} mm`);
    const [, low, from] = back[i - 1]!;
    const [, high, to] = back[i]!;
    return [0, y, from + (to - from) * (y - low) / (high - low)];
  }
  const points = [
    endpoint(body.waistHeight),
    ...back.filter(([, y]) => y > body.waistHeight && y < body.cervicaleHeight),
    endpoint(body.cervicaleHeight),
  ];
  const length: number = points.slice(1).reduce((sum, [, y, z], i) => {
    const dy: number = y - points[i]![1];
    const dz: number = z - points[i]![2];
    return sum + Math.sqrt(dy * dy + dz * dz);
  }, 0);
  assert.ok(length > drop);
  const reported = notes.filter(({ node, detail }) => node === "trunk" && detail.includes("backNeckToWaist"));
  assert.equal(reported.length, 1, JSON.stringify({ length, drop, usual: known.backNeckToWaist, reported }));
  assert.ok(reported[0]!.detail.includes(length.toFixed(2)));
  assert.ok(reported[0]!.detail.includes(body.backNeckToWaist.toFixed(2)));
});

for (const person of ["smallWoman", "largeMan"] as const)
  test(`ear profiles share the hollow and leave unrelated sketches unchanged, ${person}`, (): void => {
    const { params } = HUMAN_TEST_PEOPLE[person];
    const measures = humanBodyAnatomyResolve(params);
    const joints = humanCanonicalJointsOf(params);
    const head = humanHeadAnatomyResolve(params, measures);
    const sketch = (ears?: IAutoMovieHumanParts["ears"]) =>
      sketchHumanSkin(joints, measures, head, undefined, undefined, { ears }).sketches;
    const custom = { factory: "outline", revision: "1", reach: [1, 0.9, 1.1, 1] };
    const base = sketch();
    const right = sketch({ right: custom });
    const left = sketch({ left: custom });
    const both = sketch({ left: custom, right: structuredClone(custom) });
    for (const name of ["ear", "earHollow"]) {
      assert.deepEqual(right[name], base[name]);
      assert.deepEqual(left[name + ".right"], base[name]);
      assert.notDeepEqual(left[name], base[name]);
      assert.deepEqual(right[name + ".right"], left[name]);
      assert.deepEqual(both[name], left[name]);
      assert.ok(!Object.hasOwn(both, name + ".right"));
    }
    for (const [name, original] of Object.entries(base))
      if (name !== "ear" && name !== "earHollow")
        for (const changed of [left, right, both])
          assert.deepEqual(changed[name], original);
  });

test("custom part form overrides change the overridden sketch while omitted parts keep defaults", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const measures = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const head = humanHeadAnatomyResolve(params, measures);

  const baseline = sketchHumanSkin(joints, measures, head);
  const customArm: IHumanLimbForm = {
    ...HUMAN_ARM_FORM,
    swellings: {},
  };
  const overridden = sketchHumanSkin(joints, measures, head, undefined, {
    arm: customArm,
  });

  assert.notDeepEqual(overridden.sketches.arm!.rows, baseline.sketches.arm!.rows);
  assert.deepEqual(overridden.sketches.trunk!.rows, baseline.sketches.trunk!.rows);
  assert.deepEqual(overridden.sketches.leg!.rows, baseline.sketches.leg!.rows);
  assert.deepEqual(overridden.sketches.head!.rows, baseline.sketches.head!.rows);
});

test("independent knee tapes stay on their own legs with a fresh or shared head layout", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageMan;
  const body = { ...humanBodyAnatomyResolve(params), midpatellaHeight: 490, calfHeight: 360 };
  const head = humanHeadAnatomyResolve(params, body);
  const joints = { ...humanCanonicalJointsOf(params) };
  // Equal 400 mm vertical spans give an independent ruler even beside the rounded joint.
  for (const side of ["left", "right"])
    for (const [name, height] of [["UpperLeg", 900], ["LowerLeg", 500], ["Foot", 100]] as const) {
      const key = side + name;
      const [x, , z] = joints[key]!;
      joints[key] = [x, height, z];
    }
  const draw = (left: number | undefined, right: number | undefined, shared: boolean) => {
    const { sketches } = sketchHumanSkin(
      joints, body, head, undefined, undefined, undefined, undefined, undefined, undefined,
      shared ? layHumanHeadLayout : undefined,
      { left: { midpatellaHeight: left }, right: { midpatellaHeight: right } },
    );
    const pair = [sketches.leg!, sketches["leg.right"]!];
    for (const [side, height] of [left ?? 490, right ?? 490].entries()) {
      const places = pair[side]?.places;
      assert.ok(places, `Missing leg ${side}`);
      const levels = places.map((place) => 900 - 400 * place);
      for (const tape of [height, body.calfHeight])
        assert.ok(levels.some((y) => Math.abs(y - tape) < 1e-9), JSON.stringify({ side, tape, levels }));
    }
    const median = sketches.trunk!.rows.map((row) => [row[0]!, row[row.length / 2]!]);
    return { pair, median };
  };
  const first = draw(480, 500, false);
  const swapped = draw(500, 480, true);
  const fallback = draw(undefined, 500, true);
  assert.deepEqual(swapped.pair[0], first.pair[1]);
  assert.deepEqual(swapped.pair[1], first.pair[0]);
  assert.deepEqual(fallback.pair[1], first.pair[1]);
  assert.notDeepEqual(fallback.pair[0], first.pair[0]);
  // A reflection exchanges the two halves while both median points stay put.
  assert.deepEqual(swapped.median, first.median);
});
