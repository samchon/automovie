import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { CARE_INPUTS } from "../../../executable/cases/internal/CARE_INPUTS";
import { AutoMovieArchetypeBowl } from "../container/AutoMovieArchetypeBowl";
import { AutoMovieArchetypeChoppingBlock } from "../equipment/AutoMovieArchetypeChoppingBlock";
import { AutoMovieArchetypeToothbrush } from "../equipment/AutoMovieArchetypeToothbrush";
import { AutoMovieArchetypeCloth } from "./AutoMovieArchetypeCloth";
import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";
import { AutoMovieArchetypeCompactMirror } from "./AutoMovieArchetypeCompactMirror";
import { AutoMovieArchetypeFoodPortion } from "./AutoMovieArchetypeFoodPortion";
import { AutoMovieArchetypeSpoon } from "./AutoMovieArchetypeSpoon";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";
import { AutoMovieArchetypeUmbrella } from "./AutoMovieArchetypeUmbrella";

const { clamshellCompact, handMirror } = AutoMovieArchetypeCompactMirror.REFERENCE;
const { matchbox, matchStick } = AutoMovieArchetypeTabletopSocialProps.REFERENCE;

/** Models with their glossiest part and their dullest one. */
const FINISHED: readonly [IAutoMovieModelDeclaration<string, string>, string, string][] = [
  [AutoMovieArchetypeCloth.create({ model: "towel", ...AutoMovieArchetypeCloth.REFERENCE.towel }), "panel", "panel"],
  [AutoMovieArchetypeCloth.create({ model: "flag", ...AutoMovieArchetypeCloth.REFERENCE.flag }), "staff", "panel"],
  [AutoMovieArchetypeFoodPortion.create({ kind: "steak" }), "portion", "portion"],
  [AutoMovieArchetypeBowl.create({ sizes: "specimen", diameter: 0.18, height: 0.07, mass: 0.35 }), "floor", "wall"],
  [AutoMovieArchetypeSpoon.create(AutoMovieArchetypeSpoon.REFERENCE), "bowl", "handle"],
  [AutoMovieArchetypeChoppingBlock.create({ radius: 0.2, height: 0.5, mass: 30 }), "round", "round"],
  [AutoMovieArchetypeComb.create(CARE_INPUTS.comb), "spine", "tooth"],
  [AutoMovieArchetypeToothbrush.create(CARE_INPUTS.toothbrush), "handle", "tuft1"],
  [AutoMovieArchetypeCompactMirror.create({ kind: "clamshellCompact", ...clamshellCompact }), "mirror", "pan"],
  [AutoMovieArchetypeCompactMirror.create({ kind: "handMirror", ...handMirror }), "glass", "frame"],
  [AutoMovieArchetypeUmbrella.create({ model: "classic", ...AutoMovieArchetypeUmbrella.REFERENCE }), "shaft", "canopy"],
  [AutoMovieArchetypeTabletopSocialProps.create({ kind: "matchbox", ...matchbox }), "sleeve", "strikeStrip"],
  [AutoMovieArchetypeTabletopSocialProps.create({ kind: "matchStick", ...matchStick }), "stick", "head"],
];

test("each household thing states the finish of all its parts, from its glossiest to its dullest", (): void => {
  for (const [{ name, parts, lines }, glossy, dull] of FINISHED) {
    const finishes = new Map(parts.map(({ id, roughness }) => [id, roughness as number]));
    for (const [id, roughness] of finishes) assert.ok(roughness >= 0 && roughness < 1, `${name} ${id}`);
    assert.equal(finishes.get(glossy), Math.min(...finishes.values()), `${name} ${glossy}`);
    assert.equal(finishes.get(dull), Math.max(...finishes.values()), `${name} ${dull}`);
    assert.ok((lines ?? []).every(({ roughness }) => roughness !== undefined), `${name} lines`);
  }
});
