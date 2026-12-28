import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeCrab as Crab } from "./AutoMovieArchetypeCrab";

test("Crab selects a detailed shell without changing physical parts", () => {
  const crab = Crab.part({ width: 0.15, massKg: Crab.REFERENCE.mass });
  assertPartDualDetail({ crab });
  assertPartDetail(crab, {
    ports: ["base"],
    state: { leftClawJoint3: 22.5, rightClawJoint3: 45 },
    label: "Crab",
  });
});
