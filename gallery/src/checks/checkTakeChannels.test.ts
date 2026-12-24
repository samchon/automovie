import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PlaygroundConstraintRefusal } from "../playground/package/PlaygroundConstraintRefusal";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import type { ITake } from "../takes/structures/ITake";
import { checkEntityMotion } from "./checkEntityMotion";
import { checkTakeChannels } from "./checkTakeChannels";

/** A car that a movement of any name drives past a parked one, beside a fountain. */
function study(): IPlaygroundComposition {
  const object = (subject: string, x: number): IPlaygroundComposition.IObject =>
    ({ subject, producer: "createCar", x, z: 0, yaw: 0 });
  return {
    version: 3,
    seed: "street",
    performers: [],
    mutuals: [],
    objects: [object("driven", 0), object("parked", 3), object("fountain", 6)],
    entityMotion: {
      end: 0.5,
      movements: [{ name: "Any.law", subjects: ["driven"], movement: { type: "entity" } }],
      water: [{ name: "Any.jet", subject: "fountain", params: {} }],
    },
  } as unknown as IPlaygroundComposition;
}

/** Two frames of that study. The fountain keeps its basin, and its one droplet falls. */
function drawn(): ITake {
  const at = (x: number): number[] => [x, 0, 0, 0, 0, 0, 32767];
  const droplet = (y: number): object => ({ particles: [{ index: 0, position: { x: 6, y, z: 0 } }] });
  return {
    duration: 0.5,
    track: {
      fps: 2,
      frames: 2,
      duration: 0.5,
      orders: [["frame"], ["frame"], ["frame"]],
      values: new Int16Array([...at(0), ...at(3000), ...at(6000), ...at(900), ...at(3000), ...at(6000)]),
    },
    reflection: [1],
    figures: [],
    props: ["driven", "parked", "fountain"],
    water: [{
      subject: "fountain",
      topology: { indices: [0, 1, 2], uvs: null },
      surfaces: [{ mesh: { positions: [0, 0, 0, 1, 0, 0, 0, 0, 1], normals: null } }],
      spray: [droplet(1), droplet(0.5)],
    }],
    timeline: {
      duration: 0.5,
      tracks: ["driven", "fountain"].map((subject) => ({ subject, spans: [] })),
    },
  } as unknown as ITake;
}

/** The report on that take after one change. */
function report(change: (take: ITake) => void): string[] {
  const take: ITake = drawn();
  change(take);
  return checkTakeChannels(study(), take);
}

/**
 * 1. One moving and one parked car are admitted, whatever the movement is called.
 * 2. A lost object, motion or water surface is named.
 * 3. A channel with a sample too few and water that stands still are named.
 * 4. What a finding of the take names is not told again.
 */
describe("checkTakeChannels", () => {
  test("admits a moving car beside a parked one", () => {
    assert.deepEqual(report(() => undefined), []);
    assert.deepEqual([...checkEntityMotion.stored(drawn())].sort(), ["prop:driven", "water:fountain"]);
  });

  test("names a lost object, motion and water", () => {
    assert.deepEqual(report((take) => { take.props = ["driven", "other", "fountain"]; }), [
      "object parked is declared and missing from the take",
    ]);
    assert.deepEqual(report((take) => { take.timeline.tracks.shift(); }), [
      "the motion of driven is declared and missing from the take",
    ]);
    assert.deepEqual(report((take) => { delete take.water; }), [
      "water fountain is declared and missing from the take",
    ]);
  });

  test("names a spray with a sample too few and one that stands still", () => {
    assert.deepEqual(report((take) => { take.water![0]!.spray!.push(null); }), [
      "the spray of fountain has 3 samples for 2 frames",
    ]);
    assert.deepEqual(report((take) => {
      const { spray } = take.water![0]!;
      spray![1] = spray![0]!;
    }), ["water fountain stands still throughout the take"]);
  });

  test("leaves what the take already reports to its finding", () => {
    assert.deepEqual(report((take) => {
      take.timeline.tracks.shift();
      take.errors = [PlaygroundConstraintRefusal.finding(
        "driven", "entityMotion.movements[0]", null, "The movement cannot be played.", "Correct the movement.",
      )];
    }), []);
  });
});
