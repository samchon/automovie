import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { COSTUME_INPUTS } from "../../executable/cases/internal/COSTUME_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageBladeCarrier } from "./AutoMovieArchetypeStageBladeCarrier";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const location: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeStageBladeCarrier.test.ts",
  line: 18,
  column: 18,
};

function build(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { publication, model, reader };
}

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-12,
    `${label}: ${got}, ${wanted} expected`,
  );
}

function out(
  built: ReturnType<typeof build>,
  site: "mouth" | "belt",
): IAutoMovieVector3 {
  const affordance = built.model.affordances.find(({ id }) => id === site)!;
  return AutoMovieGeometryQuaternion.rotateVector(affordance.frame.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
}

describe("AutoMovieArchetypeStageBladeCarrier", (): void => {
  for (const [kind, inputs] of [
    ["scabbard", COSTUME_INPUTS.scabbard],
    ["sheath", COSTUME_INPUTS.sheath],
  ] as const)
    test(`closes a ${kind}'s body under a lipped throat at its drawn length, the mouth on top and the hook to the wearer`, (): void => {
      for (const seed of [0, 7]) {
        const built = build(
          AutoMovieArchetypeStageBladeCarrier.create(
            { location, kind, ...inputs },
            seed,
          ),
        );
        const { length, width, thickness, throat: throatLength, throatLip, mass } =
          built.model.dimensions;
        const label: string = `${kind}@${seed}`;
        near(archetypeExtent(built.reader, "y").low, 0, `${label} on its tip at the origin`);
        near(archetypeExtent(built.reader, "y").high, length!, `${label} length`);
        near(built.model.properties!.mass, mass!, `${label} mass`);

        const body = {
          x: archetypeExtent(built.reader, "x", ["body"]),
          z: archetypeExtent(built.reader, "z", ["body"]),
        };
        near(body.x.size, thickness!, `${label} body thickness`);
        near(body.z.size, width!, `${label} body width`);
        const throat = {
          x: archetypeExtent(built.reader, "x", ["throat"]),
          y: archetypeExtent(built.reader, "y", ["throat"]),
          z: archetypeExtent(built.reader, "z", ["throat"]),
        };
        near(
          throat.y.low,
          archetypeExtent(built.reader, "y", ["body"]).high,
          `${label} throat on the body`,
        );
        near(throat.y.size, throatLength!, `${label} throat length`);
        near(throat.y.high, length!, `${label} throat at the top`);
        near(throat.x.size - body.x.size, throatLip!, `${label} lip across X`);
        near(throat.z.size - body.z.size, throatLip!, `${label} lip across Z`);
        near(
          throat.x.low + throat.x.high,
          body.x.low + body.x.high,
          `${label} throat centred over the body across X`,
        );
        near(
          throat.z.low + throat.z.high,
          body.z.low + body.z.high,
          `${label} throat centred over the body across Z`,
        );

        const mouth = built.model.affordances.find(({ id }) => id === "mouth")!;
        assert.equal(mouth.kind, "socket");
        near(mouth.frame.translation.x, (throat.x.low + throat.x.high) / 2, `${label} mouth x`);
        near(mouth.frame.translation.y, throat.y.high, `${label} mouth on the throat's top`);
        near(mouth.frame.translation.z, (throat.z.low + throat.z.high) / 2, `${label} mouth z`);
        near(out(built, "mouth").y, 1, `${label} mouth faces up`);

        const belt = built.model.affordances.find(({ id }) => id === "belt")!;
        assert.equal(belt.kind, "hook");
        near(belt.frame.translation.x, throat.x.low, `${label} hook on the throat's wearer face`);
        near(belt.frame.translation.y, (throat.y.low + throat.y.high) / 2, `${label} hook at the throat's middle`);
        near(belt.frame.translation.z, (throat.z.low + throat.z.high) / 2, `${label} hook z`);
        near(out(built, "belt").x, -1, `${label} hook faces the wearer`);
        assert.deepEqual(inspectArchetypeModel(compiler, built.publication), []);
      }
    });

  test("the mouth and belt are independent of mass while a supplied mass must be positive", () => {
    const create = (mass?: number) => AutoMovieArchetypeStageBladeCarrier.create({
      location, kind: "scabbard", blade: "knight", ...COSTUME_INPUTS.scabbard, mass,
    }, 7);
    const outline = build(create()).model;
    assert.equal(outline.properties, null);
    assert.deepEqual(outline.affordances, build(create(0.45)).model.affordances);
    requireDrawnFaults(compiler.model.compile(create(0)));
  });

  test("takes the length its blade's source gives, or its author's", (): void => {
    const dimensions = (
      params: Omit<AutoMovieArchetypeStageBladeCarrier.IParams, "location">,
    ) =>
      build(AutoMovieArchetypeStageBladeCarrier.create({ location, ...params }, 1))
        .model.dimensions;
    const { width, length: own, ...sheath } = COSTUME_INPUTS.sheath;
    const dagger = dimensions({ kind: "sheath", blade: "dagger", width, ...sheath });
    const knife = dimensions({ kind: "sheath", blade: "knife", width, ...sheath });
    // A blade of 12 in and one of 7 in, each in a sheath 15 mm longer.
    near(dagger.length!, 0.3048 + 0.015, "a rondel dagger's sheath");
    near(knife.length!, 0.1778 + 0.015, "a utility knife's sheath");
    near(
      dimensions({ kind: "sheath", blade: "knife", width, length: own, ...sheath }).length!,
      own,
      "an authored sheath",
    );
    const rapier = dimensions({ kind: "scabbard", blade: "rapier", ...COSTUME_INPUTS.scabbard });
    near(rapier.length!, 1.055, "a rapier's scabbard");
    near(rapier.width!, 0.045, "across a rapier's blade");
    const katana = dimensions({ kind: "scabbard", blade: "katana", width: 0.05, ...COSTUME_INPUTS.scabbard });
    assert.ok(katana.length! >= 0.615 && katana.length! <= 0.815, "a katana's scabbard");
  });

  test("reports throat not shorter than carrier length and a missing width that the blade's source does not give", (): void => {
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeStageBladeCarrier.create({
          location,
          kind: "scabbard",
          blade: "crecy",
          ...COSTUME_INPUTS.scabbard,
          throat: 0.915,
        }),
      ).success,
      "throat equal to length",
    );
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeStageBladeCarrier.create({
          location,
          kind: "scabbard",
          blade: "sabre",
          ...COSTUME_INPUTS.scabbard,
        }),
      ).success,
      "sabre requires an explicit width",
    );
    assert.ok(
      !compiler.model.compile(
        AutoMovieArchetypeStageBladeCarrier.create({
          location,
          kind: "sheath",
          blade: "dagger",
          thickness: 0.016,
          wall: 0.004,
          throat: 0.04,
          throatLip: 0.006,
          mass: 0.1,
        }),
      ).success,
      "sheath requires an explicit width",
    );
  });
});
