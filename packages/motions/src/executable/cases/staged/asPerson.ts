import { placePerson } from "../../../internal/test/staging/placePerson";
import type { IStagedCase } from "./IStagedCase";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/** The same case with another one of the known people as `a`, who stands at the origin. The name gets the person at its end. */
export function asPerson(shown: IStagedCase, person: IStagedCase.PersonName): IStagedCase {
  return {
    name: `${shown.name}-${person}`,
    stage: (unnamed) => {
      const { bodies, declarations = [], ...stage } = shown.stage(unnamed);
      const other = placePerson({ id: "a", person, at: ORIGIN });
      return {
        ...stage, bodies: bodies.map((body) => (body.id === "a" ? other.body : body)),
        declarations: declarations.map((declaration) => (declaration.id === "a" ? other.declaration : declaration)),
      };
    },
  };
}
