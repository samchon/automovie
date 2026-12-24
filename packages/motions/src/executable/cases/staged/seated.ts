import type { IAutoMovieStagingBody } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import type { IStagedCase } from "./IStagedCase";
import { placeSitter } from "./placeSitter";
import { sitsStill } from "./sitsStill";

/** The same case with the person `a` on the box `stool` instead of on both feet. What they do does not change. */
export function seated(shown: IStagedCase): IStagedCase {
  return {
    name: shown.name,
    stage: () => {
      const { bodies, statements, ...stage } = shown.stage();
      const { body } = placeSitter({ id: "a", person: "m-average", on: { x: 0, y: seated.HEIGHT, z: 0 } });
      const [half, level] = [seated.HEIGHT / 2, 0.18];
      const stool: IAutoMovieStagingBody = placeBox({ id: "stool", half: { x: level, y: half, z: level }, mass: null, at: { x: 0, y: half, z: 0 } });
      return {
        ...stage, bodies: [...bodies.map((other) => (other.id === "a" ? body : other)), stool],
        statements: statements.map((statement) => (statement.id === "a stands" ? sitsStill("a", here(), onPart("stool", "top")) : statement)),
      };
    },
  };
}
export namespace seated {
  /** Metres from the ground to the top of the stool, about as high as the hollow of the knee. */
  export const HEIGHT: number = 0.45;
}
