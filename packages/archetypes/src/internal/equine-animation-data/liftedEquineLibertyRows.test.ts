import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { radiusEquineBar } from "../equine-body-placement/radiusEquineBar";
import { barEquineLibertyRows } from "./barEquineLibertyRows";
import { liftedEquineLibertyRows } from "./liftedEquineLibertyRows";

describe("liftedEquineLibertyRows", (): void => {
  const horse = AutoMovieArchetypeHorse.create({ tack: "bare" }, 35);
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const still = { rotation: AutoMovieEngineQuaternion.identity(), translation: { x: 0, y: 0, z: 0 } };
  const tail = horse.parts.find((part: IAutoMovieModelPart): boolean => part.id === "tail");
  assert.ok(tail !== undefined);
  const radius: number = radiusEquineBar(tail);
  const [root, tip] = barEquineLibertyRows(tail);
  assert.ok(root !== undefined && tip !== undefined);

  test("leaves a tail whose tip clears the floor unturned", (): void => {
    assert.equal(liftedEquineLibertyRows(horse, still, still, forward, tip.y - radius - 0.1), 0);
  });

  test("turns the tip onto the floor by the least turn", (): void => {
    const floor: number = tip.y - radius + 0.05;
    const degrees: number = liftedEquineLibertyRows(horse, still, still, forward, floor);
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(tip, root);
    const length: number = Math.hypot(offset.z, offset.y);
    const alpha: number = Math.atan2(offset.z, offset.y);
    const turn: number = (degrees * Math.PI) / 180;
    // The tip circles the dock in the sagittal plane: its height is a cosine of the turn.
    assert.ok(Math.abs(root.y + length * Math.cos(alpha + turn) - (floor + radius)) <= 1e-9);
    // The other root of the same cosine is no smaller.
    const other: number = -2 * alpha - turn;
    assert.ok(Math.abs(turn) <= Math.abs(other) + 1e-12);
  });

  test("depends only on the trunk's change of motion", (): void => {
    const floor: number = tip.y - radius + 0.05;
    const moved = { rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30), translation: { x: 1, y: 0.2, z: -3 } };
    assert.ok(Math.abs(liftedEquineLibertyRows(horse, moved, moved, forward, floor) - liftedEquineLibertyRows(horse, still, still, forward, floor)) <= 1e-9);
  });

  test("follows the trunk lowered onto a floor lowered with it", (): void => {
    const floor: number = tip.y - radius + 0.05;
    const lowered = { ...still, translation: { x: 0, y: -0.3, z: 0 } };
    assert.ok(Math.abs(liftedEquineLibertyRows(horse, still, lowered, forward, floor - 0.3) - liftedEquineLibertyRows(horse, still, still, forward, floor)) <= 1e-9);
  });
});
