import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeGrass } from "./AutoMovieArchetypeGrass";

test("Grass selects a detailed blade0 without changing physical parts", () => {
  const grass = AutoMovieArchetypeGrass.part();
  assertPartDualDetail({ grass });
  assertPartDetail(grass, {
    ports: ["culm0Tip"],
    state: { blade0: -90 },
    label: "Grass(-90)",
  });
  assertPartDetail(grass, {
    ports: ["culm0Tip"],
    state: { blade0: 90 },
    label: "Grass(+90)",
  });
});

test("reports the unallocated mass of an empty grass clump", () => {
  const form = { blades: 0, culms: 0 };
  refusePart(AutoMovieArchetypeGrass.part({ form, massKg: 0.2 }), /totalKg 0\.2 kg leaves nonzero residual/);
  refusePart(AutoMovieArchetypeGrass.part({ form, massKg: 0 }), /positive totalKg/);
});
