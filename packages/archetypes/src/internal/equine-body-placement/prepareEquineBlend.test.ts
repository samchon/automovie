import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieModelPart, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeHorse } from "../../animals/equine/AutoMovieArchetypeHorse";
import { EQUINE_BREATHING_RIBCAGE } from "../quadruped-anatomy/EQUINE_BREATHING_RIBCAGE";
import { preparePoseQuadrupedRestFloor } from "../quadruped-footing/preparePoseQuadrupedRestFloor";
import { prepareEquineBlend } from "./prepareEquineBlend";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("prepareEquineBlend", (): void => {
  const horse: NonNullable<ReturnType<typeof AutoMovieArchetypeHorse.create>["value"]> =
    requireArchetypeFixture(AutoMovieArchetypeHorse.create({ tack: "bare" }, 71));
  const upright: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieCoreQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
  function moved(x: number, y: number): IAutoMovieTransform {
    return { ...upright, translation: { x, y, z: 0 } };
  }
  const blend: (u: number) => typeof horse =
    prepareEquineBlend(horse, horse, moved(2, 0), upright);
  /** The translation of each rigid part, in model order. */
  function places(model: typeof horse): IAutoMovieVector3[] {
    return model.parts.flatMap((part: IAutoMovieModelPart): IAutoMovieVector3[] =>
      part.transform === null ||
      (part.geometry.type === "mesh" && part.geometry.mesh.partSkin !== undefined)
        ? []
        : [part.transform.translation],
    );
  }
  const restPlaces: readonly IAutoMovieVector3[] = places(horse);

  test("keeps the skin in its bind frame while the joint parts move", (): void => {
    const original: IAutoMovieModelPart | undefined = horse.parts.find(
      (part: IAutoMovieModelPart): boolean => part.id === "skin",
    );
    assert.ok(
      original?.geometry.type === "mesh" && original.geometry.mesh.partSkin,
    );
    for (const share of [0, 0.5, 1]) {
      const posed: IAutoMovieModelPart | undefined = blend(share).parts.find(
        (part: IAutoMovieModelPart): boolean => part.id === "skin",
      );
      assert.equal(posed?.transform, original.transform, `share ${share}`);
      assert.equal(posed?.geometry, original.geometry, `share ${share}`);
    }
  });

  test("keeps the inhaled joint at entry and blends its scale without rebuilding the coat", (): void => {
    const joint: number = horse.parts.findIndex(
      (part: IAutoMovieModelPart): boolean => part.id === EQUINE_BREATHING_RIBCAGE,
    );
    const resting: IAutoMovieModelPart = horse.parts[joint]!;
    assert.ok(resting.transform);
    // A synthetic 2% expansion across the barrel and 1% through its depth.
    const expanded: IAutoMovieVector3 = { x: 1.02, y: 1, z: 1.01 };
    const parts: IAutoMovieModelPart[] = [...horse.parts];
    parts[joint] = { ...resting, transform: { ...resting.transform, scale: expanded } };
    const full: typeof horse = horse.reposed(parts);
    const inhale: typeof blend = prepareEquineBlend(horse, full, upright, upright);
    const exhale: typeof blend = prepareEquineBlend(full, horse, upright, upright);
    for (const [u, expected] of [
      [0, expanded],
      [1, upright.scale],
      [0.5, { x: 1.01, y: 1, z: 1.005 }],
      [0, expanded],
    ] as const) {
      for (const sample of [exhale(u), inhale(1 - u)]) {
        // The midpoint takes one vector difference and one scaled addition.
        assert.ok(vclose(sample.parts[joint]!.transform!.scale, expected, 4 * Number.EPSILON));
        for (const [i, part] of sample.parts.entries())
          assert.equal(part.geometry, horse.parts[i]!.geometry);
      }
    }
  });

  test("ends on the second pose in its own placement", (): void => {
    const end: typeof horse = blend(1);
    for (const [index, place] of places(end).entries()) {
      const rest: IAutoMovieVector3 | undefined = restPlaces[index];
      assert.ok(rest !== undefined && AutoMovieCoreVector3.distance(place, rest) <= 1e-9, `part ${index}`);
    }
  });

  test("starts on the first pose read in the second's placement", (): void => {
    const start: typeof horse = blend(0);
    for (const [index, place] of places(start).entries()) {
      const rest: IAutoMovieVector3 | undefined = restPlaces[index];
      assert.ok(rest !== undefined && AutoMovieCoreVector3.distance(place, AutoMovieCoreVector3.add(rest, { x: 2, y: 0, z: 0 })) <= 1e-9, `part ${index}`);
    }
  });

  test("blends the translation linearly by the share", (): void => {
    const half: typeof horse = blend(0.5);
    for (const [index, place] of places(half).entries()) {
      const rest: IAutoMovieVector3 | undefined = restPlaces[index];
      assert.ok(rest !== undefined && AutoMovieCoreVector3.distance(place, AutoMovieCoreVector3.add(rest, { x: 1, y: 0, z: 0 })) <= 1e-9, `part ${index}`);
    }
  });

  // Work-count guard on the shared floor readers: preparation reads no floor,
  // and each sample reads each tracked rigid part's floor exactly once and the
  // skin's never, in repeated, reversed and interleaved shares of two blends.
  test("reads each tracked part's floor once per sample and none while preparing", (): void => {
    const shared = preparePoseQuadrupedRestFloor(horse);
    const reads: number[] = shared.map((): number => 0);
    const floors: typeof shared = shared.map((floor, index): (typeof shared)[number] => (current, transform) => {
      reads[index] = (reads[index] ?? 0) + 1;
      return floor(current, transform);
    });
    const tracked: number[] = horse.parts.flatMap((part: IAutoMovieModelPart, index: number): number[] =>
      part.transform === null || (part.geometry.type === "mesh" && part.geometry.mesh.partSkin !== undefined) ? [] : [index]);
    const across = prepareEquineBlend(horse, horse, moved(2, 0), upright, floors);
    const back = prepareEquineBlend(horse, horse, moved(-2, 0), upright, floors);
    assert.ok(reads.every((count: number): boolean => count === 0));
    const shares: readonly number[] = [0.5, 0, 0.25, 1, 0.75, 0.5];
    let samples: number = 0;
    for (const u of [...shares, ...[...shares].reverse()])
      for (const [dx, read] of [[2, across], [-2, back]] as const) {
        ++samples;
        for (const [index, place] of places(read(u)).entries()) {
          const rest: IAutoMovieVector3 = restPlaces[index]!;
          assert.ok(AutoMovieCoreVector3.distance(place, AutoMovieCoreVector3.add(rest, { x: dx * (1 - u), y: 0, z: 0 })) <= 1e-9, `${dx} ${u} part ${index}`);
        }
      }
    for (const [index, count] of reads.entries())
      assert.equal(count, tracked.includes(index) ? samples : 0, `part ${index}`);
  });

  test("raises a body that would pass under the floor by one rigid lift", (): void => {
    const sunk: typeof horse = prepareEquineBlend(horse, horse, moved(0, -0.5), upright)(0);
    const lifts: number[] = places(sunk).map(
      (place: IAutoMovieVector3, index: number): number =>
        place.y - restPlaces[index]!.y + 0.5,
    );
    const first: number | undefined = lifts[0];
    assert.ok(first !== undefined && first > 0 && first <= 0.5 + 1e-9);
    for (const lift of lifts) assert.ok(Math.abs(lift - first) <= 1e-9);
  });
});
