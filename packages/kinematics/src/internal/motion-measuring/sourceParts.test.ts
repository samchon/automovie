import type { AutoMovieCompilerSide, IAutoMovieRig, IAutoMovieStagingRelation, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import type { IMeasureReader } from "./IMeasureReader";
import type { IMeasureSource } from "./IMeasureSource";
import { createContext } from "./createContext";
import { sourceMeasure } from "./sourceMeasure";

/** A box of 2 kg that slides over a fixed one for 2 seconds at a speed in m/s. */
function slide(speed: number, statements: readonly IAutoMovieStagingStatement[]): playStated.IPlayed {
  const base: IAutoMovieRig = createBlockRig({
    id: "base", mass: 5, half: { x: 5, y: 0.5, z: 0.5 },
    sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.5, z: 0 } }, patch: { x: 5, z: 0.5 } }],
  });
  const box: IAutoMovieRig = createBlockRig({
    id: "box", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 },
    sites: [{ id: "rest", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } }, patch: { x: 0.1, z: 0.1 } }],
  });
  return playStated({
    // Another contact bears the box while that of the test does not hold.
    end: 2, instants: { off: 0.5, on: 1 }, statements: [...statements, rests("other", spanOf(atMoment("off"), atMoment("on")))],
    bodies: [{ id: "base", fixed: true, rig: base }, { id: "box", rig: box, place: [[0, speed], 0.6, 0] }],
  });
}

const rests = (id: string, during: IAutoMovieStagingRelation["during"], except?: IAutoMovieStagingRelation["except"]): IAutoMovieStagingRelation => ({
  type: "relation", id, meet: "surfaces", during, a: onBody("base", "top"), b: onBody("box", "rest"),
  hold: { x: { type: "open" }, z: { type: "open" } },
  ...(except === undefined ? {} : { except }),
});

function prepare(played: playStated.IPlayed, id: string, measure: "slip" | "load"): IMeasureSource {
  const relation: number = played.numberOf(id);
  const reader: IMeasureReader = measure === "slip" ? { type: "slip", relation } : { type: "load", relation, part: "normal" };
  return sourceMeasure(createContext(played, null), reader, played.motion.interval, null, 1e-4)!;
}

test.each(["slip", "load"] as const)("the %s of a relation with an exclusion is that of the contacts on either side of it", (measure): void => {
  // Nothing drives a box that slides evenly against friction, so its contacts bear it only at rest.
  const speed: number = measure === "slip" ? 1 : 0;
  const cut = prepare(slide(speed, [rests("rests", spanOf(atMoment("start")), [spanOf(atMoment("off"), atMoment("on"))])]), "rests", measure);
  const split = slide(speed, [rests("before", spanOf(atMoment("start"), atMoment("off"))), rests("behind", spanOf(atMoment("on")))]);
  const parts = { before: prepare(split, "before", measure), behind: prepare(split, "behind", measure) } as const;
  const read = (source: IMeasureSource, second: number, side: AutoMovieCompilerSide): number | string => {
    const range = source.read(second, side);
    return range.type === "range" ? range.first : range.missing;
  };
  for (const [second, side, part] of [
    [0, "right", "before"], [0.25, "right", "before"], [0.5, "left", "before"],
    [1, "right", "behind"], [1.25, "left", "behind"], [2, "left", "behind"],
  ] as const) {
    const value: number | string = read(cut, second, side);
    assert.equal(value, read(parts[part], second, side));
    // The slip counts anew where the surfaces meet again. The load is the weight of the box.
    const expected: number = measure === "load" ? 19.62 : second - (part === "before" ? 0 : 1);
    assert.ok(typeof value === "number" && Math.abs(value - expected) <= 1e-4, `${second} ${side}: ${value}`);
  }
  for (const [second, side] of [[0.5, "right"], [0.75, "right"], [1, "left"]] as const) {
    const found = cut.read(second, side);
    assert.deepEqual(found, { type: "open", missing: "relation rests", halve: false });
  }
  for (const second of [0.5, 1]) assert.ok(cut.cuts.includes(second));
  assert.equal(cut.enclose(0.5, 1, null).type, "open");
  assert.equal(cut.enclose(1, 2, null).type, parts.behind.enclose(1, 2, null).type);
});
