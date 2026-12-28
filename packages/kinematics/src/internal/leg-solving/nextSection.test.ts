import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRootSection } from "../root-carrying/IRootSection";
import { layBase } from "../root-carrying/layBase";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ITimed } from "./ITimed";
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

  test("a way in a frame held at its own start is not late, while one held at a future moment waits", (): void => {
    withTimed(carried, (timed) => {
      const own = sectionOf(timed, CART, { beside: CART });
      const { by } = own;
      if (typeof by !== "object") assert.fail("expected way");
      const heldAt = (moment: number): IRootSection => ({
        ...own,
        by: {
          ...by,
          way: {
            ...by.way,
            in: {
              type: "derived",
              rule: { type: "held", frame: { type: "body", body: "cart" }, at: { type: "instant", id: "begin" } },
              of: [by.way.in],
              bodies: new Int32Array(0),
              statements: new Int32Array(0),
              moment,
            },
          },
        },
      });
      const atStart = nextSection(timed.staging, [heldAt(0)], [], timed.schedule.seconds);
      assert.deepEqual(atStart.late, []);
      const atFuture = nextSection(timed.staging, [heldAt(1)], [], timed.schedule.seconds);
      assert.deepEqual(atFuture.late, [CART]);
    });
  });

  test("indexes finished pieces once across many waiting sections instead of rescanning done", (): void => {
    withTimed(carried, (timed) => {
      const laid = layBase(timed);
      assert.ok(laid.success);
      const basePiece = laid.value.pieces.find(({ body }) => body === CART)!;
      const doneList = Array.from({ length: 64 }, (_, i) => ({
        ...basePiece,
        body: i + 10,
        interval: { start: 0, end: 4 },
      }));
      let reads = 0;
      const counted = new Proxy(doneList, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const sections: IRootSection[] = [
        ...Array.from({ length: 32 }, () => sectionOf(timed, BOX, { beside: CART })),
        sectionOf(timed, CART, "rest"),
      ];
      const chosen = nextSection(timed.staging, sections, counted);
      assert.deepEqual([chosen.index, chosen.late], [32, []]);
      // Indexing `done` once reads each entry once (64), whereas rescanning per section would read 32 * 64 = 2048.
      assert.equal(reads, doneList.length);
    });
  });
});
