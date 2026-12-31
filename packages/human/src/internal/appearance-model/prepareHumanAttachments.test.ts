import type { IAutoMovieHumanAppearance, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanBrowSet } from "../brow-appearance/IHumanBrowSet";
import type { IHumanLashSet } from "../eyelashes/IHumanLashSet";
import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";
import { prepareHumanAttachments } from "./prepareHumanAttachments";

const SIDES = ["left", "right"] as const;

test("a builder draws its own side alone, and a part of the other side gives way to the measured one", (): void => {
  const skin = { revision: "one" } as IAutoMovieHumanPreparedSkin;
  const appearance: Pick<IAutoMovieHumanAppearance, "browPair" | "lashPair" | "attachments"> = {
    browPair: { left: { color: "black" }, right: { color: "black" } },
    lashPair: { left: { color: "black", length: 10 }, right: { color: "black", length: 10 } },
    attachments: [
      { region: "brow", side: "right", factory: "arch", revision: "one" },
      { region: "lash", side: "left", factory: "curve", revision: "one" },
      { region: "lash", side: "right", factory: "crossed", revision: "one" },
    ],
  };
  // The readers stand in for the hairs. Each part remembers what it was asked for.
  const asked: Map<object, unknown> = new Map();
  function grow<Set extends object>(pair: Readonly<Record<string, unknown>> = {}): Set[] {
    return SIDES.filter((side) => pair[side] !== undefined).map((side): Set => {
      const set = { side } as unknown as Set;
      asked.set(set, pair[side]);
      return set;
    });
  }
  const crossed: IHumanLashSet = grow<IHumanLashSet>({ left: null })[0]!;
  const calls: string[] = [];
  const factories: IAutoMovieHumanPartFactories = { attachments: {
    arch: {
      region: "brow", revision: "one",
      prepare({ skin: own, side, source, anatomical }) {
        assert.equal(own, skin);
        calls.push(`brow.${side}`);
        return { part: anatomical({ ...source, thickness: 1.5 }) };
      },
    },
    curve: {
      region: "lash", revision: "one",
      prepare({ side, source, anatomical }) {
        calls.push(`lash.${side}`);
        return { part: anatomical({ ...source, length: 8 }) };
      },
    },
    crossed: {
      region: "lash", revision: "one",
      prepare({ anatomical }) {
        assert.equal(anatomical(), anatomical());
        return { part: crossed };
      },
    },
  } };
  function read(installed?: IAutoMovieHumanPartFactories) {
    const findings: IHumanAppearanceFinding[] = [];
    const { brows, lashes } = prepareHumanAttachments(skin, appearance, installed, findings);
    let rightReads = 0;
    const parts: readonly (IHumanBrowSet | IHumanLashSet)[] = [
      ...brows((pair) => grow<IHumanBrowSet>(pair)),
      ...lashes((pair) => {
        if (pair?.right) ++rightReads;
        return { success: true, value: grow<IHumanLashSet>(pair) };
      }).value,
    ];
    assert.equal(rightReads, 1);
    return { drawn: parts.map((part) => [part.side, asked.get(part)]), paths: findings.map(({ path }) => path) };
  }
  const { browPair, lashPair } = appearance;
  assert.deepEqual(read(factories), {
    drawn: [
      ["left", browPair.left], ["right", { ...browPair.right, thickness: 1.5 }],
      ["left", { ...lashPair.left, length: 8 }], ["right", lashPair.right],
    ],
    paths: ["lashPair.right"],
  });
  assert.deepEqual(calls, ["brow.right", "lash.left"]);
  // Without the builders the measured hairs are drawn, and every choice is named.
  assert.deepEqual(read(), {
    drawn: [["left", browPair.left], ["right", browPair.right], ["left", lashPair.left], ["right", lashPair.right]],
    paths: [0, 1, 2].map((index) => `$.appearance.attachments.${index}.factory`),
  });
  assert.equal(calls.length, 2);
  const refused = read({ attachments: {
    ...factories.attachments,
    crossed: {
      region: "lash", revision: "one",
      prepare({ anatomical }) {
        anatomical();
        throw new RangeError("Inverted right lash roots.");
      },
    },
  } });
  assert.deepEqual(refused, {
    drawn: [
      ["left", browPair.left], ["right", { ...browPair.right, thickness: 1.5 }],
      ["left", { ...lashPair.left, length: 8 }], ["right", lashPair.right],
    ],
    paths: ["lashPair.right"],
  });
  const notes: IHumanAppearanceFinding[] = [];
  const selected = prepareHumanAttachments(skin, appearance, factories, notes);
  assert.throws(() => selected.lashes((pair) => {
    if (pair?.right) throw new RangeError("No measured lid.");
    return { success: true, value: [] };
  }), /No measured lid/);
  assert.equal(notes.length, 0);
});
