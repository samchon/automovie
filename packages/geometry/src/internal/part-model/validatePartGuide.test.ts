import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelProducts,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { validatePartGuide } from "./validatePartGuide";

/** A joint that stands on the one before it. Its line is its own `+Y`. */
interface ILink {
  readonly at: IAutoMovieVector3;
  readonly turn?: IAutoMovieQuaternion;
  readonly unit: "deg" | "m";
  readonly range: readonly [number, number] | null;
  readonly home?: number;
}

const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** Takes `+Y` to `+Z`. */
const LYING: IAutoMovieQuaternion = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
/** Takes `+Y` to `-X`. */
const ACROSS: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

const hinge = (
  at: IAutoMovieVector3,
  range: readonly [number, number] | null,
  turn: IAutoMovieQuaternion = UPRIGHT,
): ILink => ({ at, turn, unit: "deg", range });

/** Counts how often a joint is asked for. */
class AskedMap<Value> extends Map<string, Value> {
  public asked: number = 0;

  public override get(key: string): Value | undefined {
    ++this.asked;
    return super.get(key);
  }
}

/**
 * Check a guide between a point of the root and a point on the last of a chain of joints.
 * `swapped` names the moving port first.
 */
function check(
  links: readonly ILink[],
  still: IAutoMovieVector3,
  moving: IAutoMovieVector3,
  gap: number,
  swapped: boolean = false,
): { readonly issues: ModelIssues; readonly asked: number } {
  const joints: AskedMap<IAutoMovieModelProducts.IJoint> = new AskedMap();
  const homes: Map<string, number> = new Map();
  const frames: Map<string, IAutoMovieTransform> = new Map([["root", place(v(0, 0, 0))]]);
  const parents: Map<string, string | null> = new Map([["root", null]]);
  for (const [i, { at, turn, unit, range, home = 0 }] of links.entries()) {
    const parent: string = i === 0 ? "root" : `j${i - 1}`;
    joints.set(`j${i}`, {
      id: `j${i}`, kind: unit === "deg" ? "hinge" : "slider", parent: i === 0 ? null : parent,
      rest: place(at, turn), parts: [], axes: [{ channel: "travel", direction: v(0, 1, 0), unit, range }],
    });
    homes.set(`j${i}`, home);
    frames.set(`j${i}`, place(at, turn));
    parents.set(`j${i}`, parent);
  }
  const port = (link: string, at: IAutoMovieVector3): IAutoMovieGeometryPartCompiled.IPort => {
    const { translation, rotation } = frames.get(link)!;
    // The inverse of a unit turn has its axis reversed.
    const [x, y, z] = turned(
      { x: -rotation.x, y: -rotation.y, z: -rotation.z, w: rotation.w },
      [at.x - translation.x, at.y - translation.y, at.z - translation.z],
    );
    return { link, frame: place(v(x, y, z)), restFrame: place(at), accepts: "both", occurrence: [] };
  };
  const ports = [port("root", still), port(`j${links.length - 1}`, moving)] as const;
  const issues: ModelIssues = new ModelIssues();
  validatePartGuide(
    ports[swapped ? 1 : 0], ports[swapped ? 0 : 1], gap, joints, homes, frames, parents, ["guide"], issues,
  );
  return { issues, asked: joints.asked };
}

function place(at: IAutoMovieVector3, turn: IAutoMovieQuaternion = UPRIGHT): IAutoMovieTransform {
  return { translation: at, rotation: turn, scale: v(1, 1, 1) };
}

/** Turn a vector by the matrix of a unit quaternion. */
function turned(
  { x, y, z, w }: IAutoMovieQuaternion,
  [a, b, c]: readonly [number, number, number],
): readonly [number, number, number] {
  return [
    (1 - 2 * (y * y + z * z)) * a + 2 * (x * y - z * w) * b + 2 * (x * z + y * w) * c,
    2 * (x * y + z * w) * a + (1 - 2 * (x * x + z * z)) * b + 2 * (y * z - x * w) * c,
    2 * (x * z - y * w) * a + 2 * (y * z + x * w) * b + (1 - 2 * (x * x + y * y)) * c,
  ];
}

/** The one distance that a guide is told for. */
function toldApart(issues: ModelIssues): number {
  assert.deepEqual(issues.warnings, []);
  assert.deepEqual(issues.errors.map(({ kind }) => kind), ["range"]);
  return Number(issues.errors[0]!.value);
}

function assertSilent({ errors, warnings }: ModelIssues): void {
  assert.deepEqual([...errors, ...warnings], []);
}

