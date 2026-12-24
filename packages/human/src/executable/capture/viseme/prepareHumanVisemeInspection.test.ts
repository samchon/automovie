import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { prepareHumanMasterSurface } from "../../../internal/test/skin-rig/prepareHumanMasterSurface";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
import { HUMAN_CAPTURE_VISEMES } from "./HUMAN_CAPTURE_VISEMES";
import type { IHumanVisemeInspection } from "./IHumanVisemeInspection";
import { prepareHumanVisemeInspection } from "./prepareHumanVisemeInspection";

describe("the sounds of a prepared person", (): void => {
  let inspection: IHumanVisemeInspection;

  beforeAll((): void => {
    const { mesh, frames, options }: ReturnType<typeof prepareHumanMasterSurface> =
      prepareHumanMasterSurface(HUMAN_TEST_PEOPLE.averageWoman);
    inspection = prepareHumanVisemeInspection(AutoMovieHumanPreparedSkin.prepare(mesh, frames, options));
  }, 900_000);

  afterAll((): void => inspection?.dispose());

  test.each(HUMAN_CAPTURE_VISEMES)("%s keeps the tongue within the mouth", (sound): void => {
    assert.deepEqual(beyond(inspection.measure(sound), "lip separation", false), []);
  });

  test.each([0, 0.13, 0.5, 1])("PP closes the lips with the jaw opened by %f", (jawOpen: number): void => {
    assert.deepEqual(beyond(inspection.measure("PP", { jawOpen }), "lip separation", true), []);
  });
});

/** The measurements beyond their limit, of the one named or of all others. */
function beyond(
  findings: readonly IAutoMovieInspectionDiagnostics.IFinding[],
  name: string,
  only: boolean,
): IAutoMovieInspectionDiagnostics.IMeasurement[] {
  const measured: IAutoMovieInspectionDiagnostics.IMeasurement[] =
    findings.flatMap(({ witness }) => witness?.measurements ?? [])
      .filter((one: IAutoMovieInspectionDiagnostics.IMeasurement): boolean => (one.name === name) === only);
  assert.ok(measured.length > 0);
  return measured.filter(({ value, limit }): boolean => Number(value) > Number(limit));
}
