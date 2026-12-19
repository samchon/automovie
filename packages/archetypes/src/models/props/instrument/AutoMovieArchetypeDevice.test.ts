import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeDevice.Kind,
    (seed: number) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>
  >
> = {
  phone: (seed) => AutoMovieArchetypePhone.create({}, seed),
  camera: (seed) => AutoMovieArchetypeCamera.create({}, seed),
  remote: (seed) => AutoMovieArchetypeRemote.create({}, seed),
  tablet: (seed) => AutoMovieArchetypeTablet.create({}, seed),
  walkieTalkie: (seed) => AutoMovieArchetypeRadio.create({}, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeDevice.KINDS,
      (kind, seed) => AutoMovieArchetypeDevice.create({ kind }, seed),
      OWN,
    ),
    [],
  );
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeDevice.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeDevice.create(
        { kind, ...dimensions } as AutoMovieArchetypeDevice.IParams,
        1,
      ),
    ),
    [],
  );
});
