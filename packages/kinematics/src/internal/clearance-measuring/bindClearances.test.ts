import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { bindClearances } from "./bindClearances";
import { prepareMovementGround } from "./prepareMovementGround";

type IMovement = AutoMovieKinematicsClearanceMeasuring.IMovement;

/** A cube with sides of 0.2 m and a site on one of its faces. */
const cube = (id: string, face: number) => createBlockRig({
  id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [{ id: "face", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: face, z: 0 } } }],
});

/**
 * One staging, and a movement of it for each height at which a cube passes over another one, metres
 * between their faces. It is wanted on the other cube at half of the time, so only a low one touches it.
 */
function pass(...gaps: readonly number[]): readonly IMovement[] {
  const played = gaps.map((gap) => playStated({
    end: 1, clearance: { margin: 0.1 }, instants: { half: 0.5 },
    bodies: [{ id: "over", rig: cube("over", -0.1), place: [[-1, 2], 0.2 + gap, 0] }, { id: "under", rig: cube("under", 0.1) }],
    statements: [{
      type: "goal", id: "arrives", when: { type: "moment", at: atMoment("half") },
      aim: { type: "frame", in: onBody("under", "face"), frame: onBody("over", "face") },
    }],
  }));
  const { schedule, staging } = played[0]!;
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  return played.map(({ motion }) => ({ staging, schedule, prepared, pieces: viewPieces(staging, motion) }));
}

const WHOLE = { start: 0, end: 1 };

const measure = ({ measureClearances }: Pick<IPasses, "measureClearances">, movement: IMovement) =>
  acceptStaged(measureClearances("pass", { ...movement, moving: [{ body: 0, interval: WHOLE }], later: [], last: null }));

test("a box-only step preserves the previous shared search for the final look", () => {
  const { staging, schedule, motion } = playStated({
    end: 1, clearance: { margin: 0.1 }, statements: [],
    bodies: [0, 0.25, 4].map((x, i) => ({
      id: "box" + i, rig: cube("box" + i, 0.1), place: [x, 0, 0],
    })),
  });
  const pieces = viewPieces(staging, motion);
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: staging.bodies.map(({ rig }) => rig),
  }));
  const passes = bindPasses();
  const proofs: number[] = [];
  const shapes: number[] = [];
  const warning = stagingFinding({
    severity: "warning", kind: "missing", segments: ["bodies", 2], value: null,
    expected: "A complete measurement", reason: "A body was omitted from this look.",
    fix: "Measure all bodies together.",
  });
  const bound = bindClearances({
    readClearances: passes.readClearances,
    measureClearances(unit, props) {
      const ground = props.ground!;
      ground.open(props.pieces);
      const pairs = ground.pairs;
      const result = passes.measureClearances(unit, {
        ...props,
        ground: {
          ...ground,
          pairs: {
            ...pairs,
            shapes: {
              shapeOf(one) {
                shapes.push(one.body);
                return pairs.shapes.shapeOf(one);
              },
              proveOver(bodies) {
                const prove = pairs.shapes.proveOver(bodies);
                return (asked) => {
                  proofs.push(asked.pairs.length);
                  return prove(asked);
                };
              },
            },
          },
        },
      });
      return unit === "incomplete" ? { ...result, warnings: [warning] } : result;
    },
  });
  let last: AutoMovieKinematicsClearanceMeasuring.ILast | null = null;
  for (const bodies of [[1], [2], [0, 1, 2]]) {
    const input = {
      staging, schedule, pieces,
      prepared: { ...prepared, rules: prepared.rules.map((rules) => [...rules]) },
      moving: bodies.map((body) => ({ body, interval: WHOLE })), later: [],
    };
    const measured: AutoMovieKinematicsClearanceMeasuring.IMeasurements = acceptStaged(
      bound.measureClearances("look", { ...input, last }),
    );
    assert.deepEqual(measured, acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...input, last: null })));
    last = { ...input, measured };
  }
  assert.deepEqual(proofs, [1]);
  assert.deepEqual(shapes, [0, 1]);
  const movement = { staging, schedule, prepared, pieces };
  const incomplete = bound.measureClearances("incomplete", {
    ...movement, moving: [{ body: 2, interval: WHOLE }], later: [], last: null,
  });
  assert.deepEqual(incomplete.warnings, [warning]);
  assert.deepEqual(proofs, [1]);
  measure(bound, movement);
  assert.deepEqual(proofs, [1, 1]);
  assert.deepEqual(shapes, [0, 1, 0, 1]);
  // The same movement under another clock must prepare a fresh proof.
  measure(bound, { ...movement, schedule: { ...schedule } });
  assert.deepEqual(proofs, [1, 1, 1]);
  assert.deepEqual(shapes, [0, 1, 0, 1, 0, 1]);
});

