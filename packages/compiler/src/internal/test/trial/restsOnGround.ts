import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { distance } from "./distance";
import type { ITrialReader } from "./ITrialReader";
import { near } from "./near";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { within } from "./within";

/** A part stays at one place on the ground for as long as each hold of its relation lasts. Its places are returned. */
export function restsOnGround(reader: ITrialReader, relation: string, body: string, site: string): readonly IAutoMovieVector3[] {
  const allowed: number = TRIAL_SETTING.tolerance.distance;
  const spans = reader.spans(relation);
  assert.ok(spans.length > 0, `${relation} never holds`);
  return spans.map(({ start, end }) => {
    const middle: IAutoMovieVector3 = reader.frame(body, site, (start + end) / 2).position;
    near(middle.y, 0, allowed, `${relation} lies on the ground`);
    for (const second of [start, ...within(start, end, 40)])
      assert.ok(distance(reader.frame(body, site, second).position, middle) <= allowed, `${relation} slips at ${second}`);
    return middle;
  });
}
