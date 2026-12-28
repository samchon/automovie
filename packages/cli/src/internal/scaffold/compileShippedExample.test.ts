import {
  AutoMovieArchetypeDrinkware,
  AutoMovieArchetypePart,
  AutoMovieArchetypePhone,
} from "@automovie/archetypes";
import type {
  IAutoMoviePartModel,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import { AutoMovieMotionFrame } from "@automovie/motions";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, test } from "vitest";

import * as livingBeat from "../../../scaffold/production/src/examples/livingBeat";
import * as mugBeat from "../../../scaffold/production/src/examples/mugBeat";
import { type IStaged, stage } from "../../../scaffold/production/src/examples/stage";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

const { moment, on } = AutoMovieMotionFrame;

function compile(made: IStaged): void {
  const name: string = made.staging.id;
  compileShippedExample(name, { [name]: (): IStaged => made });
}

/** Keep one opening placement on the same model and site as the example. */
function place(name: string, model: IAutoMoviePartModel, site: string): void {
  const { declarations, staging } = stage({
    id: name,
    people: [],
    things: [{ model, at: { x: 0, y: 1, z: 0, facing: 0 }, fixed: true }],
    statements: [{ type: "instant", id: "cut", at: { type: "second", second: 1 } }],
    end: moment("cut"),
  });
  const bodies = staging.bodies.map((body): IAutoMovieStagingBody => {
    if (body.id !== model.id) return body;
    assert.ok(body.start);
    return { ...body, start: { ...body.start, frame: site } };
  });
  compile({ declarations, staging: { ...staging, bodies } });
}

describe("what the example compiler rejects", (): void => {
  test("a scene that now needs an argument cannot pass as a helper", (): void => {
    assert.throws(
      (): void => compileShippedExample("greetingBeat", { greetingBeat: (scene: IStaged): IStaged => scene }),
      /greetingBeat\.ts must declare a scene without arguments/u,
    );
  });

  test("greetingBeat must reach the landing inside approaches", (): void => {
    function greet(landing: string): void {
      compile(stage({
        id: "greetingBeat",
        people: [],
        things: [],
        statements: [{
          type: "group",
          id: "approaches",
          statements: [{ type: "instant", id: "land1", at: { type: "second", second: 1 } }],
        }],
        end: moment(`approaches/${landing}`),
      }));
    }
    greet("land1");
    assert.throws((): void => greet("lostLanding"), /approaches\/lostLanding.*names no such part/u);
  });

  test("livingBeat requires the face of the phone", (): void => {
    const phone = AutoMovieArchetypePart.model(
      "phone",
      AutoMovieArchetypePart.use(AutoMovieArchetypePhone.part({ model: "iphone16" })),
    );
    place("livingBeat", phone, "face");
    assert.throws((): void => place("livingBeat", phone, "missingFace"), /missingFace.*names no such part/u);
  });

  test("mugBeat requires the lip of the mug", (): void => {
    const mug = AutoMovieArchetypePart.model(
      "mug",
      AutoMovieArchetypePart.use(AutoMovieArchetypeDrinkware.part({
        kind: "mug",
        wall: 0.004,
        handleLoop: 0.052,
        handleOpening: 0.03,
        handleDiameter: 0.012,
        kg: 0.31,
      })),
    );
    place("mugBeat", mug, "lip");
    assert.throws((): void => place("mugBeat", mug, "missingLip"), /missingLip.*names no such part/u);
  });

  test("socialDuet requires the other body when the palms meet", (): void => {
    const { declarations, staging } = stage({
      id: "socialDuet",
      people: [],
      things: [],
      statements: [{ type: "instant", id: "cut", at: { type: "second", second: 1 } }],
      end: moment("cut"),
    });
    const [floor] = staging.bodies;
    assert.ok(floor?.start);
    const { place } = floor.start;
    function meet(partner: string): void {
      const bodies: IAutoMovieStagingBody[] = [
        {
          id: "ben",
          rig: { type: "rig", id: "ben", materials: [], links: [{ id: "leftPalm", mass: null, solids: [] }] },
          fixed: true,
          start: { in: { type: "world" }, place },
        },
        {
          id: "ana",
          rig: { type: "rig", id: "ana", materials: [], links: [{ id: "rightPalm", mass: null, solids: [] }] },
          fixed: true,
          start: { in: on(partner, "leftPalm"), frame: "rightPalm", place },
        },
      ];
      compile({ declarations, staging: { ...staging, bodies } });
    }
    meet("ben");
    assert.throws((): void => meet("missingPartner"), /missingPartner.*names no such part/u);
  });
});

describe("shipped examples", (): void => {
  test("compiles both shipped examples from public imports", (): void => {
    const folder: string = resolve(
      __dirname,
      "../../../scaffold/production/src/examples",
    );
    for (const [name, mod, build] of [
      ["livingBeat", livingBeat, livingBeat.livingBeat],
      ["mugBeat", mugBeat, mugBeat.mugBeat],
    ] as const) {
      const source: string = readFileSync(resolve(folder, `${name}.ts`), "utf8");
      assert.doesNotMatch(source, /@automovie\/[^"']+\/(src|lib)\b/u, `${name} uses public package roots`);
      assert.doesNotMatch(source, /\bAutoMovieArchetype\w+\.create\(/u, `${name} uses part declarations`);
      const made: IStaged = build();
      const models = made.declarations.filter(
        (item): boolean => item.type === "model" || item.type === "part-model",
      );
      assert.ok(models.length > 0, `${name} declares models`);
      for (const model of models)
        assert.equal(model.type, "part-model", `${name} declares ${model.id} as a part-model`);
      compileShippedExample(name, mod);
    }
  });
});
