import type { IAutoMovieCompilerQueryContext, IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { box } from "../test/box";
import { query } from "../test/query";
import { read } from "../test/read";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";

/** What an author states: 24 targets of a chain, and a body on which the ninth of them lies. */
interface IStated {
  /** Distance of each target from the root, as a share of the length of the chain. */
  readonly places: readonly number[];
  readonly seconds: readonly number[];

  /** Where between two targets the chain is fastest, and how long it still follows the last way. */
  readonly peaks: readonly number[];
  readonly overlaps: readonly number[];

  /** How far the body has moved at 0, 6, 12, 18 and 24 s, as such a share too. It goes evenly between. */
  readonly carrier: readonly number[];
}

const CARRIED: number = 8;
const START: IStated = {
  places: Array.from({ length: 24 }, (_, i) => 0.4 + 0.02 * i),
  seconds: Array.from({ length: 24 }, (_, i) => i),
  peaks: Array.from({ length: 24 }, () => 0.5),
  overlaps: Array.from({ length: 24 }, () => 0.2),
  carrier: [0, 0.05, 0.1, 0.15, 0.2],
};

/** Numbers as the widths of the parts of a model, so that each one is a field of its own. */
function listed(id: string, numbers: readonly number[]): IAutoMovieModelDeclaration {
  return {
    ...box(), id,
    parts: numbers.map((width, i) => ({ id: String(i), shape: { type: "box", width, height: 1, depth: 1 } })),
  };
}

function numberAt(context: IAutoMovieCompilerQueryContext, list: string, i: number): number {
  const shape = context.member("model", list)?.child("parts")?.child(i)?.child("shape")?.value;
  if (shape?.type !== "box" || typeof shape.width !== "number") throw new Error(`No number ${i} in ${list}`);
  return shape.width;
}

/**
 * Compute a chain of two links by units: gather one target, solve its pose from
 * what was gathered alone, and lay the ways of the whole list. The pose is the law
 * of cosines.
 */
function open(links: readonly [number, number]): {
  readonly ask: (stated: IStated) => readonly number[];
  readonly runs: string[];
} {
  const db: IDatabase = createDatabase();
  const runs: string[] = [];
  const [upper, lower] = links;
  const carried: ReturnType<typeof query<number>> = query(db, "carried", (context, second) => {
    const piece: number = Math.min(3, Math.floor(Number(second) / 6));
    const [from, to] = [piece, piece + 1].map((i) => numberAt(context, "carrier", i));
    return from! + (to! - from!) * (Number(second) / 6 - piece);
  });
  const gathered: ReturnType<typeof query<number>> = query(db, "gather", (context, id) => {
    const i: number = Number(id);
    const place: number = numberAt(context, "places", i);
    return (upper + lower) * (i === CARRIED ? place + carried(context, String(numberAt(context, "seconds", i))) : place);
  });
  const pose = db.register<number, number, never>({
    name: "pose",
    execute(_context, { input }) {
      runs.push("pose");
      return { success: true, value: Math.acos((input ** 2 - upper ** 2 - lower ** 2) / (2 * upper * lower)) };
    },
  });
  const ways: ReturnType<typeof query<readonly number[]>> = query(db, "ways", (context) => {
    runs.push("ways");
    return START.places.flatMap((_, i) => [
      pose(context, { input: gathered(context, String(i)) }).value!,
      ...["seconds", "peaks", "overlaps"].map((list) => numberAt(context, list, i)),
    ]);
  });
  return {
    runs,
    ask(stated): readonly number[] {
      const lists: readonly IAutoMovieModelDeclaration[] =
        Object.entries(stated).map(([id, numbers]: [string, readonly number[]]) => listed(id, numbers));
      assert.ok(db.submit("", lists).success);
      return read(db, (context) => ways(context, ""));
    },
  };
}

function changed(list: keyof IStated, at: number, by: number): IStated {
  return { ...START, [list]: START[list].map((value, i) => i === at ? value + by : value) };
}

describe("The units of a law of motion on chains of 0.65 m, 1.03 m and 10.1 m", (): void => {
  const edits: readonly { readonly name: string; readonly stated: IStated; readonly runs: readonly string[] }[] = [
    { name: "the second of a target in empty air", stated: changed("seconds", 5, 0.25), runs: ["ways"] },
    { name: "the place of the greatest speed", stated: changed("peaks", 5, 0.1), runs: ["ways"] },
    { name: "an overlap", stated: changed("overlaps", 5, 0.1), runs: ["ways"] },
    { name: "the place of one target", stated: changed("places", 5, 0.01), runs: ["pose", "ways"] },
    { name: "the movement of the body after the contact", stated: changed("carrier", 3, 0.02), runs: [] },
    // 0.02 would carry the ninth target to the place of the thirteenth, whose pose is kept.
    { name: "the movement of the body before the contact", stated: changed("carrier", 1, 0.03), runs: ["pose", "ways"] },
    { name: "the second of the target on the moving body", stated: changed("seconds", CARRIED, 0.25), runs: ["pose", "ways"] },
  ];
  for (const { name, stated, runs } of edits)
    test(name, (): void => {
      for (const links of [[0.35, 0.3], [0.55, 0.48], [5.7, 4.4]] as const) {
        const session: ReturnType<typeof open> = open(links);
        const first: readonly number[] = session.ask(START);
        assert.equal(session.runs.splice(0).filter((run) => run === "pose").length, 24);
        assert.deepEqual(session.ask(stated), open(links).ask(stated));
        assert.deepEqual(session.runs.splice(0).sort((a, b) => a < b ? -1 : a > b ? 1 : 0), runs);
        // Going back solves no pose.
        assert.deepEqual(session.ask(START), first);
        assert.ok(!session.runs.includes("pose"));
      }
    });
});
