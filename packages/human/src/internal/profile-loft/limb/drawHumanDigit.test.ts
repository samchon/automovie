import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { sinkHumanLimb } from "./sinkHumanLimb";

test.each([[false, 0], [true, 0], [false, 0.2], [true, 0.2]] as const)(
  "a buried toe reads one frame per section with side-only sinking %s and ground slope %s", (sides, slope) => {
    const form = HUMAN_TOE_FORMS.bigtoe!;
    const radius: number = 8;
    for (const length of [20, 40]) {
      let frames: number = 0;
      let depths: number = 0;
      let bearings = 0;
      const reach = { ...form.skin.reach, sides: sides ? true as const : undefined };
      const tube: IHumanLimbTube = {
        reach: { ...reach, get depth(): number {
          ++depths;
          return reach.depth;
        } },
        girdle: radius,
        frame: (place) => {
          ++frames;
          return { origin: [0, length * place, 0], side: [1, 0, 0], front: [0, 0, 1], along: [0, 1, 0] };
        },
        at: (place, turn): AutoMovieVector3Tuple => {
          const x = radius * AutoMovieGeometryMath.cos(turn * Math.PI / 180);
          return [x, length * place, radius * AutoMovieGeometryMath.sin(turn * Math.PI / 180) + slope * x];
        },
        placeOf: ([, y]) => y / length,
        bearing: ([x, , z]) => {
          ++bearings;
          const back = z - slope * x;
          const r = AutoMovieGeometryMath.hypot(x, back);
          return { direction: AutoMovieGeometryMath.atan2(back, x) * 180 / Math.PI, out: [x / r, 0, back / r] };
        },
        over: ([x, , z]) => AutoMovieGeometryMath.hypot(x, z) - radius,
      };
      const { skin } = drawHumanDigit(form, tube);
      const places = skin.places!;
      const buried = places.filter((place) => place < reach.root);
      for (const [i, place] of buried.entries()) {
        for (const [j, turn] of HUMAN_DIGIT_TURNS.entries()) {
          const [x, y, z] = skin.rows[i]![j]!;
          const depth = sinkHumanLimb({ reach, girdle: radius }, place, turn);
          const cos = AutoMovieGeometryMath.cos(turn * Math.PI / 180);
          const sin = AutoMovieGeometryMath.sin(turn * Math.PI / 180);
          const rise = slope * radius * cos;
          assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z - rise) - (radius - depth)) < 1e-10);
          assert.ok(Math.abs(x - (radius - depth) * cos) < 1e-10);
          assert.ok(Math.abs(z - rise - (radius - depth) * sin) < 1e-10);
          assert.equal(y, length * place);
        }
      }
      // One nail frame, one at the cap and one for each buried section.
      assert.ok(frames <= 2 + buried.length, `${frames} frames for ${buried.length} buried rows`);
      assert.ok(bearings <= (1 + buried.length) * HUMAN_DIGIT_TURNS.length);
      if (!sides) assert.ok(depths <= places.length + 2, `${depths} depths for ${places.length} rows`);
    }
  },
);
