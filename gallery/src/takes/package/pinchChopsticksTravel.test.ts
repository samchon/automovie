import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieAffordance, IAutoMovieMotionPerformance } from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { assert, test } from "vitest";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { PlaygroundChain } from "../../playground/package/PlaygroundChain";
import { playMovement } from "../../playground/package/playMovement";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { readPerformance } from "./readPerformance";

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
  const model = ArchetypeRegistry.build("createChopsticks", { id: "sticks" });
  const grip: IAutoMovieAffordance = model.affordance("grip");
  const hinge: IAutoMovieAffordance = model.affordance("pinch");
  assert.ok(hinge.kind === "hinge" && hinge.travel !== undefined && hinge.travel > 0);
  const travel: number = hinge.travel;
  const declaration = {
    ...model.declaration,
    id: "sticks",
    affordances: [
      ...(model.declaration.affordances ?? []),
      {
        id: "indexPad",
        kind: "surface" as const,
        frame: { translation: grip.frame.translation, rotation: ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 } },
        extent: null,
        rides: "pinch",
      },
    ],
  };
  const sticks: IAutoMovieMotionPerformance.IProp = AutoMovieMotionHumanObject.prop({
    id: "sticks",
    location: playMovement.location,
    subject: playMovement.reference("sticks"),
    frame: ORIGIN,
    held: { subject: "a", side: "right", site: "grip" },
  });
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
  const compiler = new AutoMovieCompiler();
  try {
    const replaced = compiler.replace([declaration]);
    assert.ok(replaced.success, replaced.success ? undefined : JSON.stringify(replaced.errors));
    const prepared = compiler.motion.prepare({
      type: "performance",
      id: "pinchChopsticks",
      location: playMovement.location,
      props: [sticks],
      performers: [{
        id: "a",
        location: playMovement.location,
        seed: composition.seed,
        source: {
          type: "spawn",
          subject: PlaygroundBodies.source("m1", "a"),
          frame: ORIGIN,
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: node.value.get("a")?.actions ?? [],
      }],
    });
    assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
    const film = prepared.value;
    const action = readPerformance.actions(film, "a", false)[0]!;
    assert.strictEqual(action.program, "pinchChopsticks");
    const at = (name: string): number => readPerformance.eventTime(action, name);
    const read = readPerformance.state(film, "sticks");
    const pinch = (t: number): number => read(t).pinch ?? 0;
    // The drive's four stops are the producer's own values, not near them.
    const keys: readonly number[] = [action.interval.start, at("pinched"), at("opening"), action.interval.end];
    assert.deepEqual(keys.map(pinch), [0, travel, travel, 0]);
    const times: number[] = [];
    const frames: number = Math.ceil(film.interval.end * 240);
    for (let k: number = frames; k >= 0; --k) times.push(Math.min(film.interval.end, k / 240));
    for (const key of keys)
      times.push(key, AutoMovieGeometryMath.adjacentFloat64(key, false), AutoMovieGeometryMath.adjacentFloat64(key, true));
    for (const t of times) {
      if (t < 0 || t > film.interval.end) continue;
      const value: number = pinch(t);
      assert.ok(value >= 0 && value <= travel, `pinch ${value} at ${t} s`);
      assert.ok(prepareGalleryModel.pose(model, { pinch: value }).success, `the hinge refuses ${value} at ${t} s`);
    }
    // The rounding the opening once ended on is the travel the hinge refuses.
    assert.strictEqual(prepareGalleryModel.pose(model, { pinch: -2.842170943040401e-14 }).success, false);
  } finally {
    compiler.close();
  }
});