test("all looks at the movements of one staging share one ground, until a statement or a second changes", (): void => {
  const passes: IPasses = bindPasses();
  const grounds: IMovement["ground"][] = [];
  const bound = bindClearances({
    measureClearances: (unit, props) => {
      grounds.push(props.ground);
      return passes.measureClearances(unit, props);
    },
    readClearances: ((movement: IMovement, need?: "stages") => {
      grounds.push(movement.ground);
      return need === undefined ? passes.readClearances(movement) : passes.readClearances(movement, need);
    }) as IPasses["readClearances"],
  });
  const movements: readonly IMovement[] = pass(0, 0.05, 0.3);
  for (const movement of movements) {
    measure(bound, movement);
    bound.readClearances(movement);
    bound.readClearances({ ...movement, staging: { ...movement.staging } }, "stages");
  }
  assert.equal(grounds.length, 9);
  assert.ok(grounds[0]);
  assert.equal(new Set(grounds).size, 1);

  const [first] = movements;
  const { schedule, staging } = first!;
  bound.readClearances({ ...first!, staging: { ...staging, statements: [...staging.statements] } });
  bound.readClearances({ ...first!, schedule: { ...schedule } });
  assert.equal(new Set(grounds).size, 3);

  const rig = drawChain("arm", ["upper", "lower"].map((id) => ({
    length: 1, solids: cube(id, 0.1).links[0]!.solids,
  })), { materials: cube("arm", 0.1).materials });
  const arm = playStated({ bodies: [{ id: "arm", rig }], statements: [], end: 1 });
  const solids = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [arm.staging.bodies[0]!.rig] }));
  const pieces = viewPieces(arm.staging, arm.motion);
  const law = (gap: number) => ({
    type: "apart" as const, a: { links: [1], solids: [] }, b: { links: [2], solids: [] },
    gap, tolerance: 0,
  });
  const look = (gaps: readonly number[]) => {
    bound.readClearances({
      staging: arm.staging, schedule: arm.schedule, pieces,
      prepared: { ...solids, rules: [gaps.map(law)] },
    }, "stages");
    return grounds.at(-1);
  };
  const ordered = look([0, 0.01]);
  assert.ok(ordered);
  assert.equal(look([0, 0.01]), ordered);
  assert.notEqual(look([0.01, 0]), ordered);
  const positive = look([0, 0.01]);
  assert.notEqual(look([-0, 0.01]), positive);

  const own = prepareMovementGround(first!);
  bound.readClearances({ ...first!, ground: own });
  assert.equal(grounds.at(-1), own);
});

test("the order in which movements and seconds are asked over one ground changes no distance and no pair", (): void => {
  const movements: readonly IMovement[] = pass(0, 0.05, 0.3);
  const { kept, fresh } = readEveryOrder(
    () => {
      const bound = bindClearances(bindPasses());
      return ({ movement, second }: { readonly movement: IMovement; readonly second: number | null }) => {
        if (second === null) return measure(bound, movement);
        const { at, during } = bound.readClearances(movement);
        return [during(WHOLE), at({ second, side: "left", named: [] }), at({ second, side: "right", named: [] })];
      };
    },
    movements.flatMap((movement) => [null, 0, 0.4, 0.5, 1].map((second) => ({ movement, second }))),
  );
  assert.deepEqual(kept, fresh);
  // The movement that does not arrive has no touch, so another law holds for the same pair.
  const [low, , high] = [0, 5, 10].map((at) => fresh["forward"]![at]![0]);
  assert.notDeepEqual(low, high);
});

