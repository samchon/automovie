import type { IAutoMovieResolvedMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterEach, test, vi } from "vitest";

import { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { playRounds } from "../test/trial/playRounds";

afterEach((): void => { vi.restoreAllMocks(); });

/** Ways of the mass that are looked at. The first ones are laid before any joint has answered. */
const LOOKS = 12;

/** A sole on the ground gives no more sideways than it bears, as no friction here is above 1. */
const GRIP = 1;

test("the way of a mass that a person carries asks its feet for no more than they give, up to the last second", (): void => {
  const found: IAutoMovieResolvedMass[] = [];
  let looks = 0;
  const enough = new Error("enough");
  const { move } = AutoMovieKinematicsMassMovement;
  vi.spyOn(AutoMovieKinematicsMassMovement, "move").mockImplementation((given) => {
    if (looks === LOOKS) throw enough;
    ++looks;
    const answer = move(given);
    if (answer.success) for (const { masses } of answer.value.groups) found.push(...masses);
    return answer;
  });
  try { playRounds(PERSON_LIFTS_STAGING); } catch (error) { if (error !== enough) throw error; }

  assert.ok(found.length > 0, "no way of a mass was laid");
  const beyond = found.flatMap(({ load, interval: { start, end }, phase, mass }) => load === null
    ? []
    : Array.from({ length: 41 }, (_, index) => {
      const [x, y, z] = evaluateStagedCurve(load.force, start + (index * (end - start)) / 40);
      return { phase, share: index / 40, up: y! / mass, level: Math.hypot(x!, z!) / mass };
    }).filter(({ up, level }) => up < 0 || level > GRIP * up));
  assert.deepEqual(beyond.slice(0, 6), [], `${beyond.length} places of ${found.length} ways in ${looks} looks`);
});
