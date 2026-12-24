import type { IAutoMovieResolvedFrameFixed, IAutoMovieStaging, IAutoMovieStagingPath } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { withTimed } from "../test/trial/withTimed";
import type { IRootSection } from "./IRootSection";
import type { ITimed } from "./ITimed";
import { layBase } from "./layBase";
import { nextSection } from "./nextSection";

const [CART, CRATE, BOX] = [0, 1, 2] as const;

/** The crate stands on the cart for the whole time. */
const carried: IAutoMovieStaging = createDrive([
  meetAt("stands", spanOf(atMoment("begin")), onBody("crate", "under"), onBody("cart", "top")),
]);

/** Number of that relation. */
const STANDS = 4;

/** A section of the whole time. The way is that of the cart, read in the frame of another body. */
const sectionOf = ({ ways: [way] }: ITimed, body: number, by: "base" | "rest" | { readonly beside: number }, holder: number = -1): IRootSection => {
  const beside = (other: number): IAutoMovieResolvedFrameFixed => ({
    type: "fixed", body: other, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  return {
    body, interval: { start: 0, end: 4 }, holder, depth: 0,
    by: typeof by === "string" ? by : { ...way!, way: { ...way!.way, in: beside(by.beside) } },
  };
};

describe("The order in which roots are placed", (): void => {
  test("what waits for another body is worked on behind it", (): void => {
    withTimed(carried, (timed) => {
      const sections = [sectionOf(timed, BOX, { beside: CART }), sectionOf(timed, CART, "rest")];
      const first = nextSection(timed.staging, sections, []);
      assert.deepEqual([first.index, first.late], [1, []]);
      const laid = layBase(timed);
      assert.ok(laid.success);
      const second = nextSection(timed.staging, sections.slice(0, 1), laid.value.pieces.filter(({ body }) => body === CART));
      assert.deepEqual([second.index, second.late], [0, []]);
    });
  });

  test("in a ring a root with a base goes first, and is written in the world", (): void => {
    withTimed(carried, (timed) => {
      const sections = [sectionOf(timed, CART, { beside: CRATE }), sectionOf(timed, CRATE, "base", STANDS)];
      const { index, section, late } = nextSection(timed.staging, sections, []);
      assert.deepEqual([index, section.holder, late], [1, -1, []]);
    });
  });

  test("in a ring without a base the first one goes and names what it waits for", (): void => {
    withTimed(carried, (timed) => {
      const sections = [sectionOf(timed, CART, { beside: BOX }), sectionOf(timed, BOX, { beside: CART })];
      const { index, late } = nextSection(timed.staging, sections, []);
      assert.deepEqual([index, late], [0, [BOX]]);
    });
  });

  test("a body that hangs on the one that asks is not known for it", (): void => {
    withTimed(carried, (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const crate = laid.value.pieces.filter(({ body }) => body === CRATE).map((one) => ({ ...one, holder: STANDS }));
      const { late } = nextSection(timed.staging, [sectionOf(timed, CART, { beside: CRATE })], crate);
      assert.deepEqual(late, [CRATE]);
    });
  });
});

describe("Bodies whose ways follow each other", (): void => {
  test("are drawn, and the ring is told at the way that goes first", (): void => {
    const way = (id: string, body: string, other: string): IAutoMovieStagingPath => ({
      type: "path", id, location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
      course: {
        type: "points", frame: onBody(body), in: onBody(other), attitude: { type: "free" },
        points: [{ place: { x: 1, y: 0, z: 0 } }, { place: { x: 1, y: 0, z: 1 } }],
      },
    });
    const drive: IAutoMovieStaging = createDrive([]);
    const staging: IAutoMovieStaging = {
      ...drive,
      statements: [...drive.statements.filter(({ type }) => type !== "path"), way("one", "cart", "box"), way("other", "box", "cart")],
    };
    const db = createDatabase();
    const run = AutoMovieCompilerStagingCompilation.install({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const compiled = read(db, (context) => run(context, { staging }));
    db.close();
    assert.ok(compiled.value !== null && !compiled.success);
    assert.ok(compiled.errors.some(({ kind, segments }) => kind === "cycle" && segments[0] === "statements" && segments[1] === 3));
  });
});
