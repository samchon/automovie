import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeNematode } from "./AutoMovieArchetypeNematode";

test("Nematode selects a detailed link1 without changing physical parts", () => {
  const nematode = AutoMovieArchetypeNematode.part({ diameter: 0.005, bend: 60 });
  assertPartDualDetail({ nematode });
  assertPartDetail(nematode, {
    ports: ["tail"],
    state: { segment6: -60 },
    label: "Nematode(-60)",
  });
  assertPartDetail(nematode, {
    ports: ["tail"],
    state: { segment6: 60 },
    label: "Nematode(60)",
  });
});
