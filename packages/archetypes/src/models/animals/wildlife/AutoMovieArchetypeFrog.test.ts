import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeFrog } from "./AutoMovieArchetypeFrog";

test("Frog selects a detailed trunk without changing physical parts", () => {
  const frog = AutoMovieArchetypeFrog.part({ length: 0.09, massKg: AutoMovieArchetypeFrog.REFERENCE.mass });
  assertPartDualDetail({ frog });
  assertPartDetail(frog, {
    ports: ["base"],
    state: { leftHindJoint2: -20, rightForeJoint2: 25 },
    label: "Frog",
  });
});
