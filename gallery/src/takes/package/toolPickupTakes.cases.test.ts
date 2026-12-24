import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryPhysics } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { checkEverydayScenes } from "../../checks/checkEverydayScenes";
import { checkPickupTakes } from "../../checks/checkPickupTakes";
import type { checkSceneTakes } from "../../checks/checkSceneTakes";
import { checkWheelService } from "../../checks/checkWheelService";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** A take compiles, poses and bakes its whole cast before it is read. */
const PLAY: number = 600_000;

/** A digit part and its chain: the side and the digit it belongs to. */
const DIGIT: RegExp = /^(left|right)(Thumb|Index|Middle|Ring|Little)/u;

/**
 * Hand tools whose wrist is fitted on a fixed base, and the instruments whose
 * digits are fitted to keys and strings, on every take with the whole cast,
 * every preceding action and every obstacle the scene stages.
 */
describe("fixed-base tool and instrument fits on the published takes", () => {
  for (const take of [0, 1, 2, 3])
    test(`fingers take ${take}: the writer keeps pen and phone and every contact reads`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "fingers", take);
      const { performance, composition } = played;
      const [pen, phone] = checkPickupTakes.clear(compiler, performance, "wri");
      assert.ok(pen && phone, "the writer takes the pen and the phone up");
      checkPickupTakes.keep(performance, pen, "pen");
      checkPickupTakes.keep(performance, phone, "phone");
      const found: checkSceneTakes.IReader | undefined = checkEverydayScenes.READERS.find(
        (candidate) => candidate.scene === "fingers",
      );
      assert.ok(found);
      found.read(played);
      for (const subject of ["pia", "gui"]) {
        const body = composition.performers.find((person) => person.subject === subject)!.body;
        const plays = readPerformance.actions(performance, subject, false).filter(({ program }) => program === "play");
        assert.ok(plays.length > 0, `${subject} plays`);
        for (const action of plays) apart(performance, subject, body, action);
      }
    });

  for (const take of [0, 1, 2, 3])
    test(`wheel-service take ${take}: the mechanic keeps the wrench through both turns and the service reads`, { timeout: PLAY }, () => {
      const played: checkSceneTakes.IPlayed = checkPickupTakes.play(compiler, "wheel-service", take);
      const entries = checkPickupTakes.clear(compiler, played.performance, "mechanic");
      assert.equal(entries.length, 2, "the wrench is taken up for the loosening and the tightening");
      for (const entry of entries) {
        const custody = checkPickupTakes.keep(played.performance, entry, "wrench");
        const turning = readPerformance.actions(played.performance, "mechanic", false).find(
          ({ program, interval }) => program === "turnFastener" && interval.start >= entry.interval.start,
        );
        assert.ok(turning && custody.released >= turning.interval.end, "the wrench is held through its turn");
      }
      checkWheelService.read(played);
    });
});

/**
 * Check that the digits of each playing hand stay apart through one play, and
 * that the same reading sees an index tip moved onto the middle tip.
 */
function apart(
  performance: IAutoMoviePerformanceReader,
  subject: string,
  body: IPlaygroundComposition.Body,
  action: IAutoMoviePerformanceReader.IAction,
): void {
  const touchUse = action.defaults.find(({ key }) => key === "contact.touch");
  const touch: number = typeof touchUse?.value === "number" ? touchUse.value : 0.002;
  const solids: Readonly<Record<string, readonly IAutoMoviePhysicalShape[]>> =
    readPerformance.solids(compiler, body, subject);
  const digits = Object.entries(solids)
    .filter(([bone]) => DIGIT.test(bone))
    .map(([bone, shapes]) => ({ bone: bone as AutoMovieHumanoidBone, shapes }));
  const chain = (bone: string): string => DIGIT.exec(bone)![0]!;
  const side = (bone: string): string => DIGIT.exec(bone)![1]!;
  const pairs = digits.flatMap((a, i) =>
    digits.slice(i + 1)
      .filter((b) => side(a.bone) === side(b.bone) && chain(a.bone) !== chain(b.bone))
      .map((b) => ({
        a: a.bone,
        b: b.bone,
        aIndex: AutoMovieGeometryBoneIndex[a.bone],
        bIndex: AutoMovieGeometryBoneIndex[b.bone],
        distances: a.shapes.flatMap((x) => b.shapes.map((y) => AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(x, y))),
      })),
  );
  assert.ok(pairs.length > 0, `${subject}'s digits have cross-digit pairs`);
  const least = (bones: IAutoMovieResolvedBones): { gap: number; a: string; b: string } => {
    let worst = { gap: Infinity, a: "", b: "" };
    for (const { a, b, aIndex, bIndex, distances } of pairs) {
      const x = bones[aIndex];
      const y = bones[bIndex];
      if (x === undefined || y === undefined) continue;
      const fx = { position: x.worldPosition, rotation: x.worldRotation };
      const fy = { position: y.worldPosition, rotation: y.worldRotation };
      for (const distance of distances) {
        const gap: number = distance(fx, fy);
        if (gap < worst.gap) worst = { gap, a, b };
      }
    }
    return worst;
  };
  const bones = readPerformance.bones(performance, subject);
  for (const t of checkPickupTakes.times(action.interval.start, action.interval.end)) {
    const { gap, a, b } = least(bones(t));
    assert.ok(gap >= -touch, `${subject}'s ${a} passes ${-gap} m into ${b} at ${t} s`);
  }
  // The reading is not blind: the index tip set on the middle tip overlaps.
  for (const hand of ["left", "right"] as const) {
    const posed: IAutoMovieResolvedBones = bones(action.interval.start);
    const moved: (IAutoMovieResolvedBone | undefined)[] = [...posed];
    const index: number = AutoMovieGeometryBoneIndex[`${hand}IndexDistal`];
    const middle: IAutoMovieResolvedBone = posed[AutoMovieGeometryBoneIndex[`${hand}MiddleDistal`]]!;
    moved[index] = { ...posed[index]!, worldPosition: middle.worldPosition, worldRotation: middle.worldRotation };
    assert.ok(least(moved).gap < -touch, `${subject}'s ${hand} index tip on the middle tip is read as overlapping`);
  }
}
