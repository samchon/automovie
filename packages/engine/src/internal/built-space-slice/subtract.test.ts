import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { subtract } from "./subtract";

test("an uncovered interval is left whole, even with no length", () => {
  assert.deepEqual(subtract({ lo: 0, hi: 10 }, []), [{ lo: 0, hi: 10 }]);
  assert.deepEqual(subtract({ lo: 5, hi: 5 }, []), [{ lo: 5, hi: 5 }]);
});

test("unsorted covered parts leave the gaps between them", () => {
  assert.deepEqual(
    subtract({ lo: 0, hi: 10 }, [
      { lo: 6, hi: 8 },
      { lo: 2, hi: 3 },
    ]),
    [
      { lo: 0, hi: 2 },
      { lo: 3, hi: 6 },
      { lo: 8, hi: 10 },
    ],
  );
});

test("overlapping parts that reach past both ends leave nothing", () => {
  assert.deepEqual(
    subtract({ lo: 0, hi: 10 }, [
      { lo: 3, hi: 11 },
      { lo: -1, hi: 4 },
    ]),
    [],
  );
  assert.deepEqual(subtract({ lo: 5, hi: 5 }, [{ lo: 0, hi: 10 }]), []);
});

test("a part with no length takes nothing out", () => {
  assert.deepEqual(subtract({ lo: 0, hi: 10 }, [{ lo: 4, hi: 4 }]), [
    { lo: 0, hi: 4 },
    { lo: 4, hi: 10 },
  ]);
});
