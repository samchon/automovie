import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeSeesaw } from "../../architecture/AutoMovieArchetypeSeesaw";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { beamSeesawArchetype } from "./beamSeesawArchetype";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, message: string): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${message}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("seats each rider facing the pivot with their seat's front edge 0.3 m from its end", (): void => {
  // A 3 m beam: the seats run 0.3 m in from each end, their front edges inboard.
  const beam = beamSeesawArchetype({ dimensions: { length: 3 } });
  for (const [id, end] of [
    ["frontSeat", 1],
    ["rearSeat", -1],
  ] satisfies [AutoMovieArchetypeSeesaw.BeamAffordance, number][]) {
    const seat = beam.affordance(id).frame;
    near(seat.translation, { x: 0, y: 0.08, z: end * 1.2 }, id);
    near(AutoMovieArchetypeFrame.axis(seat, "z"), { x: 0, y: 0, z: -end }, `${id} faces the pivot`);
    near(AutoMovieArchetypeFrame.axis(seat, "y"), { x: 0, y: 1, z: 0 }, `${id} is upright`);
  }
});

test("puts each rider's handles 0.3 m inboard of the seat, on the rider's own left and right", (): void => {
  const beam = beamSeesawArchetype({ dimensions: { length: 3 } });
  for (const [prefix, end] of [
    ["front", 1],
    ["rear", -1],
  ] satisfies ["front" | "rear", number][]) {
    // The rider faces f = (0, 0, -end) with up u = +Y, so their left is u × f.
    const left: number = -end;
    near(beam.affordance(`${prefix}LeftHandle`).frame.translation, { x: left * 0.12, y: 0.53, z: end * 1.05 }, prefix);
    near(beam.affordance(`${prefix}RightHandle`).frame.translation, { x: -left * 0.12, y: 0.53, z: end * 1.05 }, prefix);
  }
});

test("weighs the beam at 12 kg a metre", (): void => {
  assert.ok(Math.abs(beamSeesawArchetype({ dimensions: { length: 3.5 } }).properties.mass - 42) <= 1e-12);
});
