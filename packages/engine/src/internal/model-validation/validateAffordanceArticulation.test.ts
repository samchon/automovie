import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateAffordanceArticulation } from "./validateAffordanceArticulation";

const paths = (affordances: object[], parts: string[] = ["door", "frame", "lid"]): string[] => {
  const out = new AutoMovieEngineViolationCollector();
  validateAffordanceArticulation(affordances as IAutoMovieAffordance[], new Set(parts), "$a", out);
  return out.items.map((item) => item.path);
};

describe("validateAffordanceArticulation", (): void => {
  test("admits a hinge moving its own part and a surface riding it", (): void => {
    assert.deepEqual(
      paths([
        { id: "hinge", kind: "hinge", travel: 90, parts: ["door"] },
        { id: "shelf", kind: "surface", rides: "hinge", materialPart: "door" },
      ]),
      [],
    );
  });

  test("unknown material and moving parts are refused at their own paths", (): void => {
    assert.deepEqual(
      paths([{ id: "hinge", kind: "hinge", travel: 90, parts: ["ghost"], materialPart: "phantom" }]),
      ["$a[0].materialPart", "$a[0].parts[0]"],
    );
  });

  test("a non-travelling kind binds no parts, and each part rides one articulation", (): void => {
    assert.deepEqual(paths([{ id: "seat", kind: "seat", parts: ["door"] }]), ["$a[0].parts"]);
    assert.deepEqual(
      paths([
        { id: "a", kind: "hinge", travel: 90, parts: ["door"] },
        { id: "b", kind: "slider", travel: 1, parts: ["door"] },
      ]),
      ["$a[1].parts[0]"],
    );
  });

  test("a carrier must be another travelling affordance", (): void => {
    assert.deepEqual(paths([{ id: "deck", kind: "surface", rides: "missing" }]), ["$a[0].rides"]);
    assert.deepEqual(paths([{ id: "deck", kind: "hinge", travel: 1, rides: "deck" }]), ["$a[0].rides"]);
    assert.deepEqual(
      paths([
        { id: "seat", kind: "seat" },
        { id: "deck", kind: "surface", rides: "seat" },
      ]),
      ["$a[1].rides"],
    );
  });

  test("a rides chain that loops is refused at every member that enters it", (): void => {
    assert.deepEqual(
      paths([
        { id: "a", kind: "hinge", travel: 1, rides: "b" },
        { id: "b", kind: "hinge", travel: 1, rides: "a" },
      ]),
      ["$a[0].rides", "$a[1].rides"],
    );
  });
});
