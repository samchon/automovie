import { AutoMovieGeometryFilmToleranceOperations as Film } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { contactDefaults } from "./contactDefaults";

const touching = (type: "contact" | "pose"): IHumanAction.Part => ({
  type: "handSequence", props: { side: "right", keys: [{ time: "hit", digits: [type === "contact"
    ? { type, digit: "indexTip", target: { type: "site", site: "thumbPadRight" } }
    : { type, digit: "index", joints: [10, 10, 10] }] }] },
} as IHumanAction.Part);

test("a finger laid on a target meets it as closely as the film shows unless the action states its distance", () => {
  assert.deepEqual(contactDefaults([touching("contact")], []).map(({ key, value }) => [key, value]),
    [["contact.point", Film.FILM_SITE]]);
  assert.deepEqual(contactDefaults([touching("contact")], [{ key: "contact.point" }]), []);
  assert.deepEqual(contactDefaults([touching("pose")], []), []);
});
