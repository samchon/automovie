import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSite } from "@automovie/interface";

import { admitSites } from "./admitSites";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

const makeSite = (
  id: "grip" | "seat",
  link: "base" | "arm",
  affordanceId: "grip" | "seat" = id,
): IAutoMovieSite<"base" | "arm", "grip" | "seat"> => ({
  id,
  link,
  affordance: {
    id: affordanceId,
    kind: "seat",
    frame: {
      translation: { x: 1, y: 2, z: 3 },
      rotation: IDENTITY,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  },
});

describe("admitSites", (): void => {
  const links = new Map<string, number>([
    ["base", 0],
    ["arm", 1],
  ]);

  test("admits unique sites on known links and detaches copied affordance frames", (): void => {
    const input = makeSite("seat", "base");
    const admitted = admitSites([input], links);
    assert.equal(admitted.length, 1);

    input.affordance.frame.translation.x = 99;
    assert.equal(admitted[0]!.affordance.frame.translation.x, 1);
  });

  test("refuses an unknown link, duplicate site ids, and mismatched affordance ids", (): void => {
    assert.throws(
      (): unknown => admitSites([makeSite("seat", "missing" as "base")], links),
      /names no link missing/,
    );
    assert.throws(
      (): unknown => admitSites([makeSite("seat", "base"), makeSite("seat", "arm")], links),
      /Site seat repeats/,
    );
    assert.throws(
      (): unknown => admitSites([makeSite("seat", "base", "grip")], links),
      /Site seat carries affordance grip/,
    );
  });
});
