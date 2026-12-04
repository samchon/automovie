import { AutoMovieEngineMotionBound } from "@automovie/engine";
import type {
  IAutoMovieMotionTrajectoryInterval,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsAffinePath,
  IAutoMovieResolveContactEventsPolynomialPath,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/support/numeric/nclose";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Pins exact continuous sphere contact over fixed-orientation Hermite cells.
 *
 * Scenarios:
 * 1. A cubic gives two entries, initial overlap and a closing touch.
 * 2. A repeated root at one third lies between adjacent seconds.
 * 3. A right-hand rate change at a shared knot gives a tangent or a hold.
 * 4. Two roots in one open seconds gap give a resolution issue.
 * 5. Invalid Hermite data and an opaque rigid counterpart are refused.
 * 6. Equal spheres on opposite ends of a 6-8-10 diagonal touch at the origin.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the entry, knot, representability and admission cases.
 * @evidence contracts/development/testing.md#behavioral-verification Binds typed sphere and path data and observes public first, terminal and sample queries.
 * @evidence contracts/development/testing.md#independent-expectations Uses factored cubic, linear and quadratic centre coordinates with a unit radius sum. Their roots and one-sided signs follow directly from the factors.
 */
export function test_engine_geometry_hermite_sphere_contact(): void {
  const sphere: IAutoMoviePhysicalShapeSphere = {
    id: "a",
    kind: "sphere",
    material: "solid",
    radius: 0.5,
    transform: IDENTITY,
  };
  const geometry = AutoMovieEngineMotionBound.timeOfImpact(sphere, {
    ...sphere,
    id: "b",
  });
  if (!geometry.success) throw new Error("Expected a sphere pair.");
  const pair: AutoMovieEngineMotionBound.IImpactBinding = geometry.value;
  const still: IAutoMovieResolveContactEventsAffinePath = stationary(0, 1);
  const diagonal = AutoMovieEngineMotionBound.timeOfImpact(
    { ...sphere, radius: 5 },
    { ...sphere, id: "b", radius: 5 },
  );
  if (!diagonal.success) throw new Error("Expected two radius-five spheres.");
  const fixed = diagonal.value.preparePaths(
    hermite(cell(0, 1, -3, -3, 0, 0, -4)),
    hermite(cell(0, 1, 3, 3, 0, 0, 4)),
  );
  if (!fixed.success) throw new Error("Expected two stationary Hermite paths.");
  const initial = fixed.value.first({ start: 0, end: 1 });
  const touch = initial.type === "hits" ? initial.hits[0] : undefined;
  TestValidator.predicate(
    "initial tangent spheres share the exactly representable origin",
    touch?.contact === "initial-touch" &&
      touch.witness?.pointA.x === 0 &&
      touch.witness.pointA.y === 0 &&
      touch.witness.pointB.x === 0 &&
      touch.witness.pointB.y === 0,
  );
  function bind(
    a: IAutoMovieResolveContactEvents.IContinuousPath,
    b: IAutoMovieResolveContactEvents.IContinuousPath = still,
  ): AutoMovieEngineMotionBound.IImpact {
    const bound = pair.preparePaths(a, b);
    if (!bound.success) throw new Error("Expected covered sphere paths.");
    return bound.value;
  }

  // x = 1 + (1/4 - t)(1/2 - t)(3/4 - t), y = z = 0.
  const cubic = bind(hermite(cell(0, 1, 35 / 32, 29 / 32, -11 / 16, -11 / 16)));
  const later = cubic.first({ start: 5 / 8, end: 1 });
  const earliest = cubic.first({ start: 0, end: 1 });
  const entry = earliest.type === "hits" ? earliest.hits[0] : undefined;
  TestValidator.predicate(
    "first crossing remains independent of a previous query for the later entry",
    later.type === "hits" &&
      later.hits[0]?.contact === "crossing" &&
      later.time === 3 / 4 &&
      entry?.contact === "crossing" &&
      entry.bracket.start === 1 / 4 &&
      entry.bracket.end === 1 / 4 &&
      entry.lower === 0 &&
      entry.upper === 0 &&
      entry.witness !== undefined &&
      nclose(entry.witness.pointA.x, 0.5, 1e-12) &&
      nclose(entry.witness.pointB.x, 0.5, 1e-12),
  );
  const overlap = cubic.first({ start: 3 / 8, end: 1 });
  const sample = cubic.sample(3 / 8);
  TestValidator.predicate(
    "initial overlap has the factored cubic gap",
    overlap.type === "hits" &&
      overlap.hits[0]?.contact === "initial-overlap" &&
      sample !== undefined &&
      nclose(sample.lower, -3 / 512, 1e-12) &&
      nclose(sample.upper, -3 / 512, 1e-12),
  );
  const closing = cubic.terminal(1 / 4);
  TestValidator.predicate(
    "represented end contact belongs to the terminal query",
    cubic.first({ start: 0, end: 1 / 4 }).type === "clear" &&
      closing.type === "hits" &&
      closing.hits[0]?.contact === "terminal-touch",
  );

  // x = 3t - 1, y = 1, so the squared gap is (3t - 1)^2.
  const grazing = bind(hermite(cell(0, 1, -1, 2, 3, 3, 1)));
  const lower: number = 1 / 3;
  const upper: number = lower + 2 ** -54;
  const graze = grazing.first({ start: 0, end: upper });
  const tangent = graze.type === "hits" ? graze.hits[0] : undefined;
  TestValidator.predicate(
    "nonrepresented tangency precedes the upper second",
    grazing.first({ start: 0, end: lower }).type === "clear" &&
      tangent?.contact === "tangent" &&
      tangent.time === lower &&
      tangent.bracket.start === lower &&
      tangent.bracket.end === upper &&
      tangent.lower > 0 &&
      grazing.terminal(upper).type === "clear",
  );

  // A is 4 - 2t. B changes from t to 4 - 3t at 1 s, so distance
  // decreases to 1, then increases. Only B has a knot at the contact.
  const knot = bind(
    hermite(cell(0, 1.5, 4, 1, -2, -2), cell(1.5, 2, 1, 0, -2, -2)),
    hermite(cell(0, 1, 0, 1, 1, 1), cell(1, 2, 1, -2, -3, -3)),
  );
  const shared = knot.first({ start: 0, end: 2 });
  const fromKnot = knot.first({ start: 1, end: 2 });
  TestValidator.predicate(
    "right cell owns the shared knot",
    shared.type === "hits" &&
      shared.hits[0]?.contact === "tangent" &&
      shared.time === 1 &&
      shared.hits[0].bracket.start === 1 &&
      shared.hits[0].bracket.end === 1 &&
      fromKnot.type === "hits" &&
      fromKnot.hits[0]?.contact === "initial-touch",
  );
  const hold = bind(
    hermite(cell(0, 1, 2, 1, -1, -1), cell(1, 2, 1, 1, 0, 0)),
    stationary(0, 2),
  ).first({ start: 0, end: 2 });
  TestValidator.predicate(
    "identically zero right cell gives touch",
    hold.type === "hits" && hold.time === 1 && hold.hits[0]?.contact === "touch",
  );

  // x = (u - 1/4)(u - 3/4), y = 1. The two-second cell is one ULP.
  const start: number = 2 ** 53;
  const end: number = start + 2;
  const close = bind(
    hermite(cell(start, end, 3 / 16, 3 / 16, -0.5, 0.5, 1)),
    stationary(start, end),
  );
  const clustered = close.first({ start, end });
  TestValidator.predicate(
    "two open-gap roots share one seconds enclosure",
    clustered.type === "unresolved" &&
      clustered.issues[0]?.reason === "resolution" &&
      clustered.issues[0].window.start === start &&
      clustered.issues[0].window.end === end &&
      close.terminal(start).type === "clear" &&
      close.terminal(end).type === "clear",
  );

  const valid = cell(0, 1, 2, 2, 0, 0);
  const malformed: readonly IAutoMovieResolveContactEventsPolynomialPath[] = [
    hermite(),
    hermite({ ...valid, end: 0 }),
    hermite(valid, cell(2, 3, 2, 2, 0, 0)),
    hermite(valid, cell(1, 2, 3, 2, 0, 0)),
    hermite({ ...valid, first: [0, 0] }),
    { ...hermite(valid), rotation: { x: 0, y: 0, z: 0, w: 0 } },
  ];
  for (const path of malformed) {
    const refused = pair.preparePaths(path, still);
    TestValidator.predicate(
      "invalid Hermite path",
      !refused.success && refused.type === "path",
    );
  }
  const rigid = pair.preparePaths(hermite(valid), {
    type: "rigid",
    speed: [{ start: 0, end: 1, speed: 0 }],
    at: (): IAutoMovieRigidTransform => IDENTITY,
  });
  TestValidator.predicate(
    "Hermite and opaque rigid paths are unsupported",
    !rigid.success && rigid.type === "path" && rigid.axis === "b",
  );
}

function stationary(
  start: number,
  end: number,
): IAutoMovieResolveContactEventsAffinePath {
  return {
    type: "affine",
    interval: { start, end },
    origin: IDENTITY,
    velocity: { x: 0, y: 0, z: 0 },
  };
}

function hermite(
  ...intervals: IAutoMovieMotionTrajectoryInterval[]
): IAutoMovieResolveContactEventsPolynomialPath {
  return {
    type: "polynomial-translation",
    rotation: IDENTITY.rotation,
    intervals,
  };
}

function cell(
  start: number,
  end: number,
  p: number,
  q: number,
  v: number,
  w: number,
  y: number = 0,
): IAutoMovieMotionTrajectoryInterval {
  return {
    start,
    end,
    startState: [p, y, 0],
    endState: [q, y, 0],
    first: [v, 0, 0],
    last: [w, 0, 0],
  };
}
