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
  // A chord half as wide as the circle spans sixty degrees. The drawn chord meets it to a hundredth of a millimetre, a tenth of what a skin
  // is drawn to.
  assert.ok(Math.abs(radius * AutoMovieGeometryMath.sin(nail.span * Math.PI / 180) - radius / 2) < 0.01);
  assert.ok(Math.abs(nail.wide - radius / 2) < 1e-9);
  // Two points tell the breadth and two each trial. To a billionth of a millimetre it took 20 and more.
  assert.ok(sides > 2 && sides <= 14, `${sides}`);
  assert.equal(backs, 1);
});

test.each([8, 16])("each of %d turns beyond the nail edge shares its row's dorsal chord", (turns): void => {
  const form = HUMAN_TOE_FORMS.bigtoe!;
  let reads = 0;
  const nail = layHumanNail(form, {
    reach: form.skin.reach,
    frame: (place) => ({ origin: [0, 20 * place, 0], side: [1, 0, 0], front: [0, 0, 1], along: [0, 1, 0] }),
    at(place, direction) {
      ++reads;
      const turn = direction * Math.PI / 180;
      return [8 * AutoMovieGeometryMath.cos(turn), 20 * place, 8 * AutoMovieGeometryMath.sin(turn)];
    },
  });
  const before = reads;
  for (const share of [1.01, 1.02, 1.01]) {
    const distance = 1 + (20 * Math.min(form.skin.reach.to, nail.placeAt(share)) - 20 * nail.placeAt(1)) / nail.wide;
    for (let i = 0; i < turns; ++i) {
      assert.equal(nail.far(share), distance);
      assert.ok(nail.distance(share, i / turns) >= distance - 1e-12);
    }
  }
  assert.equal(reads - before, 3);
});
