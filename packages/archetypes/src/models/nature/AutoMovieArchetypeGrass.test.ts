import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeGrass as Grass } from "./AutoMovieArchetypeGrass";

test("Grass selects a detailed blade0 without changing physical parts", () => {
  const grass = Grass.part();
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
