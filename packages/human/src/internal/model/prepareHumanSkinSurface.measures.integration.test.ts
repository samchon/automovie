import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanCanonicalJointsOf } from "../canonical-body/canonical-bind/humanCanonicalJointsOf";
import type { IRegisteredHumanConstruction } from "../skin-rig/IRegisteredHumanConstruction";
import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import { perturbHumanSurvey } from "../test/people/perturbHumanSurvey";
import { assertHumanSkinClosed } from "../test/skin-rig/assertHumanSkinClosed";
import { assertHumanSkinUnturned } from "../test/skin-rig/assertHumanSkinUnturned";
import { readHumanSkinMeasures } from "../test/skin-rig/readHumanSkinMeasures";
import { windHumanOralCavity } from "../test/skin-rig/windHumanOralCavity";
import { windHumanSurface } from "../test/skin-rig/windHumanSurface";
import { prepareHumanSkinSurface } from "./prepareHumanSkinSurface";

describe.each([
  ["the child", HUMAN_TEST_PEOPLE.child.params],
  ["the average woman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["the large man", HUMAN_TEST_PEOPLE.largeMan.params],
] satisfies [string, IAutoMovieHumanParameters][])("the skin of %s with altered sizes", (label, person): void => {
  let stated: ReturnType<typeof perturbHumanSurvey>;
  let parameters: IAutoMovieHumanParameters;
  let mesh: IRegisteredHumanConstruction.IPacked["mesh"];

  beforeAll((): void => {
    stated = perturbHumanSurvey(person);
    parameters = { ...person, body: { ...person.body, anatomy: stated } };
    const result: ReturnType<typeof prepareHumanSkinSurface> = prepareHumanSkinSurface(createRegisteredHumanSurvey({ params: parameters }));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
    mesh = result.value.mesh;
  }, 120_000);

  test("has no open edge", (): void => assertHumanSkinClosed(mesh));

  test("has no face that lies turned over", (): void => assertHumanSkinUnturned(mesh));

  test("has the measures that were asked for and holds every joint", (): void => {
    const { positions, indices, coordinates, owners } = mesh;
    const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(parameters);
    // An eyeball lies in its socket, before the skin. Canonical joints are
    // [left, up, forward] in mm; the skin mesh is [forward, up, right] in m.
    for (const [name, [x, y, z]] of Object.entries(joints)) if (!name.endsWith("Eye")) {
      const point: AutoMovieVector3Tuple = [z / 1000, y / 1000, -x / 1000];
      if (Math.abs(windHumanSurface(positions, indices, point)) > 0.5) continue;
      // The midline mandibular opening centre (Mehl et al. 2025) can lie inside
      // the subtracted oral cavity air space; verify true volumetric enclosure
      // against the closed oral lining + rim cap via solid-angle winding.
      if (name === "jaw") {
        const oral = windHumanOralCavity({ positions, indices, coordinates, owners, point });
        assert.ok(
          oral.closed && oral.inside,
          `jaw lies outside both solid skin and closed oral cavity (${oral.reason ?? `winding=${oral.winding.toFixed(3)}`})`,
        );
        continue;
      }
      assert.fail(`${name} lies outside the skin`);
    }
    const sections = new Map<string, string>();
    const read: ReturnType<typeof readHumanSkinMeasures> = readHumanSkinMeasures({
      positions, indices, joints, stated, surface: { coordinates, owners }, sections,
    });
    // Known female adult mound fixture must produce a numeric bust-point width rather than skipping.
    if (label === "the average woman") {
      assert.equal(
        typeof read.bustPointWidth,
        "number",
        `${label}: expected numeric bustPointWidth, got ${String(read.bustPointWidth)}`,
      );
    }
    const wrong: string[] = [];
    // Several measurements share the same cut. Use its existing provenance.
    const cut: Readonly<Record<string, string>> = {
      chestCircumference: "bustPointWidth", chestBreadth: "bustPointWidth", chestDepth: "bustPointWidth",
      waistHeight: "waistBreadth", waistDepth: "waistBreadth", waistCircumference: "waistBreadth",
      wristSkinBreadth: "wristCircumference", wristDepth: "wristCircumference",
      buttockDepth: "hipCircumference", calfHeight: "calfCircumference",
    };
    for (const [name, value] of Object.entries(read)) {
      if (typeof value === "string" || name === "acrossBackShoulderWidth") continue;
      const asked: number = stated[name as Exclude<keyof typeof stated, "sex">];
      // A chord of 5 mm leaves a round of 40 mm by 0.08 mm, and a cut misses its landmark by half an edge.
      if (Math.abs(value - asked) > Math.max(2, 0.005 * asked)) {
        const where: string | undefined = sections.get(cut[name] ?? name);
        wrong.push(`${name}: ${asked.toFixed(1)} asked, ${value.toFixed(1)} read, ${(value - asked).toFixed(1)} mm` +
          (where ? ` (${where})` : ""));
      }
    }
    assert.deepEqual(wrong, []);
  });
});
