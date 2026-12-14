import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLinkBody } from "@automovie/interface";

import { admitBodies } from "./admitBodies";

const makeBody = <Link extends string>(
  link: Link,
  parts: string[],
): IAutoMovieLinkBody<Link> => ({
  link,
  body: { mass: 1, centerOfMass: null },
  shapes: [],
  parts,
});

describe("admitBodies", (): void => {
  const links = new Map([
    ["base", 0],
    ["arm", 1],
  ]);

  test("admits disjoint part sets assigned to distinct known links", (): void => {
    admitBodies(
      [
        makeBody("base", ["chassis", "foot"]),
        makeBody("arm", ["boom"]),
      ],
      links,
    );
  });

  test("refuses an unknown link, duplicate bodies on one link, and a part shared across links", (): void => {
    assert.throws(
      (): unknown => admitBodies([makeBody("missing" as "base", ["p"])], links),
      /names no link missing/,
    );
    assert.throws(
      (): unknown =>
        admitBodies(
          [
            makeBody("base", ["a"]),
            makeBody("base", ["b"]),
          ],
          links,
        ),
      /Link base has two bodies/,
    );
    assert.throws(
      (): unknown =>
        admitBodies(
          [
            makeBody("base", ["shared"]),
            makeBody("arm", ["shared"]),
          ],
          links,
        ),
      /Part shared rides two links/,
    );
  });
});
