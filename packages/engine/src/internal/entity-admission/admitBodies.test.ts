import { assert, describe, test } from "../../../../../test/src/support/unit";
import { admitBodies } from "./admitBodies";

describe("admitBodies", (): void => {
  const links = new Map([
    ["base", 0],
    ["arm", 1],
  ]);

  test("admits disjoint part sets assigned to distinct known links", (): void => {
    admitBodies(
      [
        { link: "base", parts: ["chassis", "foot"] },
        { link: "arm", parts: ["boom"] },
      ],
      links,
    );
  });

  test("refuses an unknown link, duplicate bodies on one link, and a part shared across links", (): void => {
    assert.throws(
      (): unknown => admitBodies([{ link: "missing" as "base", parts: ["p"] }], links),
      /names no link missing/,
    );
    assert.throws(
      (): unknown =>
        admitBodies(
          [
            { link: "base", parts: ["a"] },
            { link: "base", parts: ["b"] },
          ],
          links,
        ),
      /Link base has two bodies/,
    );
    assert.throws(
      (): unknown =>
        admitBodies(
          [
            { link: "base", parts: ["shared"] },
            { link: "arm", parts: ["shared"] },
          ],
          links,
        ),
      /Part shared rides two links/,
    );
  });
});
