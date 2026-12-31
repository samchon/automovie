import { test } from "vitest";

import { assertPartDetail } from "../../test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeTent } from "./AutoMovieArchetypeTent";

test("Tent selects detailed roof ends without changing physical parts or door flaps", () => {
  const tent = AutoMovieArchetypeTent.part({ kind: "reliefFamily" });
  assertPartDualDetail({ tent });
  assertPartDetail(tent, {
    ports: ["frontLeftFlapEdge", "backRightFlapEdge"],
    state: { frontLeftFlap: 45, backRightFlap: 90 },
    label: "Tent",
  });
});