describe("guides over the travel of the joints between their ports", () => {
  /**
   * Turns of 0 to 120 and 0 to 80 degrees about one line reach 180 together, where two points
   * a metre from it stand 2 m apart. Their ends and middles sum up to 160 and 200, 1.9696 m.
   */
  test("finds a greatest distance that no end and no middle of the travel shows", () => {
    const turns: readonly ILink[] = [hinge(v(0, 0, 0), [0, 120]), hinge(v(0, 0.4, 0), [0, 80])];
    const point: IAutoMovieVector3 = v(0, 0, 1);
    // The control: a reader of the ends and middles alone admits the gap that is refused here.
    const shown: number = Math.max(...[0, 60, 120].flatMap((one) =>
      [0, 40, 80].map((two) => 2 * Math.sin(((one + two) * Math.PI) / 360))));
    assert.ok(shown < 1.98);
    for (const swapped of [false, true]) {
      assert.ok(nclose(toldApart(check(turns, point, point, 1.98, swapped).issues), 2, 1e-12));
      assertSilent(check(turns, point, point, 2, swapped).issues);
    }
  });

  /**
   * 1. A slide of 1 m carries a point from 1 m to 2 m off the other port.
   * 2. A turn of 0 to 90 degrees takes +Z to +X, toward the other port. Turned the other way
   *    it would part them by 2 m.
   */
  test("moves the port that the joint carries, whichever is named first", () => {
    const slide: ILink = { at: v(0, 0, 0), unit: "m", range: [0, 1] };
    for (const swapped of [false, true]) {
      assert.ok(nclose(toldApart(check([slide], v(0, 0, 1), v(0, 1, 1), 1.5, swapped).issues), 2, 1e-12));
      assertSilent(check([slide], v(0, 0, 1), v(0, 1, 1), 2, swapped).issues);
      const quarter: ModelIssues = check([hinge(v(0, 0, 0), [0, 90])], v(1, 0, 0), v(0, 0, 1), 1, swapped).issues;
      assert.ok(nclose(toldApart(quarter), Math.SQRT2, 1e-12));
    }
  });

  /**
   * Turns about one line add up to one, with a slide along it anywhere between them. Each of
   * them turns by 20 degrees, so `n` of them part two points a metre from the line by the
   * chord of 20n degrees.
   */
  test("asks for each joint of a shaft as often as there are joints, not combinations", () => {
    for (const count of [2, 4, 8]) {
      const shaft: ILink[] = Array.from({ length: count }, (_, i) => hinge(v(0, i * 0.1, 0), [0, 20]));
      shaft.splice(1, 0, { at: v(0, 0.05, 0), unit: "m", range: [0, 0.5] });
      const { issues, asked } = check(shaft, v(0, 0, 1), v(0, 0, 1), 0.1);
      const chord: number = 2 * Math.sin((count * 10 * Math.PI) / 180);
      assert.ok(nclose(toldApart(issues), Math.sqrt(chord * chord + 0.25), 1e-9), `${count} turns`);
      assert.ok(asked <= 2 * shaft.length, `${asked} for ${shaft.length} joints`);
      // A second bearing on the line stays there.
      assertSilent(check(shaft.slice(0, 1), v(0, 0.3, 0), v(0, 0.3, 0), 0).issues);
    }
  });

  /** Two arms of 1 m and 0.5 m reach 1.5 m from a shoulder, and the port stands 0.5 m off it. */
  test("finds where two parallel turns stretch an arm away from the other port", () => {
    const arm: readonly ILink[] = [hinge(v(0, 0, 0), null), hinge(v(1, 0, 0), null)];
    const [still, tip]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [v(0.3, 0, 0.4), v(1.5, 0, 0)];
    assert.ok(nclose(toldApart(check(arm, still, tip, 1.9999).issues), 2, 1e-5));
    assertSilent(check(arm, still, tip, 2).issues);
    // A gap that the arm cannot leave at all takes no search.
    assertSilent(check(arm, still, tip, 10).issues);
  });

  /** Turns about skew lines have no common one, so every degree of both is asked for comparison. */
  test("finds the greatest distance over two skew turns", () => {
    const [first, second]: readonly [readonly [number, number], readonly [number, number]] = [[-35, 70], [10, 145]];
    const links: readonly ILink[] = [hinge(v(0.1, 0, 0), first), hinge(v(0.2, 0.3, 0.9), second, ACROSS)];
    const [still, tip]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [v(0.4, 0.2, -0.1), v(0.3, 0.5, 1.4)];
    let greatest: number = 0;
    for (let one: number = first[0]; one <= first[1]; ++one)
      for (let two: number = second[0]; two <= second[1]; ++two) {
        const [a, b]: readonly [number, number] = [one * (Math.PI / 180), two * (Math.PI / 180)];
        // The second one turns about -X through its place, the first about +Y through its own.
        const [y, z]: readonly [number, number] = [tip.y - 0.3, tip.z - 0.9];
        const [up, far]: readonly [number, number] =
          [0.3 + y * Math.cos(b) + z * Math.sin(b), 0.9 - y * Math.sin(b) + z * Math.cos(b)];
        const [x, w]: readonly [number, number] =
          [0.2 * Math.cos(a) + far * Math.sin(a), far * Math.cos(a) - 0.2 * Math.sin(a)];
        greatest = Math.max(greatest, Math.hypot(0.1 + x - still.x, up - still.y, w - still.z));
      }
    // A degree off the greatest is at most a few tenths of a millimetre short of it.
    const told: number = toldApart(check(links, still, tip, greatest - 1e-3).issues);
    assert.ok(told >= greatest - 1e-9 && told < greatest + 5e-4, `${told} beside ${greatest}`);
    assertSilent(check(links, still, tip, greatest + 1e-3).issues);
  });

  /**
   * Free turns lay the shortest chain over their lines straight, so the gap that it needs is
   * known without a search. The control: one micrometre less is refused.
   */
  test("settles free skew turns at the very distance that they reach", () => {
    const links: readonly ILink[] = Array.from({ length: 6 }, (_, i) =>
      hinge(v(0.3 * i, 0.2 * (i % 2), 0.1 * (i % 3)), null, [UPRIGHT, LYING, ACROSS][i % 3]!));
    const [still, tip]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [v(-0.2, 0.1, 0.3), v(1.7, 0.3, 0.2)];
    for (const count of [2, 3, 6]) {
      const chain: readonly ILink[] = links.slice(0, count);
      const reach: number = toldApart(check(chain, still, tip, 0.5).issues);
      assertSilent(check(chain, still, tip, reach + 1e-5).issues);
      assert.ok(toldApart(check(chain, still, tip, reach - 1e-6).issues) >= reach - 1e-6);
    }
  });

  /** Six skew turns between stops are more than the search settles, and it says so. */
  test("tells the bound that a search of many skew turns ends with", () => {
    const links: readonly ILink[] = Array.from({ length: 6 }, (_, i) =>
      hinge(v(0.3 * i, 0.2 * (i % 2), 0.1 * (i % 3)), [-50, 60], [UPRIGHT, LYING, ACROSS][i % 3]!));
    const [still, tip]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [v(-0.2, 0.1, 0.3), v(1.7, 0.3, 0.2)];
    const greatest: number = toldApart(check(links, still, tip, 0.5).issues);
    const { errors, warnings } = check(links, still, tip, greatest + 1e-3).issues;
    assert.deepEqual(errors, []);
    assert.deepEqual(warnings.map(({ kind }) => kind), ["unsupported"]);
    const poses: number = Number(/(\d+) poses/.exec(warnings[0]!.reason)![1]);
    assert.ok(poses <= 6 * 512, warnings[0]!.reason);
  });

  /**
   * Two slides at an obtuse angle, each of 10 micrometres both ways. From the middle, moving
   * one after the other ends at the nearer corner of their travel, 1.94 slides off, and the
   * farther corner stands 2.33 slides off.
   */
  test("decides a gap that lies less than the drawn resolution below the greatest distance", () => {
    const a: number = 1e-5;
    // Half the angle from +Y to (1, 0, 0) and to (-0.8, 0.6, 0) about +Z.
    const slides: readonly ILink[] = [
      { at: v(0, 0, 0), turn: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 }, unit: "m", range: [-a, a] },
      { at: v(0, 0, 0), turn: { x: 0, y: 0, z: Math.sqrt(0.2), w: Math.sqrt(0.8) }, unit: "m", range: [-a, a] },
    ];
    const tip: IAutoMovieVector3 = v(0.1 * a, a, 0);
    for (const swapped of [false, true]) {
      const greatest: number = toldApart(check(slides, v(0, 0, 0), tip, 2.1 * a, swapped).issues);
      assert.ok(greatest > 2.1 * a && greatest < Math.sqrt(5.45) * a + 1e-12, `${greatest}`);
      assertSilent(check(slides, v(0, 0, 0), tip, 2.34 * a, swapped).issues);
      assertSilent(check(slides, v(0, 0, 0), tip, 3.1 * a, swapped).issues);
    }
  });

  test("refuses a gap that is no length", () => {
    const { errors } = check([hinge(v(0, 0, 0), null)], v(0, 0, 0), v(0, 0, 0), -1).issues;
    assert.deepEqual(errors.map(({ kind, value }) => [kind, value]), [["range", -1]]);
  });

  test("precomputes revolute range endpoints once outside the pose search (NM50)", async () => {
    const { measureGuideSeparation } = await import("./measureGuideSeparation");
    let rangeReads: number = 0;
    const rawSteps = [
      { turns: true, origin: v(0.1, 0, 0), axis: v(0, 1, 0), range: [-35, 70] as readonly [number, number] },
      { turns: true, origin: v(0.2, 0.3, 0.9), axis: v(-1, 0, 0), range: [10, 145] as readonly [number, number] },
    ];
    const trackedSteps = rawSteps.map((step) =>
      new Proxy(step, {
        get(target, prop, receiver) {
          if (prop === "range") rangeReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      }),
    );
    const baseline = measureGuideSeparation(rawSteps, v(0.4, 0.2, -0.1), v(0.3, 0.5, 1.4), 1.5);
    const actual = measureGuideSeparation(trackedSteps, v(0.4, 0.2, -0.1), v(0.3, 0.5, 1.4), 1.5);
    assert.deepEqual(actual, baseline);
    assert.ok(actual.settled && actual.greatest > 1.5);
    // Old measureGuideSeparation read step.range inside farthest() on every climb round (> 20 reads);
    // precomputing step bounds & endpoint trig once outside the loop keeps range reads <= 6 for 2 steps.
    assert.ok(rangeReads <= 6, `expected <= 6 step.range reads for 2 steps, got ${rangeReads}`);
  });
});
