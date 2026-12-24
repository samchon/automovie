import { placePerson } from "../../../internal/test/staging/placePerson";
import type { IStagedCase } from "./IStagedCase";

/** The same case with another person of the population as `a`, who stands at the origin. The name gets the person at its end. */
export function asPerson(shown: IStagedCase, person: Parameters<typeof placePerson>[0]["person"]): IStagedCase {
  return {
    name: `${shown.name}-${person}`,
    stage: () => {
      const { bodies, declarations = [], ...stage } = shown.stage();
      const other = placePerson({ id: "a", person, at: { x: 0, y: 0, z: 0 } });
      return {
        ...stage, bodies: bodies.map((body) => (body.id === "a" ? other.body : body)),
        declarations: declarations.map((declaration) => (declaration.id === "a" ? other.declaration : declaration)),
      };
    },
  };
}
