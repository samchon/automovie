import { AutoMovieEngineCompositionContact } from "@automovie/engine";
import type {
  IAutoMovieMotionInterval,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsAffinePath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Prove contact of capsule shafts with other capsules and spheres.
 *
 * Scenarios:
 *
 * 1. A translating capsule meets a sphere and another capsule at the same
 *    second. Pair order determines each witness orientation, and a query
 *    excluding the closing second returns clear.
 * 2. A rigid capsule rotates into a sphere. Check the enclosure against the
 *    first angular contact and keep uncovered time unresolved.
 * 3. A fixed-orientation Hermite capsule reaches a sphere with its locally
 *    rotated cap. Exact contact belongs to the earlier window's terminal query.
 */
export function test_engine_composition_continuous_capsules(): void {
  const interval: IAutoMovieMotionInterval = { start: 0, end: 1 };
  const binding = AutoMovieEngineCompositionContact.prepareContinuous({
    shapes: [capsule(), sphere(), capsule()],
    pairs: [
      { a: 1, b: 0, windows: [interval] },
      { a: 0, b: 2, windows: [interval] },
    ],
  });
  if (!binding.success) throw new Error("Expected three round shapes.");
  const read = binding.value.preparePaths([
    affine(pose(0), 2, interval),
    affine(pose(1.5, 0.75), 0, interval),
    affine(pose(1.5, 0.25), 0, interval),
  ]);
  if (!read.success) throw new Error("Expected covered affine paths.");
  const tied = read.value.first(interval);
  TestValidator.predicate(
    "the radius sum leaves 1 metre to travel before both shafts touch",
    tied.type === "hits" &&
      tied.time === 0.5 &&
      tied.hits.length === 2 &&
      tied.hits.every(
        (hit, i) =>
          hit.pair === i &&
          hit.contact === "touch" &&
          hit.bracket.start === 0.5 &&
          hit.bracket.end === 0.5 &&
          hit.witness?.pointA.x === 1.25 &&
          hit.witness.pointB.x === 1.25 &&
          hit.witness.normal.x === (i === 0 ? -1 : 1),
      ),
  );
  TestValidator.equals(
    "the query ending at first contact excludes both tied contacts",
    "clear",
    read.value.first({ start: 0, end: 0.5 }).type,
  );
  const terminal = read.value.terminal(0.5);
  TestValidator.predicate(
    "the terminal query includes both exact closing contacts",
    terminal.type === "hits" &&
      terminal.hits.length === 2 &&
      terminal.hits.every(({ contact }) => contact === "terminal-touch"),
  );

  const rotating = AutoMovieEngineCompositionContact.prepareContinuous({
    shapes: [capsule(), sphere()],
    pairs: [{ a: 0, b: 1, windows: [interval] }],
  });
  if (!rotating.success) throw new Error("Expected a capsule and a sphere.");
  const moving: IAutoMovieResolveContactEvents.IContinuousPath = {
    type: "rigid",
    speed: [{ ...interval, speed: 2.5 }],
    at(t: number): IAutoMovieRigidTransform {
      return {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: t, w: 1 },
      };
    },
  };
  const target: IAutoMovieResolveContactEventsAffinePath = affine(
    pose(-0.8, 0.6),
    0,
    interval,
  );
  const rotated = rotating.value.preparePaths([moving, target]);
  if (!rotated.success) throw new Error("Expected certified rotating paths.");
  const width: number = 1e-4;
  const rotation = rotated.value.first(interval, width);
  // The perpendicular offset is sin(atan2(0.8, 0.6) - 2 atan(t)). Its
  // projection has length sqrt(0.75) at contact, inside the capsule's axis.
  const expected: number = Math.tan(
    (Math.atan2(0.8, 0.6) - Math.asin(0.5)) / 2,
  );
  TestValidator.predicate(
    "the rotating shaft brackets first contact under its material-speed bound",
    rotation.type === "hits" &&
      rotation.hits.length === 1 &&
      rotation.hits[0]!.bracket.start <= expected &&
      expected <= rotation.hits[0]!.bracket.end &&
      nclose(rotation.time, expected, width) &&
      rotation.hits[0]!.upper <= 0,
  );
  const early = rotating.value.preparePaths([
    { ...moving, speed: [{ start: 0, end: 0.0625, speed: 2.5 }] },
    target,
  ]);
  if (!early.success) throw new Error("Expected a short certified path.");
  const covered = early.value.first(interval, width);
  TestValidator.predicate(
    "missing suffix coverage cannot prove a later contact",
    covered.type === "unresolved" && covered.issues[0]?.reason === "coverage",
  );

  const horizontal: IAutoMoviePhysicalShapeCapsule = {
    ...capsule(),
    transform: { ...pose(0), rotation: { x: 0, y: 0, z: 1, w: 1 } },
  };
  const carried = AutoMovieEngineCompositionContact.prepareContinuous({
    shapes: [horizontal, sphere()],
    pairs: [{ a: 0, b: 1, windows: [{ start: 0, end: 0.5 }] }],
  });
  if (!carried.success) throw new Error("Expected the horizontal capsule.");
  const fed = carried.value.preparePaths([
    {
      type: "polynomial-translation",
      rotation: pose(0).rotation,
      intervals: [
        {
          ...interval,
          startState: [0, 0, 0],
          endState: [2, 0, 0],
          first: [2, 0, 0],
          last: [2, 0, 0],
        },
      ],
    },
    affine(pose(2.5), 0, interval),
  ]);
  if (!fed.success) throw new Error("Expected affine-speed Hermite cells.");
  TestValidator.equals(
    "the pair's closing second is outside the ordinary search",
    "clear",
    fed.value.first(interval).type,
  );
  const cap = fed.value.terminal(0.5);
  TestValidator.predicate(
    "the locally rotated cap contacts at x = 2.25 in its terminal query",
    cap.type === "hits" &&
      cap.hits[0]?.contact === "terminal-touch" &&
      cap.hits[0]?.witness?.pointA.x === 2.25 &&
      cap.hits[0]?.witness?.pointB.x === 2.25,
  );
}

function pose(x: number, y: number = 0): IAutoMovieRigidTransform {
  return { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function capsule(): IAutoMoviePhysicalShapeCapsule {
  return {
    id: "capsule",
    kind: "capsule",
    material: "solid",
    radius: 0.25,
    halfLength: 1,
    transform: pose(0),
  };
}

function sphere(): IAutoMoviePhysicalShapeSphere {
  return {
    id: "sphere",
    kind: "sphere",
    material: "solid",
    radius: 0.25,
    transform: pose(0),
  };
}

function affine(
  origin: IAutoMovieRigidTransform,
  x: number,
  interval: IAutoMovieMotionInterval,
): IAutoMovieResolveContactEventsAffinePath {
  return { type: "affine", interval, origin, velocity: { x, y: 0, z: 0 } };
}
