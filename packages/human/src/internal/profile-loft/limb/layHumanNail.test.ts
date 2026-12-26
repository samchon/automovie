import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanNail } from "./IHumanNail";
import { layHumanNail } from "./layHumanNail";

test("a nail on a round digit uses one back point for both sides of its span", (): void => {
  const form: IHumanDigitForm = HUMAN_TOE_FORMS.bigtoe!;
  const seat: number = form.skin.stations.at(-1)!.place;
  const radius: number = 8;
  let backs: number = 0;
  let sides: number = 0;
  const nail: IHumanNail = layHumanNail({ ...form, nail: { ...form.nail, breadth: 0.5 } }, {
    reach: form.skin.reach,
    frame: (place: number): IHumanRigFrame => ({ origin: [0, 20 * place, 0], side: [1, 0, 0], front: [0, 0, 1], along: [0, 1, 0] }),
    at: (place: number, direction: number): AutoMovieVector3Tuple => {
      if (place === seat) {
        if (direction === 90) ++backs;
        else ++sides;
      }
      const turn: number = direction * Math.PI / 180;
      return [radius * AutoMovieGeometryMath.cos(turn), 20 * place, radius * AutoMovieGeometryMath.sin(turn)];
    },
  });
  // A chord half as wide as the circle spans sixty degrees.
  assert.ok(Math.abs(nail.span - 30) < 1e-7);
  assert.ok(Math.abs(nail.wide - radius / 2) < 1e-9);
  assert.ok(sides > 2);
  assert.equal(backs, 1);
});
