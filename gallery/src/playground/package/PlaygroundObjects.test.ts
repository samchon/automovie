import assert from "node:assert/strict";
import type { AutoMovieArchetypeArmour } from "@automovie/archetypes";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { MotionInventory } from "../../motions/package/MotionInventory";
import { SceneBuild } from "../../scenes/data/SceneBuild";
import { formatSceneChain } from "../../scenes/formatSceneChain";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import { TakeCompute } from "../../takes/package/TakeCompute";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";
import { PlaygroundObjects } from "./PlaygroundObjects";

describe("PlaygroundObjects", (): void => {
  /**
   * A costume piece fitted to its wearer is built to that wearer's body and
   * worn on the part it covers.
   *
   * Scenarios:
   *
   * 1. A helmet and a cuirass fitted to a 1.86 m man, and a cuirass fitted to
   *    a 1.70 m woman, each ride the bone of the slot they cover on their own
   *    wearer.
   * 2. Each piece's record names the wearer's own measure as its fit.
   * 3. The two cuirasses hang differently, since their wearers differ.
   * 4. Two fitted pieces on one slot of one wearer are refused.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the slots, the bodies, the fit records and the refusal.
   * @evidence contracts/development/testing.md#behavioral-verification Builds the props through `PlaygroundObjects.props` as the take does and reads each worn binding and model record.
   * @evidence contracts/development/testing.md#independent-expectations The bones are the authored slots, the fit is each body's own published measure, and two bodies of different statures must hang a cuirass differently.
   */
  test("fits each costume piece to its own wearer", (): void => {
    const performers: IPlaygroundComposition.IPerformer[] = [
      SceneBuild.person("ser", "m2", 0, 0, 0, []),
      SceneBuild.person("ada", "f1", 0, 2, 180, []),
    ];
    const objects: IPlaygroundComposition.IObject[] = [
      SceneBuild.fitted("ser-helmet", "closedHelmet", "ser", "head"),
      SceneBuild.fitted("ser-cuirass", "cuirass", "ser", "chest"),
      SceneBuild.fitted("ada-cuirass", "cuirass", "ada", "chest"),
    ];
    const staged = PlaygroundObjects.props(
      objects,
      performers,
    );
    assert(staged.success && staged.value.props !== undefined);
    const props: IAutoMovieMotionHumanProp[] = staged.value.props;
    const expected = [
      { wearer: "ser", bone: "head", body: "m2" },
      { wearer: "ser", bone: "chest", body: "m2" },
      { wearer: "ada", bone: "chest", body: "f1" },
    ];
    expected.forEach(
      ({ wearer, bone, body }, i: number): void => {
        assert.equal(props[i]!.worn?.subject, wearer, `${objects[i]!.subject} wearer`);
        assert.equal(props[i]!.worn?.bone, bone, `${objects[i]!.subject} bone`);
        const measure: IAutoMovieBodyMeasure =
          PlaygroundBodies.get(body).body.measure;
        const record: AutoMovieArchetypeArmour.IRecord = SceneArchetype.model(
          objects[i]!,
          measure,
        ).record as AutoMovieArchetypeArmour.IRecord;
        assert.notEqual(record.fitted, null, `${objects[i]!.subject} fitted`);
        for (const [field, value] of Object.entries(record.fitted!))
          assert.equal(
            value,
            measure[field as keyof IAutoMovieBodyMeasure],
            `${objects[i]!.subject} ${field}`,
          );
      },
    );
    assert.notDeepEqual(
      props[1]!.worn?.offset,
      props[2]!.worn?.offset,
      "each cuirass hangs on its own body",
    );

    assert.throws(
      (): unknown =>
        PlaygroundObjects.props(
          [
            ...objects,
            SceneBuild.fitted("ser-mail", "mail", "ser", "chest"),
          ],
          performers,
        ),
      /two fitted pieces on chest/,
    );
  });

  /**
   * A page builds a fitted piece from the measure its take records, and never
   * without one.
   *
   * Scenarios:
   *
   * 1. `SceneArchetype.drawn` builds a fitted helmet to the measure recorded
   *    on its wearer's figure.
   * 2. With no measure recorded for the wearer, building it is refused.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the recorded measure and the refusal.
   * @evidence contracts/development/testing.md#behavioral-verification Builds through `SceneArchetype.drawn` as the scene player and the posters do.
   * @evidence contracts/development/testing.md#independent-expectations The fit is the figure's recorded measure, given in the test.
   */
  test("draws a fitted piece to its take's recorded measure", (): void => {
    const helmet: IPlaygroundComposition.IObject = SceneBuild.fitted(
      "ser-helmet",
      "closedHelmet",
      "ser",
      "head",
    );
    const measure: IAutoMovieBodyMeasure =
      PlaygroundBodies.get("m1").body.measure;
    const record: AutoMovieArchetypeArmour.IRecord = SceneArchetype.drawn(
      helmet,
      [{ subject: "ser", measure }],
    ).record as AutoMovieArchetypeArmour.IRecord;
    for (const [field, value] of Object.entries(record.fitted!))
      assert.equal(value, measure[field as keyof IAutoMovieBodyMeasure], field);
    assert.throws(
      (): unknown => SceneArchetype.drawn(helmet, [{ subject: "ser" }]),
      /whose body measure was not given/,
    );
  });

  test("keeps each fitted armour refusal and shows public construction admission", (): void => {
    const cuirass: IPlaygroundComposition.IObject = SceneBuild.fitted(
      "cuirass",
      "cuirass",
      "ser",
      "chest",
    );
    const composition: IPlaygroundComposition = {
      version: 2,
      seed: "armour-admission",
      performers: [
        SceneBuild.person("ser", "m1", 0, 0, 0, [SceneBuild.act("stand", { hold: 0.5 })]),
      ],
      mutuals: [],
      objects: [cuirass],
    };
    const response = structuredClone(TakeCompute.answer({
      kind: "take",
      id: 1,
      fps: 24,
      composition: {
        ...composition,
        objects: [{ ...cuirass, params: { mass: 2, thickness: 0.1, pad: 0.02 } }],
      },
    }).response);
    assert.ok(response.kind === "refusal", "a refused fitted piece cannot enter the take");
    assert.deepEqual(response.refusal.errors?.map((error) => [error.domain, error.path]), [
      ["archetype", "$input.mass"],
      ["archetype", "$input.pad"],
      ["archetype", "$input.thickness"],
    ]);

    const unknown = structuredClone(TakeCompute.answer({
      kind: "take",
      id: 2,
      fps: 24,
      composition: { ...composition, objects: [{ ...cuirass, kind: "retiredCuirass" }] },
    }).response);
    assert.ok(unknown.kind === "refusal");
    assert.equal(unknown.refusal.axis, "kind");
    assert.equal(unknown.refusal.value, "retiredCuirass");
    assert.ok(unknown.refusal.alternatives.includes("cuirass"));

    const code: string = formatSceneChain(composition, {
      rows: { stand: MotionInventory.templates.get("stand")!.source },
      mutuals: [],
      frames: [],
      formats: [],
    });
    assert.match(code, /const result = archetypes\.AutoMovieArchetypeArmour\.create\(/);
    assert.match(code, /if \(!\w+Admission\.success\) return \w+Admission;/);
    assert.match(code, /return result\.value;/);
    assert.match(code, /pieces: \{ chest: cuirass \}/);
  });
});
