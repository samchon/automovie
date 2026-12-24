import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { humanMouthContactAt } from "../head/mouth/humanMouthContactAt";
import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import { HUMAN_MOUTH_FLOOR } from "./HUMAN_MOUTH_FLOOR";
import { prepareHumanMouthLiningBinding } from "./prepareHumanMouthLiningBinding";

describe.each(Object.entries(HUMAN_TEST_FACES))("prepareHumanMouthLiningBinding on a %s face", (_size, { mouth }): void => {
  const bind = prepareHumanMouthLiningBinding(mouth);
  const right = (jaw: "upper" | "lower"): IAutoMovieHumanToothPlacement[] =>
    mouth.teeth.filter(
      (t: IAutoMovieHumanToothPlacement): boolean =>
        t.jaw === jaw && t.neck[2] > 0,
    );
  const lingual = (t: IAutoMovieHumanToothPlacement): number =>
    t.neck[0] - (t.out[0] * t.crown.depth) / 2;
  // Half the fornix's height over the contact line, above or below the plane.
  const contact: number = humanMouthContactAt(mouth, 0);
  const above: number =
    contact + (mouth.vestibule.y + mouth.vestibule.up - mouth.contact[0]!) / 2;
  const below: number =
    contact - (mouth.contact[0]! - (mouth.vestibule.y - mouth.vestibule.down)) / 2;
  const [upperCentral] = right("upper");
  const [lowerCentral] = right("lower");
  // The lip's side of the vestibule, 1 mm under the gum that begins at the neck.
  const labial: number =
    upperCentral!.neck[0] + (upperCentral!.out[0] * upperCentral!.crown.depth) / 2;
  const free: number = Math.min(above, upperCentral!.neck[1] - 1);

  test("binds the palate behind the upper incisors to the head and the lower gum to the jaw", (): void => {
    assert.deepEqual(bind([lingual(upperCentral!) - 3, above, 0]), {
      share: 0,
      bound: true,
    });
    // The gum covers 4 mm beyond each neck, and its mucosa 2 mm more.
    for (const { neck } of right("lower"))
      assert.deepEqual(bind([neck[0], neck[1] - 5.9, neck[2]]), {
        share: 1,
        bound: true,
      });
  });

  test("lets the jaw's share of the floor fall from the whole at the incisors to none at the throat", (): void => {
    const teeth: IAutoMovieHumanToothPlacement[] = right("lower");
    const last: IAutoMovieHumanToothPlacement = teeth[teeth.length - 1]!;
    const front: number =
      lowerCentral!.neck[0] + lowerCentral!.axis[0] * lowerCentral!.crown.height;
    const back: number =
      last.neck[0] - (Math.abs(last.along[0]) * last.crown.width) / 2;
    // Far enough below the teeth to stand clear of every gum's reach.
    const low: number = Math.min(...teeth.map((t): number => t.neck[1])) - 2 * (front - back);
    const at = (depth: number): number =>
      bind([front - depth * (front - back), low, 0]).share;
    assert.equal(at(0), 1);
    for (const [depth, share] of HUMAN_MOUTH_FLOOR)
      assert.ok(Math.abs(at(depth) - share) < 1e-9, `${depth}: ${at(depth)}`);
    assert.equal(at(2), 0);
    for (let k: number = 1; k <= 200; ++k)
      assert.ok(at(k / 100) <= at((k - 1) / 100));
  });

  test("runs from the last molar's gum to the free floor without a step", (): void => {
    const teeth: IAutoMovieHumanToothPlacement[] = right("lower");
    const [x, y, z] = teeth[teeth.length - 1]!.neck;
    let before: number = bind([x, y - 5, z]).share;
    assert.equal(before, 1);
    for (let k: number = 1; k <= 600; ++k) {
      const share: number = bind([x, y - 5 - k / 10, z]).share;
      assert.ok(share <= before && before - share < 0.04, `${k}: ${share}`);
      before = share;
    }
    assert.ok(before < 0.6);
  });

  test("keeps the soft floor ahead of the arch as the jaw opens", (): void => {
    const teeth: IAutoMovieHumanToothPlacement[] = right("lower");
    const last: IAutoMovieHumanToothPlacement = teeth[teeth.length - 1]!;
    const [x, y, z] = last.neck;
    // The way of the last molar about the jaw's joint as it opens by 37 degrees.
    const way: number =
      2 * Math.hypot(x - mouth.jaw[0], y - mouth.jaw[1]) * Math.sin((37 / 2) * Math.PI / 180);
    const bed: number = y - 6;
    for (let k: number = 1; k <= 340; ++k) {
      const distance: number = k / 10;
      const { share } = bind([x, bed - distance, z]);
      assert.ok(distance + share * way >= way, `${distance} mm under the gum: ${share}`);
    }
  });

  test("leaves the vestibule before the arches and the cheek behind the last molar free", (): void => {
    assert.equal(bind([labial + 1, free, 0]).bound, false);
    const molars: IAutoMovieHumanToothPlacement[] = right("upper");
    const last: IAutoMovieHumanToothPlacement = molars[molars.length - 1]!;
    assert.equal(bind([last.neck[0] - 8, above, last.neck[2] + 4]).bound, false);
  });

  test("keeps the mouth it was given, and gives each answer as its own", (): void => {
    const given: IAutoMovieHumanOralAnatomy = structuredClone(mouth);
    const query: ReturnType<typeof prepareHumanMouthLiningBinding> =
      prepareHumanMouthLiningBinding(given);
    given.contact.fill(-999);
    given.vestibule.x = -999;
    given.vestibule.sweep = 999;
    for (const { neck } of given.teeth) neck.fill(-999);
    given.teeth.length = 0;

    const palate: [number, number, number] = [lingual(upperCentral!) - 3, above, 0];
    const [upperNeck, lowerNeck] = [upperCentral!.neck, lowerCentral!.neck];
    for (const [point, expected] of [
      [[lowerNeck[0], lowerNeck[1] - 1, lowerNeck[2]], { share: 1, bound: true }],
      [[labial + 1, free, 0], { share: 0, bound: false }],
      [palate, { share: 0, bound: true }],
      [[upperNeck[0], upperNeck[1] + 1, upperNeck[2]], { share: 0, bound: true }],
      [[labial + 5, below, 0], { share: 1, bound: false }],
    ] satisfies [[number, number, number], { share: number; bound: boolean }][])
      assert.deepEqual(query(point), expected);

    const first: ReturnType<typeof query> = query(palate);
    first.bound = false;
    // Neither side of the median plane answers for the other's zero.
    assert.deepEqual(query([palate[0], palate[1], -0]), { share: 0, bound: true });
    assert.deepEqual(query(palate), { share: 0, bound: true });
  });
});
