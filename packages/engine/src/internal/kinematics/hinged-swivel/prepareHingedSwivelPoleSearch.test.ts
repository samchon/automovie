import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHingedSwivelPoleSearch } from "./prepareHingedSwivelPoleSearch";

interface IProbe {
  angle: number;
  cost: number;
}

// The cost is the distance from 47 degrees, plus a branch's penalty.
function probe(penalty: number = 0): (angle: number) => IProbe {
  return (angle: number): IProbe => ({ angle, cost: Math.abs(angle - 47) + penalty });
}
const better = (a: IProbe, b: IProbe): boolean => a.cost < b.cost;
const keep = (read: (angle: number) => IProbe, angle: number): IProbe => read(angle);

describe("prepareHingedSwivelPoleSearch", () => {
  test("climbs from the pole by doubling steps and settles by halving them", () => {
    // From 0: 10 is better, 30 better again, 70 worse; halving reaches 50, and neither 40 nor 60 beats it.
    const found = prepareHingedSwivelPoleSearch<IProbe>({ better, refine: keep, step: 10 })({
      branches: [{ probe: probe(), refused: null }],
      pole: () => 0,
    });
    assert.deepEqual(found, { angle: 50, cost: 3 });
  });

  test("hands the climbed angle to the refinement and keeps the better result", () => {
    const exact = (read: (angle: number) => IProbe): IProbe => read(47);
    const found = prepareHingedSwivelPoleSearch<IProbe>({ better, refine: exact, step: 10 })({
      branches: [{ probe: probe(), refused: null }],
      pole: () => 0,
    });
    assert.deepEqual(found, { angle: 47, cost: 0 });
  });

  test("starts from the nearest ring of unrefused angles around the pole", () => {
    // Steps that touch (-15, 15) are refused, so the search starts at 30 and still settles at 50.
    const refused = (low: number, high: number): boolean => low < 15 && high > -15;
    const seen: number[] = [];
    const found = prepareHingedSwivelPoleSearch<IProbe>({ better, refine: keep, step: 10 })({
      branches: [
        {
          probe: (angle: number): IProbe => {
            seen.push(angle);
            return probe()(angle);
          },
          refused,
        },
      ],
      pole: () => 0,
    });
    assert.deepEqual(seen.slice(0, 2), [-30, 30]);
    assert.deepEqual(found, { angle: 50, cost: 3 });
  });

  test("takes the pole itself unrefined when direct", () => {
    const found = prepareHingedSwivelPoleSearch<IProbe>({ better, refine: () => ({ angle: NaN, cost: -1 }), step: 10, direct: true })({
      branches: [{ probe: probe(), refused: null }],
      pole: () => 0,
    });
    assert.deepEqual(found, { angle: 0, cost: 47 });
  });

  test("keeps the best branch and gives up without a pole", () => {
    const search = prepareHingedSwivelPoleSearch<IProbe>({ better, refine: keep, step: 10 });
    const found = search({ branches: [{ probe: probe(100), refused: null }, { probe: probe(), refused: null }], pole: () => 0 });
    assert.deepEqual(found, { angle: 50, cost: 3 });
    assert.equal(search({ branches: [{ probe: probe(), refused: null }], pole: () => null }), null);
  });
});
