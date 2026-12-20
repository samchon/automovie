import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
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
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  phone: (seed) => AutoMovieArchetypePhone.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeDevice.test.ts", line: 21, column: 20 }, }, seed),
  camera: (seed) => AutoMovieArchetypeCamera.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeDevice.test.ts", line: 22, column: 21 }, }, seed),
  remote: (seed) => AutoMovieArchetypeRemote.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeDevice.test.ts", line: 23, column: 21 }, }, seed),
  tablet: (seed) => AutoMovieArchetypeTablet.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeDevice.test.ts", line: 24, column: 21 }, }, seed),
  walkieTalkie: (seed) => AutoMovieArchetypeRadio.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeDevice.test.ts", line: 25, column: 27 }, }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeDevice.KINDS,
      (kind, seed) => AutoMovieArchetypeDevice.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeDevice.test.ts", line: 32, column: 23 },  kind }, seed),
      OWN,
    ),
    [],
  );
});

test("rejects each device dimension at twice the maximum of its catalogue", () => {
  for (const kind of AutoMovieArchetypeDevice.KINDS) {
    const rows = Object.values(AutoMovieArchetypeDevice.MODELS[kind]!);
    for (const name of ["width", "height", "thickness", "mass", "depth"] as const) {
      if (name === "depth" && kind !== "camera") continue;
      const maximum = Math.max(...rows.map((row) => row[name]!));
      const declaration = AutoMovieArchetypeDevice.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeDevice.test.ts", line: 45, column: 27 },  kind }, 1);
      const result = compiler.model.compile({
        ...declaration,
        draw: { ...declaration.draw, fixed: { [name]: maximum * 2 } },
      });
      assert.ok(!result.success && result.errors.some(({ segments }) => segments.includes(name)), name);
    }
  }
});
