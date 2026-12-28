import { describe, test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeWallet } from "./AutoMovieArchetypeWallet";

const { REFERENCE, create } = AutoMovieArchetypeWallet;

describe("AutoMovieArchetypeWallet", (): void => {
  for (const projection of [undefined, 0.0036, 0.005])
    test(`carries the pinch through the ${projection ?? "default"} spine projection`, () => {
      const { site } = prepareArchetype(create({
        ...REFERENCE,
        width: 0.12,
        foldTravel: 180,
        ...(projection === undefined ? {} : { spineBulge: projection }),
      }));
      assertNear(site("spine").x, -0.06 - (projection ?? 0.0036), "closed spine");
      assertNear(site("spine", { foldHinge: [90] }).y, 0, "flattened spine");
    });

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
