import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieMark, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeMarks } from "../../core/AutoMovieArchetypeMarks";
import { ofMarksArchetype } from "./ofMarksArchetype";

// Each contact is turned a quarter about +Z, so its +X runs along world +Y and its +Y along world -X.
const TURNED: IAutoMovieTransform = {
  translation: { x: 1, y: 2, z: 3 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  scale: { x: 1, y: 1, z: 1 },
};
const GRIP: IAutoMovieAffordance = { id: "grip", kind: "handle", frame: TURNED, extent: null, length: 0.4 };
const SEAT: IAutoMovieAffordance = { id: "seat", kind: "seat", frame: TURNED, extent: null, width: 0.4, depth: 0.3 };
const DRAWER: IAutoMovieAffordance = { id: "drawer", kind: "slider", frame: TURNED, extent: null, travel: 0.25 };
const HINGE: IAutoMovieAffordance = { id: "hinge", kind: "hinge", frame: TURNED, extent: null, travel: 90 };

test("draws an arrow along each contact's +Y and the outline of its extent", (): void => {
  for (const [affordance, outline, points] of [
    [GRIP, "segments", [{ x: 1, y: 1.8, z: 3 }, { x: 1, y: 2.2, z: 3 }]],
    // Front left, front right, back right, back left: the back edge lies along -Z.
    [SEAT, "polyline", [{ x: 1, y: 1.8, z: 3 }, { x: 1, y: 2.2, z: 3 }, { x: 1, y: 2.2, z: 2.7 }, { x: 1, y: 1.8, z: 2.7 }]],
    // From the closed drawer to where it stands drawn out by its whole travel.
    [DRAWER, "segments", [{ x: 1, y: 2, z: 3 }, { x: 1, y: 2.25, z: 3 }]],
    [HINGE, null, []],
  ] satisfies [IAutoMovieAffordance, IAutoMovieMark["shape"]["type"] | null, IAutoMovieVector3[]][]) {
    const marks: IAutoMovieMark[] = ofMarksArchetype("thing", [affordance], undefined, 0.05);
    assert.equal(marks.length, outline === null ? 1 : 2, affordance.id);
    assert.equal(marks[0]!.shape.type, "arrows");
    same(places(marks[0]!), [{ x: 1, y: 2, z: 3 }, { x: 0.95, y: 2, z: 3 }]);
    if (outline === null) continue;
    const shape: IAutoMovieMark["shape"] = marks[1]!.shape;
    assert.equal(shape.type, outline, affordance.id);
    assert.ok(shape.type !== "polyline" || shape.closed, affordance.id);
    same(places(marks[1]!), points);
  }
});

test("names each mark after its affordance and groups it by kind, in the list's order", (): void => {
  assert.deepEqual(
    ofMarksArchetype("set/chair", [SEAT, GRIP]).map((mark: IAutoMovieMark): string => `${mark.path} ${mark.kind} ${mark.shape.type}`),
    [
      "set/chair/affordance/seat affordance/seat arrows",
      "set/chair/affordance/seat affordance/seat polyline",
      "set/chair/affordance/grip affordance/handle arrows",
      "set/chair/affordance/grip affordance/handle segments",
    ],
  );
});

test("draws the default arrow length when none is asked", (): void => {
  assert.ok(AutoMovieArchetypeMarks.ARROW > 0);
  const [origin, tip] = places(ofMarksArchetype("thing", [HINGE])[0]!);
  assert.ok(Math.abs(Math.hypot(tip!.x - origin!.x, tip!.y - origin!.y, tip!.z - origin!.z) - AutoMovieArchetypeMarks.ARROW) <= 1e-12);
});

test("places every drawn point by the archetype's placement", (): void => {
  const placement: IAutoMovieTransform = {
    translation: { x: 3, y: 0.5, z: -2 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    scale: { x: 1, y: 1, z: 1 },
  };
  const affordances: IAutoMovieAffordance[] = [GRIP, SEAT, DRAWER, HINGE];
  const still: IAutoMovieMark[] = ofMarksArchetype("thing", affordances, undefined, 0.05);
  const moved: IAutoMovieMark[] = ofMarksArchetype("thing", affordances, placement, 0.05);
  assert.equal(moved.length, still.length);
  for (const [k, mark] of moved.entries())
    same(
      places(mark),
      places(still[k]!).map((point: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieArchetypeFrame.point(placement, point)),
    );
});

/**
 * The places a mark draws: an arrow's origin and tip, or an outline's points in order.
 */
function places(mark: IAutoMovieMark): IAutoMovieVector3[] {
  const shape: IAutoMovieMark["shape"] = mark.shape;
  const flat: number[] =
    shape.type === "arrows"
      ? [...shape.origins, ...shape.origins.map((value: number, k: number): number => value + shape.vectors[k]!)]
      : shape.type === "segments" || shape.type === "polyline"
        ? shape.points
        : [];
  const points: IAutoMovieVector3[] = [];
  for (let k: number = 0; k + 2 < flat.length; k += 3) points.push({ x: flat[k]!, y: flat[k + 1]!, z: flat[k + 2]! });
  return points;
}

function same(actual: readonly IAutoMovieVector3[], expected: readonly IAutoMovieVector3[]): void {
  assert.equal(actual.length, expected.length);
  for (const [k, point] of actual.entries())
    assert.ok(
      Math.hypot(point.x - expected[k]!.x, point.y - expected[k]!.y, point.z - expected[k]!.z) <= 1e-12,
      `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
    );
}
