import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";

import { distance } from "./distance";
import type { ITrialReader } from "./ITrialReader";
import { near } from "./near";
import { TRIAL_SETTING } from "./TRIAL_SETTING";
import { trialPieces } from "./trialPieces";
import { within } from "./within";

/** A part stays at one place on the ground for as long as each hold of its relation lasts. Its places are returned. */
export function restsOnGround(reader: ITrialReader, relation: string, body: string, site: string, variant?: string): readonly IAutoMovieVector3[] {
  const allowed: number = TRIAL_SETTING.tolerance.distance;
  const spans = reader.spans(relation);
  assert.ok(spans.length > 0, `${relation} never holds`);
  return spans.map(({ start, end }) => {
    const middle: IAutoMovieVector3 = reader.frame(body, site, (start + end) / 2).position;
    near(middle.y, 0, allowed, `${relation} lies on the ground`);
    for (const second of [start, ...within(start, end, 40)]) {
      const actual = reader.frame(body, site, second).position;
      const error = distance(actual, middle);
      if (error <= allowed) continue;
      const residual = { x: actual.x - middle.x, y: actual.y - middle.y, z: actual.z - middle.z };
      const side = site.startsWith("left") ? "left" : "right";
      const samples = variant === undefined ? undefined : [(start + end) / 2, second].map((time) => ({
        time, root: reader.frame(body, null, time),
        leg: ["Thigh", "Shank", "Foot", "Forefoot"].map((link) => reader.frame(body, side + link, time)),
        curves: ["Knee.bend", "Ankle.lift", "Ankle.roll", "Ball.lift"].map((key) => ({
          key, value: reader.value(body, side + key, time), rate: reader.rate(body, side + key, time),
        })),
      }));
      assert.ok(error <= allowed, `${relation} slips at ${second} ${JSON.stringify({
        variant, start, end, middle, actual, residual, error, allowed, samples,
        pieces: variant === undefined ? undefined : trialPieces(reader, body, second,
          ["Knee.bend", "Ankle.lift", "Ankle.roll", "Ball.lift"].map((key) => side + key)),
      })}`);
    }
    return middle;
  });
}
