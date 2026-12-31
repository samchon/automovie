import { test } from "vitest";

import { assertPartDetail } from "../../../test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeInsect } from "./AutoMovieArchetypeInsect";

test("Insect selects detailed surfaces without changing physical parts", () => {
  const insect = AutoMovieArchetypeInsect.part();
  assertPartDualDetail({ insect });
  assertPartDetail(insect, {
    ports: ["base"],
    state: { leftWing: -45, rightWing: 90 },
    label: "Insect",
  });
});
