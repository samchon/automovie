import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPasses } from "../leg-solving/IPasses";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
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
