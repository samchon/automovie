import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanCaptureFinish } from "./IHumanCaptureFinish";
import type { IHumanLashMount } from "./eyelashes/IHumanLashMount";
import type { IHumanAppearanceMount } from "./hair/IHumanAppearanceMount";
import { mountHumanCaptureFinish } from "./mountHumanCaptureFinish";
import { prepareHumanDrawSource } from "./prepareHumanDrawSource";
import { F_FINISHED_PARAMETERS } from "./skin-appearance/F_FINISHED_PARAMETERS";
import type { IHumanDressedMounts } from "./underwear/IHumanDressedMounts";

const LOOK: IAutoMovieHumanAppearance = F_FINISHED_PARAMETERS.appearance!;

/** Layers that record each call and draw nothing. */
function layers(calls: unknown[][], refused: boolean): Pick<IHumanDressedMounts, "appearance" | "lashes"> {
  return {
    appearance: (): IHumanAppearanceMount => ({
      apply: (choice): void => { calls.push(["hair", choice]); },
      update: (): void => { calls.push(["hair.update"]); },
      dispose: (): void => { calls.push(["hair.dispose"]); },
      profile: {
        hair: { cuts: 1, bytes: 0, guides: 0, atlasBytes: 0, coverageBuilds: 0, materials: 0 },
        brow: { margins: 2, lines: 0, strips: 0 },
      },
    }),
    lashes: (): IHumanLashMount => ({
      apply: (pair, representation) => {
        calls.push(["lashes", pair, representation]);
        return refused
          ? { success: false, value: [], diagnostics: [
              { side: "left", row: null, path: "lashPair.left", vertex: null, reason: "no margin" },
              { side: "right", row: null, path: "lashPair.right", vertex: null, reason: "no lid" },
            ] }
          : { success: true, value: [] };
      },
      update: (): void => { calls.push(["lashes.update"]); },
      dispose: (): void => { calls.push(["lashes.dispose"]); },
      read: (): undefined => undefined,
      positions: new Float64Array(0),
      profile: { margins: 4, rows: 0, sets: 0 },
    }),
  };
}

function mount(calls: unknown[][], refused: boolean = false): IHumanCaptureFinish {
  // The recorded layers read neither the skin nor the instance.
  return mountHumanCaptureFinish(
    {} as IAutoMovieHumanPreparedSkin, {} as IAutoMovieRenderModelInstance,
    LOOK, layers(calls, refused), prepareHumanDrawSource(),
  );
}

test("a finish draws one look, follows each placement and releases once in reverse", (): void => {
  const calls: unknown[][] = [];
  const finish: IHumanCaptureFinish = mount(calls);
  assert.deepEqual(calls, [["hair", LOOK], ["lashes", LOOK.lashPair, "tube"]]);
  assert.deepEqual([finish.profile.hair.cuts, finish.profile.brow.margins, finish.profile.lashes.margins], [1, 2, 4]);
  calls.length = 0;
  finish.update();
  finish.dispose();
  finish.dispose();
  assert.deepEqual(calls, [["hair.update"], ["lashes.update"], ["lashes.dispose"], ["hair.dispose"]]);
});

test("refused lashes name every fault and release the hair", (): void => {
  const calls: unknown[][] = [];
  assert.throws((): IHumanCaptureFinish => mount(calls, true), /lashPair\.left: no margin; lashPair\.right: no lid/u);
  assert.deepEqual(calls.slice(2), [["lashes.dispose"], ["hair.dispose"]]);
});
