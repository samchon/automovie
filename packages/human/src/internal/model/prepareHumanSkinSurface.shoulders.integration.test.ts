import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { HUMAN_SHOULDER_DATUM_FORWARD } from "../arm/shoulder-datum/HUMAN_SHOULDER_DATUM_FORWARD";
import { humanBodyAnatomyResolve } from "../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../head/head-anatomy/humanHeadAnatomyResolve";
import { tapeHumanShoulders } from "../profile-loft/limb/tapeHumanShoulders";
import { sketchHumanSkin } from "../profile-loft/sketchHumanSkin";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { assertHumanSkinClosed } from "../test/skin-rig/assertHumanSkinClosed";
import { assertHumanSkinUnturned } from "../test/skin-rig/assertHumanSkinUnturned";
import { readHumanShoulderWidth } from "../test/skin-rig/readHumanShoulderWidth";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

const SIDES = ["narrower", "wider"] as const;

describe.each([
  ["the average woman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["the large man", HUMAN_TEST_PEOPLE.largeMan.params],
] satisfies [string, IAutoMovieHumanParameters][])("the skin of %s follows the width over the shoulders where the bones are not stated", (_, person): void => {
  const { acrossBackShoulderWidth: _none, biacromialBreadth: _bones, ...anatomy } = person.body.anatomy;
  const state = (body: IAutoMovieHumanParameters["body"]["anatomy"]): IAutoMovieHumanParameters =>
    ({ ...person, body: { ...person.body, anatomy: body } });
  const meshes: Partial<Record<(typeof SIDES)[number], IRegisteredHumanConstruction.IPacked["mesh"]>> = {};
  const widths: Partial<Record<(typeof SIDES)[number], number>> = {};
  let usual: number;

  // The two widths lie on both sides of the one that the person is drawn with.
  beforeAll((): void => {
    const params: IAutoMovieHumanParameters = state(anatomy);
    const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
    assert.equal(body.acrossBackShoulderWidth, undefined);
    const { sketches: { trunk, arm } } = sketchHumanSkin(humanCanonicalJointsOf(params), body, humanHeadAnatomyResolve(params, body));
    usual = tapeHumanShoulders(trunk!.rows, arm!.rows,
      [body.biacromialBreadth / 2, HUMAN_SHOULDER_DATUM_FORWARD * body.stature], body.cervicaleHeight);
  }, 120_000);

  // Each skin is built in a hook of its own, so that none shares its time limit.
  for (const side of SIDES)
    beforeAll((): void => {
      const params: IAutoMovieHumanParameters = state({ ...anatomy, acrossBackShoulderWidth: usual + (side === "wider" ? 20 : -20) });
      const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(createRegisteredHumanSurvey({ params }));
      assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
      const { positions, indices } = meshes[side] = result.value.mesh;
      widths[side] = readHumanShoulderWidth({
        positions, indices, joints: humanCanonicalJointsOf(params), stated: humanBodyAnatomyResolve(params),
      });
    }, 120_000);

  test.each(SIDES)("the skin with the %s shoulders has no open edge", (side): void => assertHumanSkinClosed(meshes[side]!));

  test.each(SIDES)("no face of the skin with the %s shoulders lies turned over", (side): void => assertHumanSkinUnturned(meshes[side]!));

  test("the narrower and wider asked shoulder widths separate by the 40 mm span", (): void => {
    // How the breadth of the bones follows the width is an estimate, so two widths are compared.
    const read: number = widths.wider! - widths.narrower!;
    assert.ok(Math.abs(read - 40) <= Math.max(2, 0.005 * usual), `40 mm asked, ${read} read`);
  });
});
