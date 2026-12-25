import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import assert from "node:assert/strict";
import { test, vi, type MockInstance } from "vitest";

import type { IHumanCaptureFinish } from "./IHumanCaptureFinish";
import type { IHumanLashMount } from "./eyelashes/IHumanLashMount";
import type { IHumanAppearanceMount } from "./hair/IHumanAppearanceMount";
import { mountHumanCaptureFinish } from "./mountHumanCaptureFinish";
import { prepareHumanDrawSource } from "./prepareHumanDrawSource";
import { F_FINISHED_PARAMETERS } from "./skin-appearance/F_FINISHED_PARAMETERS";
import type { IHumanDressedMounts } from "./underwear/IHumanDressedMounts";

const LOOK: IAutoMovieHumanAppearance = F_FINISHED_PARAMETERS.appearance!;

/**
 * Whether the lids carry all lashes, name faults or break the layer, both layers break at
 * each placement, or no scalp hair grows.
 */
type ILids = "whole" | "faulty" | "broken" | "stale" | "bald";

/** Layers that record each call and draw nothing. */
function layers(calls: unknown[][], lids: ILids): Pick<IHumanDressedMounts, "appearance" | "lashes"> {
  return {
    appearance: (): IHumanAppearanceMount => ({
      apply: (choice): void => {
        calls.push(["hair", choice]);
        if (lids === "bald" && choice?.hair !== undefined) throw new Error("no scalp");
      },
      update: (): void => {
        calls.push(["hair.update"]);
        if (lids === "stale") throw new Error("stale brows");
      },
      dispose: (): void => { calls.push(["hair.dispose"]); },
      findings: [],
      profile: {
        hair: { cuts: 1, bytes: 0, guides: 0, materials: 0 },
        brow: { margins: 2, lines: 0, hairs: 0 },
      },
    }),
    lashes: (): IHumanLashMount => ({
      apply: (pair, representation) => {
        calls.push(["lashes", pair, representation]);
        if (lids === "broken") throw new Error("another skin");
        return lids === "faulty"
          ? { success: false, value: [], diagnostics: [
              { side: "left", row: null, path: "lashPair.left", vertex: null, reason: "no margin" },
              { side: "right", row: null, path: "lashPair.right", vertex: null, reason: "no lid" },
            ] }
          : { success: true, value: [] };
      },
      update: (): void => {
        calls.push(["lashes.update"]);
        if (lids === "stale") throw new Error("stale lashes");
      },
      dispose: (): void => { calls.push(["lashes.dispose"]); },
      read: (): undefined => undefined,
      positions: new Float64Array(0),
      profile: { margins: 4, rows: 0, sets: 0 },
    }),
  };
}

function mount(calls: unknown[][], lids: ILids = "whole"): IHumanCaptureFinish {
  // The recorded layers read neither the skin nor the instance.
  return mountHumanCaptureFinish(
    {} as IAutoMovieHumanPreparedSkin, {} as IAutoMovieRenderModelInstance,
    LOOK, layers(calls, lids), prepareHumanDrawSource(),
  );
}

test("a finish draws one look, follows each placement and releases once in reverse", (): void => {
  const calls: unknown[][] = [];
  const finish: IHumanCaptureFinish = mount(calls);
  assert.deepEqual(calls, [["hair", LOOK], ["lashes", LOOK.lashPair, "card"]]);
  calls.length = 0;
  finish.update();
  finish.dispose();
  finish.dispose();
  assert.deepEqual(calls, [["hair.update"], ["lashes.update"], ["lashes.dispose"], ["hair.dispose"]]);
});

test("lashes with faults are drawn, and every fault is named", (): void => {
  const calls: unknown[][] = [];
  const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
  try {
    const finish: IHumanCaptureFinish = mount(calls, "faulty");
    finish.update();
    assert.deepEqual(calls.slice(2), [["hair.update"], ["lashes.update"]]);
    assert.equal(told.mock.calls.length, 1);
    assert.match(String(told.mock.calls[0]![0]), /lashPair\.left: no margin; lashPair\.right: no lid/u);
  } finally {
    told.mockRestore();
  }
});

test("a layer that cannot follow a placement is named and stops neither the other one nor the picture", (): void => {
  const calls: unknown[][] = [];
  const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
  try {
    mount(calls, "stale").update();
    assert.deepEqual(calls.slice(2), [["hair.update"], ["lashes.update"]]);
    assert.deepEqual(told.mock.calls.map(([text, error]) => [text, String(error)]), [
      ["The brows are drawn as they last lay:", "Error: stale brows"],
      ["The lashes are drawn as they last lay:", "Error: stale lashes"],
    ]);
  } finally {
    told.mockRestore();
  }
});

test("a lash layer that fails is released and named, and the hair is drawn", (): void => {
  const calls: unknown[][] = [];
  const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
  try {
    const finish: IHumanCaptureFinish = mount(calls, "broken");
    assert.deepEqual(told.mock.calls.map(([text, error]) => [text, String(error)]), [
      ["The person is drawn without lashes:", "Error: another skin"],
    ]);
    finish.update();
    finish.dispose();
    assert.deepEqual(calls.slice(2), [["lashes.dispose"], ["hair.update"], ["hair.dispose"]]);
  } finally {
    told.mockRestore();
  }
});

test("brows grow on a person whose scalp hair cannot", (): void => {
  const calls: unknown[][] = [];
  const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
  try {
    mount(calls, "bald");
    const { hair: _hair, ...rest }: IAutoMovieHumanAppearance = LOOK;
    assert.deepEqual(calls, [["hair", LOOK], ["hair", rest], ["lashes", LOOK.lashPair, "card"]]);
    assert.deepEqual(told.mock.calls.map(([text, error]) => [text, String(error)]), [
      ["The person is drawn without scalp hair:", "Error: no scalp"],
    ]);
  } finally {
    told.mockRestore();
  }
});