test("cross-edition beside clearances reuse unchanged intervals across a fresh staging and invalidate on movement", (): void => {
  const build = (x: number): IMovement => {
    const { staging, schedule, motion } = playStated({
      end: 1,
      clearance: { margin: 0.1 },
      statements: [],
      bodies: [
        { id: "box0", rig: cube("box0", 0.1), place: [0, 0, 0] },
        { id: "box1", rig: cube("box1", 0.1), place: [x, 0, 0] },
      ],
    });
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: staging.bodies.map(({ rig }) => rig),
    }));
    return { staging, schedule, prepared, pieces: viewPieces(staging, motion) };
  };
  const near = build(0.25);
  const movedNear = build(0.24);
  const passes = bindPasses();
  const proofs: number[] = [];
  const counted = (beside?: Parameters<typeof bindClearances>[1]) =>
    bindClearances(
      {
        readClearances: passes.readClearances,
        measureClearances(unit, props) {
          const ground = props.ground!;
          ground.open(props.pieces);
          const pairs = ground.pairs;
          return passes.measureClearances(unit, {
            ...props,
            ground: {
              ...ground,
              pairs: {
                ...pairs,
                shapes: {
                  ...pairs.shapes,
                  proveOver(bodies) {
                    const prove = pairs.shapes.proveOver(bodies);
                    return (asked) => {
                      proofs.push(asked.pairs.length);
                      return prove(asked);
                    };
                  },
                },
              },
            },
          });
        },
      },
      beside,
    );
  const firstBound = counted();
  const firstMeasured = measure(firstBound, near);
  assert.deepEqual(proofs, [1]);
  const editionA: AutoMovieKinematicsClearanceMeasuring.ILast = {
    staging: near.staging,
    schedule: near.schedule,
    pieces: near.pieces,
    moving: [{ body: 0, interval: WHOLE }],
    later: [],
    measured: firstMeasured,
  };
  // Fresh staging identity with identical curves reuses editionA with 0 proofs and exact parity.
  const secondBound = counted(editionA);
  const reused = measure(secondBound, { ...near, staging: { ...near.staging } });
  assert.deepEqual(proofs, [1]);
  assert.deepEqual(reused, firstMeasured);
  // Negative control: moving cube to a different curve invalidates reuse and matches cold measurement.
  const movedBound = counted(editionA);
  const moved = measure(movedBound, movedNear);
  assert.deepEqual(proofs, [1, 1]);
  assert.deepEqual(moved, measure(bindClearances(passes), movedNear));

  // A different step can leave a valid local search which does not match
  // the final look. The matching named edition must still be available.
  const beside = new Map([["final/0", editionA]]);
  const mixed = counted(beside);
  const changed = { ...near, pieces: movedNear.pieces };
  mixed.enterClearance("step");
  assert.deepEqual(measure(mixed, changed), moved);
  assert.deepEqual(proofs, [1, 1, 1]);
  mixed.enterClearance("final");
  assert.deepEqual(measure(mixed, near), firstMeasured);
  assert.deepEqual(proofs, [1, 1, 1]);
  // Neither saved search describes a third placement.
  const third = { ...near, pieces: build(0.23).pieces };
  mixed.enterClearance("final");
  assert.deepEqual(measure(mixed, third), measure(bindClearances(passes), third));
  assert.deepEqual(proofs, [1, 1, 1, 1]);

  // Regression: when a named cross-edition search exists from an earlier edition (`near` moved),
  // an intra-play search proved in step 1 must beat stale cross-edition history on the final
  // all-body pass even after intervening box-only steps.
  const multi = (nearIndex: number): IMovement => {
    const { staging, schedule, motion } = playStated({
      end: 1,
      clearance: { margin: 0.1 },
      statements: [],
      bodies: [0, 1, 2, 3].map((i) => ({
        id: `box${i}`,
        rig: cube(`box${i}`, 0.1),
        place: [i === nearIndex ? 0.25 : 4 * i, 0, 0],
      })),
    });
    const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: staging.bodies.map(({ rig }) => rig),
    }));
    return { staging, schedule, prepared, pieces: viewPieces(staging, motion) };
  };
  const runMulti = (
    movement: IMovement,
    beside?: ReadonlyMap<string, AutoMovieKinematicsClearanceMeasuring.ILast>,
  ) => {
    const stepProofs: number[] = [];
    const bound = bindClearances(
      {
        readClearances: passes.readClearances,
        measureClearances(unit, props) {
          const ground = props.ground!;
          ground.open(props.pieces);
          const pairs = ground.pairs;
          return passes.measureClearances(unit, {
            ...props,
            ground: {
              ...ground,
              pairs: {
                ...pairs,
                shapes: {
                  ...pairs.shapes,
                  proveOver(bodies) {
                    const prove = pairs.shapes.proveOver(bodies);
                    return (asked) => {
                      stepProofs.push(asked.pairs.length);
                      return prove(asked);
                    };
                  },
                },
              },
            },
          });
        },
      },
      beside,
    );
    let last: AutoMovieKinematicsClearanceMeasuring.ILast | null = null;
    for (const [idx, bodies] of ([[0], [1], [2], [3], [0, 1, 2, 3]] as const).entries()) {
      bound.enterClearance(idx === 4 ? "final" : `first/${idx}`);
      const input = {
        ...movement,
        prepared: { ...movement.prepared, rules: movement.prepared.rules.map((r) => [...r]) },
        moving: bodies.map((body) => ({ body, interval: WHOLE })),
        later: [],
      };
      const measured: AutoMovieKinematicsClearanceMeasuring.IMeasurements = acceptStaged(bound.measureClearances("look", { ...input, last }));
      last = { ...input, measured };
    }
    return { stepProofs, clearances: bound.clearances };
  };
  const prevRun = runMulti(multi(3));
  assert.deepEqual(prevRun.stepProofs, [1]);
  const nextRun = runMulti(multi(1), prevRun.clearances);
  assert.deepEqual(nextRun.stepProofs, [1]);
});
