import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionHumanSegment, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { beforeAll, describe, test, vi } from "vitest";

import { SceneTrack } from "../scenes/SceneTrack";
import type { ITake } from "../takes/structures/ITake";
import { checkPartnerContacts } from "./checkPartnerContacts";
import { checkSceneTakes } from "./checkSceneTakes";
import { sceneChecks } from "./sceneChecks";

/** Seconds a played take may take to plan, pose and bake. */
const PLAY: number = 600_000;

/** Bones that place the right hand's surfaces. */
const RIGHT_HAND: RegExp = /^right(Hand|Thumb|Index|Middle|Ring|Little)/;

/**
 * Play one published take as the scene checks do and require every reading.
 *
 * @returns The played take.
 */
function played(id: string, index: number): checkSceneTakes.IPlayed {
  const job: checkSceneTakes.ITakeJob = checkSceneTakes.list([id])[index]!;
  const result: checkSceneTakes.IResult = checkSceneTakes.play(job, checkSceneTakes.compose(job));
  assert.equal(sceneChecks.judge(job, result), null, `${id} take ${index}`);
  assert(result.success);
  const { performance, ...rest } = result.value;
  assert(performance !== undefined);
  return { ...rest, performance };
}

/** The landing a played take shows for one performer's action. */
function landing(
  take: checkSceneTakes.IPlayed,
  subject: string,
  action: string,
): checkPartnerContacts.IContact {
  const found: checkPartnerContacts.IContact | undefined = checkPartnerContacts
    .measure(take)
    .find((contact: checkPartnerContacts.IContact): boolean =>
      contact.label.endsWith(` ${subject}.${action}`),
    );
  assert(found !== undefined, `${subject}.${action} is read`);
  return found;
}

/** A take whose stored instants of one span are moved by some seconds. */
function retimed(
  take: checkSceneTakes.IPlayed,
  subject: string,
  id: string,
  event: string,
  seconds: number,
): checkSceneTakes.IPlayed {
  const timeline: ITake["timeline"] = structuredClone(take.baked.timeline);
  const span = timeline.tracks
    .find((track) => track.subject === subject)!
    .spans.find((stored) => stored.id === id)!;
  span.events.find((stored) => stored.name === event)!.seconds += seconds;
  return { ...take, baked: { ...take.baked, timeline } };
}

/**
 * A take whose stored track moves some bones of one figure by a world offset,
 * in metres, over the frames inside a film interval.
 */
function displaced(
  take: checkSceneTakes.IPlayed,
  subject: string,
  bones: (bone: string) => boolean,
  offset: IAutoMovieVector3,
  from: number,
  to: number,
): checkSceneTakes.IPlayed {
  const track: SceneTrack.ITrack = { ...take.baked.track, values: take.baked.track.values.slice() };
  const group: number = take.baked.figures.findIndex((figure) => figure.subject === subject);
  const start: number = SceneTrack.prepare(track).offsets[group]!;
  const width: number = track.values.length / track.frames;
  // The stored track reflects the motion's X and Z.
  const shift: readonly number[] = [offset.z, offset.y, offset.x].map((metres: number): number =>
    Math.round(metres * SceneTrack.POSITION_SCALE));
  let moved: number = 0;
  for (let frame: number = 0; frame < track.frames; ++frame) {
    const time: number = frame / track.fps;
    if (time <= from || time >= to) continue;
    track.orders[group]!.forEach((bone: string, entry: number): void => {
      if (!bones(bone)) return;
      const at: number = frame * width + start + entry * SceneTrack.STRIDE;
      for (let axis: number = 0; axis < 3; ++axis) track.values[at + axis]! += shift[axis]!;
      ++moved;
    });
  }
  assert(moved > 0, `moved ${subject} bones inside ${from} to ${to} s`);
  return { ...take, baked: { ...take.baked, track } };
}

/** A performance view whose one action names another target region. */
function retargeted(
  take: checkSceneTakes.IPlayed,
  subject: string,
  action: string,
  region: string,
): checkSceneTakes.IPlayed {
  const original: AutoMovieMotionHumanPerformance = take.performance;
  const view = {
    segments: (performer: string): IAutoMovieMotionHumanSegment[] =>
      original.segments(performer).map((segment: IAutoMovieMotionHumanSegment): IAutoMovieMotionHumanSegment => {
        if (performer !== subject || segment.id !== action) return segment;
        const params = segment.params as { target: object };
        return { ...segment, params: { ...params, target: { ...params.target, region } } };
      }),
    bones: (performer: string) => original.bones(performer),
  };
  return { ...take, performance: view as unknown as AutoMovieMotionHumanPerformance };
}

