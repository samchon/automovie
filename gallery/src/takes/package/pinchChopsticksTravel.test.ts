import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieAffordance, IAutoMovieMotionHumanProp } from "@automovie/interface";
import { AutoMovieMotionHumanObject, AutoMovieMotionHumanPerformance } from "@automovie/motions";
import { assert, test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { PlaygroundChain } from "../../playground/package/PlaygroundChain";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneBuild } from "../../scenes/data/SceneBuild";

/**
 * The held chopsticks' pinch returns exactly to its rest.
 *
 * The human profile's `pinchChopsticks` (`website/build/profile-human/tools.ts`)
 * holds the stock pair in m1's right hand and drives its `pinch` hinge with
 * the index pad: closed over 0.25 s, held 0.25 s and opened over 0.375 s.
 * The hinge admits travel from 0 to its declared spread only, so an opening
 * that ends a rounding error below 0 is refused. Every endpoint is the value
 * its producer stops at, and every film second reads a travel the hinge
 * admits, at the drive's keys, one unit in the last place either side of
 * them, and on a 240 Hz grid.
 */
test("the held chopsticks' pinch travel stays within its admitted interval at every film second", () => {
  const { act, person } = SceneBuild;
  const ORIGIN = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const model = ArchetypeRegistry.build("createChopsticks", {});
  const stock: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop("sticks", model, ORIGIN);
  const contacts: readonly IAutoMovieAffordance[] = stock.affordances!;
  const grip: IAutoMovieAffordance = contacts.find(({ id }) => id === "grip")!;
  const hinge: IAutoMovieAffordance = contacts.find(({ id }) => id === "pinch")!;
  assert.ok(hinge.kind === "hinge" && hinge.travel !== undefined && hinge.travel > 0);
  const travel: number = hinge.travel;
  const sticks: IAutoMovieMotionHumanProp = {
    ...stock,
    held: { subject: "a", side: "right", site: "grip" },
    affordances: [...contacts, {
      id: "indexPad",
      kind: "surface",
      frame: { translation: grip.frame.translation, rotation: ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 } },
      extent: null,
      rides: "pinch",
    }],
  };
  const composition: IPlaygroundComposition = {
    version: 3,
    seed: "pinchChopsticks",
    performers: [person("a", "m1", 0, 0, 0, [act("pinchChopsticks", {
      chopsticks: "sticks", side: "right", indexSite: "indexPad",
      pinchSeconds: 0.25, dwellSeconds: 0.25, openSeconds: 0.375,
    })])],
    mutuals: [],
  };
  const node = PlaygroundChain.build(composition);
  assert.ok(node.success, node.success ? undefined : JSON.stringify(node.errors));
  const prepared = AutoMovieMotionHumanPerformance.prepare({
    seed: composition.seed,
    composition: node.value,
    props: [sticks],
    performers: [{
      subject: "a",
      body: PlaygroundBodies.get("m1").body,
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
  });
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const film: AutoMovieMotionHumanPerformance = prepared.value;
  const segment = film.segments("a")[0]!;
  assert.strictEqual(segment.name, "pinchChopsticks");
  const at = (name: string): number =>
    segment.offset + segment.motion.events.find((event) => event.name === name)!.time;
  const read = film.state("sticks");
  const pinch = (t: number): number => read(t).pinch ?? 0;
  // The drive's four stops are the producer's own values, not near them.
  const keys: readonly number[] = [segment.offset, at("pinched"), at("opening"), segment.end];
  assert.deepEqual(keys.map(pinch), [0, travel, travel, 0]);
  const times: number[] = [];
  const frames: number = Math.ceil(film.end * 240);
  for (let k: number = frames; k >= 0; --k) times.push(Math.min(film.end, k / 240));
  for (const key of keys)
    times.push(key, AutoMovieGeometryMath.adjacentFloat64(key, false), AutoMovieGeometryMath.adjacentFloat64(key, true));
  for (const t of times) {
    if (t < 0 || t > film.end) continue;
    const value: number = pinch(t);
    assert.ok(value >= 0 && value <= travel, `pinch ${value} at ${t} s`);
    assert.ok(prepareGalleryModel.pose(model, { pinch: value }).success, `the hinge refuses ${value} at ${t} s`);
  }
  // The rounding the opening once ended on is the travel the hinge refuses.
  assert.strictEqual(prepareGalleryModel.pose(model, { pinch: -2.842170943040401e-14 }).success, false);
});
