import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { IArchetypeCase } from "./IArchetypeCase";
import { accordionBellows } from "./internal/accordionBellows";
import { luteBody } from "./internal/luteBody";
import { rotaryFan } from "./internal/rotaryFan";

/** Standalone compositions of public templates at stated specimen dimensions. */
export const templateCases: Readonly<Record<string, IArchetypeCase>> = {
  "template-accordion-bellows": {
    create: () => A.model("accordion", A.use(accordionBellows())),
    promises: [
      { name: "the two boards alone carry mass", read: { type: "mass" }, equals: 0.768 },
      { name: "the sleeve spans 80 mm between the boards", read: { type: "extent", along: "y" }, equals: 0.12 },
    ],
  },
  "template-lute-body": {
    create: () => A.model("lute", A.use(luteBody(0.08, 0.03))),
    promises: [
      { name: "two 4 mm plates enclose an 80 mm cavity", read: { type: "extent", along: "z" }, equals: 0.088 },
      { name: "the soundbox spans 300 mm at its widest", read: { type: "extent", along: "x" }, equals: 0.3 },
    ],
  },
  "template-rotary-fan": {
    create: () => A.model("fan", A.use(rotaryFan(0.1, 4))),
    promises: [
      { name: "the first pair spans the hub and both blades", read: { type: "extent", along: "x" }, equals: 0.28 },
      { name: "the second pair runs across the first", read: { type: "extent", along: "z" }, equals: 0.28 },
    ],
  },
};