describe("partner contacts", () => {
  /**
   * The module's load.
   *
   * The reader list is built while the module loads, from row tables the same
   * module declares. Read before their declarations, those tables threw while
   * the scene profile loaded the scene checks. A fresh module graph, entered
   * through the scene checks as the profile enters it, must load and register
   * the same scenes as the graph this file imported.
   */
  test("loads through the scene checks in a fresh module graph", { timeout: PLAY }, async () => {
    vi.resetModules();
    const fresh = await import("./sceneChecks");
    const own = await import("./checkPartnerContacts");
    const registered = fresh.sceneChecks.CHECKS.filter(
      ({ readers }) => readers === own.checkPartnerContacts.READERS,
    );
    assert.equal(registered.length, 1);
    assert.notEqual(own.checkPartnerContacts.READERS, checkPartnerContacts.READERS);
    assert.deepEqual(
      own.checkPartnerContacts.READERS.map(({ scene, takes }) => [scene, takes]),
      checkPartnerContacts.READERS.map(({ scene, takes }) => [scene, takes]),
    );
  });

  /**
   * The registered readings.
   *
   * Every played scene that lands a bare hand on a partner registers every
   * take, and the scene checks run them.
   */
  test("every played scene that lands a bare hand on a partner registers every take", () => {
    const checks = sceneChecks.CHECKS.filter(({ readers }) => readers === checkPartnerContacts.READERS);
    assert.equal(checks.length, 1);
    const order = (a: string, b: string): number => a.localeCompare(b);
    // Farewell's pat and comfort and the partner dance's hold name a site
    // offset, so they land off the region's own point and are not read here.
    assert.deepEqual(
      checkPartnerContacts.READERS.map(({ scene }) => scene).sort(order),
      [
        "bar-fight", "carried-off", "chokehold", "doorway", "goodnight", "partner-stretch",
        "pursuit", "scuffle", "stage-brawl", "stage-slap", "victory-lap", "victory-lap-low-five",
      ].sort(order),
    );
    for (const reader of checkPartnerContacts.READERS) {
      assert(sceneChecks.PLAYED.includes(reader.scene), reader.scene);
      assert.deepEqual(
        reader.takes,
        checkSceneTakes.list([reader.scene]).map(({ index }) => index),
        reader.scene,
      );
    }
  });

  /**
   * The partner side of the held-arm retrace change (33c98250ac).
   *
   * The retrace on a failing speed term left the low five's third athlete with
   * a little fingertip 17.6 mm into the winner's chest and Joe's slap forearm
   * 66.2 mm into Mac's chest, so both takes were refused before any reading
   * (CI run of b8a5e6e345). That refusal is the batch-regression control for
   * these two takes. Each now plays, bakes and passes every scene reading, and
   * this check reads its firm press, shove and slap on both pose sources.
   */
  describe("the retrace change's partner takes", () => {
    let low: checkSceneTakes.IPlayed;
    let bar: checkSceneTakes.IPlayed;
    beforeAll(() => {
      low = played("victory-lap-low-five", 1);
      bar = played("bar-fight", 2);
    }, 2 * PLAY);

    test("play with every reading held and the contacts read", { timeout: PLAY }, () => {
      const press = landing(low, "w3", "firmPress");
      assert.equal(press.side, "right");
      assert.deepEqual(press.failures, []);
      for (const action of ["shove", "slap"]) {
        const contact = landing(bar, "joe", action);
        assert.equal(contact.side, "right", action);
        assert.deepEqual(contact.failures, [], action);
      }
    });

    /**
     * Negative controls, each injected into a normally played and decoded
     * take, which the contact reading itself must reject.
     *
     * 1. The winner's stored shoulder bone moved 20 mm leaves the press off
     *    the decoded region.
     * 2. The same press authored on the other shoulder is off its region on
     *    both sources.
     * 3. A stored arrival 0.4 s early reads the hand still on its way.
     * 4. The pressing hand sunk 15 mm toward the shoulder's bone mid-hold
     *    leaves the region and slides on it, on the decoded track only.
     * 5. Joe's stored slap arrival 0.1 s late no longer starts Mac's synced
     *    reaction.
     */
    test("reject a moved region, a wrong region, an early arrival, a sunk hand and a late slap", { timeout: PLAY }, () => {
      const press = landing(low, "w3", "firmPress");
      const region = low.performance.segments("w1")[0]!.context.body.surfaces.regions.shoulderLeft.bone;
      const reject = (take: checkSceneTakes.IPlayed, pattern: RegExp): string => {
        const failures: string = landing(take, "w3", "firmPress").failures.join("\n");
        assert.match(failures, pattern);
        return failures;
      };

      const moved = reject(
        displaced(low, "w1", (bone: string): boolean => bone === region, { x: 0.02, y: 0, z: 0 }, -1, Infinity),
        /^decoded .*w3\.firmPress right palm on w1\.shoulderLeft is [\d.]+ mm off the region/m,
      );
      assert.doesNotMatch(moved, /^performance /m);

      reject(
        retargeted(low, "w3", "firmPress", "shoulderRight"),
        /^performance .*on w1\.shoulderRight is [\d.]+ mm off the region[\s\S]*^decoded .*on w1\.shoulderRight is/m,
      );

      reject(retimed(low, "w3", "firmPress", "ready", -0.4), /^performance .*w1\.shoulderLeft is [\d.]+ mm off the region/m);

      const middle: number = (press.ready + press.relax) / 2;
      const into: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        low.performance.bones("w1")(middle)[AutoMovieGeometryBoneIndex[region]]!.worldPosition,
        low.performance.bones("w3")(middle)[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition,
      );
      const length: number = AutoMovieGeometryVector3.length(into);
      const sunk = reject(
        displaced(
          low, "w3", (bone: string): boolean => RIGHT_HAND.test(bone),
          { x: (into.x / length) * 0.015, y: (into.y / length) * 0.015, z: (into.z / length) * 0.015 },
          press.ready + (press.relax - press.ready) / 3,
          press.relax - (press.relax - press.ready) / 3,
        ),
        /^decoded .*w3\.firmPress right palm on w1\.shoulderLeft (is [\d.]+ mm off the region|slips [\d.]+ mm)/m,
      );
      assert.doesNotMatch(sunk, /^performance /m);

      const late = landing(retimed(bar, "joe", "slap", "ready", 0.1), "joe", "slap").failures.join("\n");
      assert.match(late, /mac\.slapped starts at [\d.]+ s, not at the landing's [\d.]+ s/);
    });
  });
});
