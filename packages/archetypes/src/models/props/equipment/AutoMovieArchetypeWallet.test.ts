import { describe, test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeWallet } from "./AutoMovieArchetypeWallet";

const { REFERENCE, create } = AutoMovieArchetypeWallet;

describe("AutoMovieArchetypeWallet", (): void => {
  test("reports a pocket too narrow for a bank card", (): void => {
    assertArchetypeFault(create({ ...REFERENCE, width: 0.1 }), "A bank card lies across the card pocket.");
  });

  test("reports a hide so thick that no banknote lies in it", (): void => {
    assertArchetypeFault(
      create({ ...REFERENCE, leather: 0.003, pocketWidth: 0.095, pocketDrop: 0.012 }),
      "A banknote lies between the hide and the liner.",
    );
  });
});
