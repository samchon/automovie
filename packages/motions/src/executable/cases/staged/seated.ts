import { here } from "../../../internal/test/here";
import type { IStagedCase } from "./IStagedCase";
import { placeSitter } from "./placeSitter";
import { seatOf } from "./seatOf";
import { sitsStill } from "./sitsStill";

/** The same case with the person `a` on a seat instead of on both feet. What they do does not change. */
export function seated(shown: IStagedCase, kind: seatOf.Kind = "stool"): IStagedCase {
  return {
    name: shown.name,
    stage: (person) => {
      const sitter = placeSitter({ id: "a", person, on: { x: 0, y: seatOf.HEIGHT, z: 0 } });
      const { bodies, statements, declarations = [], ...stage } = shown.stage(person, sitter);
      const seat = seatOf({ kind });
      return {
        ...stage, bodies: [...bodies, seat.body], declarations: [...declarations, seat.declaration],
        statements: statements.map((statement) => (statement.id === "a stands" ? sitsStill("a", here(), seatOf.TOP) : statement)),
      };
    },
  };
}
