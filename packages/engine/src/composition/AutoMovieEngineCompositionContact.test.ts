import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineCompositionContact } from "../index";

describe("AutoMovieEngineCompositionContact.prepareResolveEvents admission", () => {
  test("reads each weapon id a fixed number of times however many weapons there are", () => {
    function reads(count: number): number {
      let read: number = 0;
      const weapons: IAutoMovieResolveContactEvents.IWeapon[] = Array.from(
        { length: count },
        (_, index: number): IAutoMovieResolveContactEvents.IWeapon => ({
          get id(): string {
            ++read;
            return `weapon-${index}`;
          },
          owner: "fighter",
          radius: 0.1,
          start: index,
          group: `group-${index % 3}`,
          position: () => ({ x: 0, y: 0, z: 0 }),
        }),
      );
      AutoMovieEngineCompositionContact.prepareResolveEvents({
        weapons,
        bodies: [],
        step: 0.1,
      });
      return read;
    }
    const few: number = reads(32);
    assert.equal(reads(64), 2 * few);
  });

  test("refuses the first repeated id in input order, after earlier weapons' own refusals", () => {
    const weapon = (
      id: string,
      patch: Partial<IAutoMovieResolveContactEvents.IWeapon> = {},
    ): IAutoMovieResolveContactEvents.IWeapon => ({
      id,
      owner: "fighter",
      radius: 0.1,
      position: () => ({ x: 0, y: 0, z: 0 }),
      ...patch,
    });
    const prepare = (
      weapons: IAutoMovieResolveContactEvents.IWeapon[],
    ): unknown =>
      AutoMovieEngineCompositionContact.prepareResolveEvents({
        weapons,
        bodies: [],
        step: 0.1,
      });
    assert.throws(
      () => prepare([weapon("a"), weapon("b"), weapon("b"), weapon("a")]),
      { message: "Repeated contact weapon b" },
    );
    assert.throws(
      () =>
        prepare([
          weapon("a"),
          weapon("b", { start: 1, end: 0 }),
          weapon("a"),
        ]),
      { message: "Contact weapon b has a live span that ends before it begins" },
    );
    assert.throws(
      () => prepare([weapon("a"), weapon("a", { start: 1, end: 0 })]),
      { message: "Repeated contact weapon a" },
    );
  });
});
