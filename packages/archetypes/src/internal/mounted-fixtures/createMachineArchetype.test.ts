import { describe, test } from "vitest";
import { assertArchetypeSurface } from "../test/archetypes/assertArchetypeSurface";
import { createMachineArchetype } from "./createMachineArchetype";

describe("createMachineArchetype", (): void => {
  test("lays the ATM kind's upright screen on the cabinet's outer face", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(
        createMachineArchetype({ kind: "atm" }, seed),
        "screen",
        "upright",
      );
  });
});
