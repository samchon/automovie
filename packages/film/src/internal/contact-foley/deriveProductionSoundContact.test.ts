import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieShotDisplay,
  IAutoMovieModel,
  IAutoMovieProductionSoundEvent,
  IAutoMovieSampledChannel,
  IAutoMovieShotEventContract,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoundSubjectSample } from "../spatial-sound/ISoundSubjectSample";
import type { prepareSampleSoundSubject } from "../spatial-sound/prepareSampleSoundSubject";
import { contactFoleyFixture } from "../test/engine/contactFoleyFixture";
import { productionSoundCompiled } from "../test/engine/productionSoundCompiled";
import type { IContactGap } from "./IContactGap";
import { bodyGap } from "./bodyGap";
import { deriveProductionSoundContact } from "./deriveProductionSoundContact";

type Reader = ReturnType<typeof prepareSampleSoundSubject>;

function compiledWith(interactions: IAutoMovieShotDisplay["interactions"]): IAutoMovieCompiledShotSource {
  const base: IAutoMovieCompiledShotSource = productionSoundCompiled();
  return { ...base, models: [], shot: { ...base.shot, interactions } };
}

function contact(subjects: string[]): IAutoMovieShotEventContract {
  return { id: "set-down", kind: "contact", window: { from: 0.4, to: 0.6 }, subjects, predicates: [] };
}

function at(centroid: IAutoMovieVector3, moving: boolean): ISoundSubjectSample {
  return { centroid, count: 1, variance: 0, model: "none", scale: 1, moving };
}

// A sampler that counts its calls; the readers ignore what it returns.
function counting(): { calls: number[]; objects: { keys: readonly string[]; sample: (t: number) => (IAutoMovieSampledChannel | undefined)[] } } {
  const calls: number[] = [];
  return {
    calls,
    objects: {
      keys: [],
      sample: (t: number): (IAutoMovieSampledChannel | undefined)[] => {
        calls.push(t);
        return [];
      },
    },
  };
}

function derive(
  compiled: IAutoMovieCompiledShotSource,
  subjects: string[],
  readers: Reader[],
  current: ISoundSubjectSample[],
  objects: ReturnType<typeof counting>["objects"],
): IAutoMovieProductionSoundEvent.IContact {
  const noSize = (_model: IAutoMovieModel): number | null => null;
  return deriveProductionSoundContact(compiled, contact(subjects), 0.5, noSize, objects, readers, current);
}

describe("deriveProductionSoundContact", (): void => {
  const recorded: IAutoMovieCompiledShotSource = compiledWith([contactFoleyFixture.landing("hit", 0.5, { x: 5, y: 0, z: 0 })]);

  test("never samples the earlier pose when the only subject is the recorded striker", (): void => {
    const { calls, objects } = counting();
    const lone = derive(recorded, ["cup"], [(): ISoundSubjectSample => at({ x: 0, y: 0, z: 0 }, true)], [at({ x: 0.5, y: 0, z: -3 }, true)], objects);
    assert.deepEqual(calls, []);
    // One velocity closes at its own magnitude against the world.
    assert.equal(lone.impactSpeed, 5);
  });

  test("samples the earlier pose once, 1 ms before the contact, for every other subject", (): void => {
    const { calls, objects } = counting();
    // The table moved 1 mm along x in the 1 ms step: 1 m/s; the cup strikes at 5 m/s.
    const table: Reader = (): ISoundSubjectSample => at({ x: -0.001, y: 0, z: -3 }, true);
    const pair = derive(recorded, ["cup", "table", "shelf"], [table, table, table], [at({ x: 0.5, y: 0, z: -3 }, true), at({ x: 0, y: 0, z: -3 }, true), at({ x: 0, y: 0, z: -3 }, true)], objects);
    assert.deepEqual(calls, [0.5 - 0.001]);
    assert.ok(Math.abs(pair.impactSpeed - 4) < 1e-9);
  });

  test("falls back to the reference speed and size when nothing moves and no impact is recorded", (): void => {
    const { calls, objects } = counting();
    const still: Reader = (): ISoundSubjectSample => at({ x: 0, y: 0, z: 0 }, false);
    const quiet = derive(compiledWith([]), ["cup"], [still], [at({ x: 0, y: 0, z: 0 }, false)], objects);
    assert.deepEqual(calls, [0.5 - 0.001]);
    // CONTACT_MODES: a 0.3 m reference size and a 1 m/s reference speed.
    assert.deepEqual(quiet, { participants: [{ subject: "cup", material: "soft", sizeMeters: 0.3 }], impactSpeed: 1 });
  });

  test("sounds a participant as its model's declared acoustic class at its scaled rest size", (): void => {
    const bell: IAutoMovieModel = {
      id: "bell-model",
      name: null,
      origin: "generated",
      parts: [],
      skeleton: null,
      body: null,
      materials: [],
      acoustic: "metal",
      asset: null,
    };
    const compiled: IAutoMovieCompiledShotSource = { ...compiledWith([]), models: [bell] };
    const still: Reader = (): ISoundSubjectSample => at({ x: 0, y: 0, z: 0 }, false);
    const gaps: IContactGap[] = [];
    const struck: IAutoMovieProductionSoundEvent.IContact = deriveProductionSoundContact(
      compiled,
      contact(["bell", "table"]),
      0.5,
      // The bell's rest box is 0.25 m on its longest edge; the table's model is absent.
      (model: IAutoMovieModel): number | null => (model.id === "bell-model" ? 0.25 : null),
      counting().objects,
      [still, still],
      [{ ...at({ x: 0, y: 0, z: 0 }, false), model: "bell-model", scale: 2 }, at({ x: 0, y: 0, z: 0 }, false)],
      gaps,
    );
    assert.deepEqual(gaps, [{ missing: "model", subject: "table" }, { missing: "speed", subject: null }]);
    assert.deepEqual(struck.participants, [
      { subject: "bell", material: "metal", sizeMeters: 0.5 },
      { subject: "table", material: "soft", sizeMeters: 0.3 },
    ]);
  });

  test("misses the size only of a body that rings by its size", (): void => {
    assert.deepEqual(bodyGap("bell", true, false, "metal"), { missing: "size", subject: "bell" });
    assert.equal(bodyGap("bell", true, true, "metal"), null);
    assert.equal(bodyGap("glove", true, false, "soft"), null);
    assert.equal(bodyGap("bell", true, false,
      { type: "modes", modes: [{ hz: 440, decaySeconds: 1, gain: 1 }], contactSeconds: 0.001 }), null);
  });
});
